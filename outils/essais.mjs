// Ce qui s'essaie sans carte : node outils/essais.mjs, lancé aussi par npm run verifier. Rend la liste de ce qui ne va pas.
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as M from '../public/carte-memoire.js';
process.chdir(fileURLToPath(new URL('..', import.meta.url)));

const ANCIENNE = 'nvs, data, nvs, 0x9000, 0x5000\notadata, data, ota, 0xe000, 0x2000\napp0, app, ota_0, 0x10000, 0x200000\nvisages, data, 0x40, 0x210000, 0x1F0000';
const SOUS = { nvs: 2, ota: 0, ota_0: 0x10, ota_1: 0x11 };
export const lireCsv = t => t.split('\n').filter(l => l.trim() && !l.startsWith('#')).map(l => { const [nom, type, sous, debut, taille] = l.split(',').map(x => x.trim()); return { type: type === 'app' ? 0 : 1, sous: SOUS[sous] ?? +sous, debut: +debut, taille: +taille, nom }; });
function binaire(l) {                                 // la table telle qu'elle est dans la carte
  const a = new Uint8Array(M.TAILLE_TABLE).fill(255), v = new DataView(a.buffer);
  l.forEach((x, i) => { const p = i * 32; a.fill(0, p, p + 32); v.setUint16(p, 0x50AA, true); a[p + 2] = x.type; a[p + 3] = x.sous; v.setUint32(p + 4, x.debut, true); v.setUint32(p + 8, x.taille, true); a.set(new TextEncoder().encode(x.nom), p + 12); });
  return a;
}
export function essais() {
  const soucis = [], voir = (ok, m) => { if (!ok) soucis.push(m); }, refuse = (f, motif, m) => { try { f(); soucis.push(m + ' : accepté'); } catch (e) { if (!motif.test(e.message)) soucis.push(m + ' : ' + e.message); } };
  const pareil = (a, b, m) => voir(JSON.stringify(a) === JSON.stringify(b), m + ' : ' + JSON.stringify(a));
  const csv = lireCsv(readFileSync('sources-firmware/partitions.csv', 'utf8').replace(/\r/g, '')), vieux = lireCsv(ANCIENNE);
  // les deux decoupages
  pareil(M.decoupage(binaire(vieux)), { visages: 0x210000, taille: 0x1F0000, moitie: 0xF8000, place: 0x200000, majWifi: false }, 'ancien découpage');
  pareil(M.decoupage(binaire(csv)), { visages: 0x310000, taille: 0xF0000, moitie: 0x78000, place: 0x180000, majWifi: true }, 'nouveau découpage');
  voir(M.decoupage(binaire(vieux)).moitie === M.ANCIENNE_MOITIE, 'ANCIENNE_MOITIE ne correspond pas à l\'ancien découpage');
  // tout le reste est refuse, plutot qu'une adresse au hasard
  refuse(() => M.decoupage(new Uint8Array(M.TAILLE_TABLE).fill(255)), /pas de place/, 'carte vierge');
  refuse(() => M.decoupage(new Uint8Array(M.TAILLE_TABLE)), /pas de place/, 'table à zéro');
  refuse(() => M.decoupage(binaire(vieux.slice(0, 3))), /pas de place/, 'autre firmware');
  for (const [m, f] of [['visages sur le programme', x => { x.debut = 0x200000; }], ['visages mal alignés', x => { x.debut += 16; }], ['visages au début de la mémoire', x => { x.debut = 0; }], ['visages trop petits', x => { x.taille = 0x1000; }]]) { const l = structuredClone(csv); f(l.at(-1)); refuse(() => M.decoupage(binaire(l)), /illisible/, m); }
  // le programme seul
  for (const p of ['esp32', 'esp32c3', 'esp32c6', 'esp32s3']) {
    const image = new Uint8Array(readFileSync(`public/firmware/${p}.bin`)), autre = p === 'esp32' ? 'esp32c3' : 'esp32';
    try { const a = M.programme(image, p); voir(a[0] === 0xE9 && a.length === image.length - 0x10000, p + ' : programme mal extrait'); } catch (e) { soucis.push(p + '.bin : ' + e.message + ' (npm run firmware -- tout)'); continue; }
    refuse(() => M.programme(image, autre), /pas pour cette puce/, p + ' donné pour ' + autre);
    const gros = new Uint8Array(0x10000 + 0x180000 + 1); gros.set(image); refuse(() => M.programme(gros, p), /trop gros/, p + ' trop gros');
    voir(M.programme(gros.subarray(0, gros.length - 1), p).length === 0x180000, p + ' : un programme de la taille exacte est refusé');
    const sans = image.slice(); sans[0x10000 + 288] ^= 1; refuse(() => M.programme(sans, p), /pas un programme Mokto/, p + ' sans marque');
  }
  // la carte : controles.h, compile pour cet ordinateur s'il y a un compilateur
  const cc = ['g++', 'clang++'].find(c => spawnSync(c, ['--version']).status === 0);
  if (cc) {
    const d = mkdtempSync(join(tmpdir(), 'mokto-')), f = join(d, 'essais.exe');
    const c = spawnSync(cc, ['-std=c++17', '-Wall', '-o', f, 'outils/essais.cpp'], { encoding: 'utf8' });
    if (c.status) soucis.push('essais.cpp ne compile pas : ' + c.stderr); else { const r = spawnSync(f, ['esp32', 'esp32c3', 'esp32c6', 'esp32s3'].map(p => `public/firmware/${p}.bin`), { encoding: 'utf8' }); if (r.status) soucis.push('contrôles de la carte :\n' + (r.stdout || 'arrêt ' + r.status)); }
    rmSync(d, { recursive: true, force: true });
  }
  return { soucis, carte: !!cc };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { soucis, carte } = essais(); if (!carte) console.log('Pas de compilateur C++ : les contrôles de la carte ne sont pas essayés.');
  if (soucis.length) { console.error('Ratés :\n- ' + soucis.join('\n- ')); process.exit(1); } console.log('Essais sans carte : tout passe.');
}

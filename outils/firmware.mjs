// npm run firmware            compile pour le C3 SuperMini
// npm run firmware -- s3      pour une autre puce : c3, s3, c6, esp32
// npm run firmware -- tout    pour les quatre, avant de publier
// La première fois, installe les outils dans le dossier ".mokto" de l'utilisateur (ou MOKTO_OUTILS), sans toucher à l'IDE Arduino.
import { existsSync, mkdirSync, readFileSync, writeFileSync, copyFileSync, rmSync, renameSync, createWriteStream } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { homedir, platform, arch } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { gzipSync } from 'node:zlib';
import { moteurCarte } from './moteur-carte.mjs';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const CLI = '1.3.1', COEUR = '3.3.0', ECRAN = '1.3.1', O = process.env.MOKTO_OUTILS || join(homedir(), '.mokto');
const CLIS = {
  'win32-x64': ['Windows_64bit.zip', 'cfece6f356fdc9ca003cc3f0a488470030719c8e0e7bfce5e42ac9410d87441f'],
  'linux-x64': ['Linux_64bit.tar.gz', '376428d7d45be640c00812a71612e1742edc2f5f9ee3742a2d6da7870e079588'],
  'darwin-x64': ['macOS_64bit.tar.gz', 'a0ca73f7e599d33a532fb2b1f8af9260541d990a684988bf8208abb42be83ced'],
  'darwin-arm64': ['macOS_ARM64.tar.gz', '723f8ddaf4875e87a20380c88c15ff9d55916c3c80cb432f1f980ea32cec2341'] };
const PUCES = { c3: ['esp32c3', 'FlashMode=dio,CDCOnBoot=cdc,PartitionScheme=custom'], s3: ['esp32s3', 'FlashMode=dio,CDCOnBoot=cdc,PartitionScheme=custom'], c6: ['esp32c6', 'FlashMode=dio,CDCOnBoot=cdc,PartitionScheme=custom'], esp32: ['esp32', 'FlashMode=dio,FlashFreq=40,PartitionScheme=custom'] };
const PLACE_APP = 0x180000;                             // un emplacement de programme, comme dans partitions.csv ; verifier.mjs compare
const INDEX = `https://github.com/espressif/arduino-esp32/releases/download/${COEUR}/package_esp32_index.json`;
const finir = m => { console.error('\n' + m + '\n'); process.exit(1); };
const windows = platform() === 'win32', cli = join(O, windows ? 'arduino-cli.exe' : 'arduino-cli');

const voulu = (process.argv[2] ?? 'c3').toLowerCase().replace(/^esp32-?(?=[cs])/, ''), puces = voulu === 'tout' ? Object.keys(PUCES) : [voulu];
if (!puces.every(p => PUCES[p])) finir('Puce inconnue : ' + voulu + '. Choisis c3, s3, c6, esp32 ou tout.');

async function telecharger(url, vers, somme) {
  const r = await fetch(url).catch(() => null); if (!r?.ok) finir('Téléchargement impossible : ' + url);
  await pipeline(Readable.fromWeb(r.body), createWriteStream(vers));
  if (somme && createHash('sha256').update(readFileSync(vers)).digest('hex') !== somme) { rmSync(vers); finir('Fichier téléchargé abîmé, relance la commande.'); }
}
const extraire = (f, d) => { const t = windows ? join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'tar.exe') : 'tar'; mkdirSync(d, { recursive: true }); if (spawnSync(t, ['-xf', f, '-C', d], { stdio: 'inherit' }).status) finir('Extraction impossible : ' + f); rmSync(f); };
const env = { ...process.env, ARDUINO_DIRECTORIES_DATA: join(O, 'd'), ARDUINO_DIRECTORIES_DOWNLOADS: join(O, 't'), ARDUINO_DIRECTORIES_USER: join(O, 'u'), ARDUINO_BOARD_MANAGER_ADDITIONAL_URLS: INDEX, ARDUINO_UPDATER_ENABLE_NOTIFICATION: 'false' };
const arduino = (...a) => spawnSync(cli, a, { stdio: 'inherit', env }).status;

// ---- outils, une seule fois ----
mkdirSync(O, { recursive: true });
if (!existsSync(cli)) {
  const c = CLIS[platform() + '-' + arch()] ?? finir('Système pas encore prévu : ' + platform() + ' ' + arch());
  console.log('Premier lancement : installation des outils dans ' + O + '.\nC\'est gros, environ 1,7 Go à télécharger et 7 Go sur le disque. À ne faire qu\'une fois. Pour un autre disque, arrête avec Ctrl+C et définis MOKTO_OUTILS.\n');
  const f = join(O, c[0]); await telecharger(`https://github.com/arduino/arduino-cli/releases/download/v${CLI}/arduino-cli_${CLI}_${c[0]}`, f, c[1]); extraire(f, O);
}
const coeur = join(O, 'd', 'packages', 'esp32', 'hardware', 'esp32', COEUR), pret = join(O, 'coeur-' + COEUR);
if (!existsSync(pret) || !existsSync(coeur)) {
  arduino('core', 'update-index');                       // l'echec d'un index secondaire ne bloque pas
  if (arduino('core', 'install', 'esp32:esp32@' + COEUR)) finir('L\'installation a échoué. Relance la même commande : elle reprend où elle s\'est arrêtée.');
  writeFileSync(pret, '');
}
const lib = join(O, 'u', 'libraries', 'LovyanGFX');
if (!existsSync(join(lib, 'library.properties'))) {
  console.log('Bibliothèque de l\'écran...'); const f = join(O, 'ecran.zip'), d = join(O, 'ecran'); rmSync(d, { recursive: true, force: true }); rmSync(lib, { recursive: true, force: true });
  await telecharger(`https://github.com/lovyan03/LovyanGFX/archive/refs/tags/${ECRAN}.${windows ? 'zip' : 'tar.gz'}`, f); extraire(f, d); mkdirSync(join(O, 'u', 'libraries'), { recursive: true }); renameSync(join(d, 'LovyanGFX-' + ECRAN), lib); rmSync(d, { recursive: true, force: true });
}

// ---- fichiers tires des sources ----
const z = gzipSync(moteurCarte(), { level: 9 });
writeFileSync('sources-firmware/moteur_js.h', '// Genere par outils/firmware.mjs a partir de public/moteur.js et public/yeux/, ne pas modifier.\n#pragma once\n#include <pgmspace.h>\nstatic const uint8_t MOTEUR_JS[] PROGMEM = {' + [...z].join(',') + '};\n');
copyFileSync('sources-firmware/moteur.h', 'moteur/src/MoktoFaces.h');
const D = new Date(), n2 = v => String(v).padStart(2, '0'), version = readFileSync('VERSION', 'utf8').trim() + '+' + `${D.getFullYear()}.${n2(D.getMonth() + 1)}.${n2(D.getDate())}-${n2(D.getHours())}${n2(D.getMinutes())}`;
const croquis = join(O, 'c', 'mokto'); rmSync(croquis, { recursive: true, force: true }); mkdirSync(croquis, { recursive: true });
for (const f of ['moteur.h', 'moteur_js.h', 'controles.h', 'fete.h', 'partitions.csv']) copyFileSync('sources-firmware/' + f, join(croquis, f));
const ino = readFileSync('sources-firmware/mokto.ino', 'utf8'), ino2 = ino.replace(/^#define VERSION .*$/m, `#define VERSION "${version}"`); if (ino === ino2) finir('La ligne « #define VERSION » manque dans mokto.ino.');
writeFileSync(join(croquis, 'mokto.ino'), ino2);

// ---- compilation ----
for (const p of puces) {
  const [puce, options] = PUCES[p], b = join(O, 'b', puce); console.log(`\nCompilation pour ${puce}, plusieurs minutes la première fois...`);
  if (arduino('compile', '--fqbn', `esp32:esp32:${puce}:${options}`, '--build-path', b, '--warnings', 'none', croquis)) finir('La compilation a échoué pour ' + puce + '. Les erreurs sont juste au-dessus. Rien n\'a été remplacé.');
  const a = readFileSync(join(b, 'mokto.ino.merged.bin')), app = readFileSync(join(b, 'mokto.ino.bin')).length, fin = 0x10000 + app;
  if (app > PLACE_APP) finir('Le programme est trop gros : ' + app + ' octets sur ' + PLACE_APP + '.');
  if (a.length < fin || a.subarray(fin).some(x => x !== 255)) finir('Fichier compilé inattendu pour ' + puce + ', rien n\'a été remplacé.');
  writeFileSync(`public/firmware/${puce}.bin`, a.subarray(0, fin)); console.log(`public/firmware/${puce}.bin : programme de ${app} octets, il reste ${PLACE_APP - app} octets, version ${version}`);
}
console.log('\nPrêt. Recharge le site et fais un flash complet.' + (puces.length < 4 ? ' Avant de publier, pense à « npm run firmware -- tout ».' : ''));

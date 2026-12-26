// Calculs 3D, dans un fil a part : lire un modele plein, y cacher l'ecran et l'ESP32, couper les pieces.
// Repere : x = largeur, -y = devant, z = hauteur, en millimetres.
import { M, noyau, pret, garder, jeter, menage, cyl, pave, prisme, maillage, LARG, HAUT, lire, ouvrir } from './solide.js';
let brut = null, base = null, orient = { rx: 0, rz: 0 };
const FOND = 28, LOIN = 600;           // FOND : du devant de l'ecran au couvercle, avec la place du Dupont de l'ecran
const TET = { d: 4, long: 12, prof: 6.5, r: 14, angles: [20, 160, 270], jt: .35, jc: .2, manchon: 8.4 };      // tetons du cou : 3 trous de chaque cote, places de travers pour un seul sens de montage
function orienter(o) {
  orient = o; let m = brut.rotate([o.rx, 0, 0]).rotate([0, 0, o.rz]), b = m.boundingBox(); m = m.translate([-(b.min[0] + b.max[0]) / 2, -(b.min[1] + b.max[1]) / 2, -b.min[2]]);
  const H = b.max[2] - b.min[2], c = m.slice(H * .12).bounds(); if (Number.isFinite(c.min[0])) m = m.translate([-(c.min[0] + c.max[0]) / 2, -(c.min[1] + c.max[1]) / 2, 0]);
  jeter(base); base = garder(m.scale(1 / H));                                        // hauteur 1, centre sur le bas du corps
}
const forme = p => { let m = base.scale(p.h).translate([0, 0, -p.bas]); return p.bas > 0 ? m.trimByPlane([0, 0, 1], 0) : m; };
const couY = p => { const c = p.F.slice(p.cou).bounds(), m = (c.min[1] + c.max[1]) / 2; return Math.max(p.fy + 8, Math.min(p.fy + 20, Number.isFinite(m) ? m : p.fy + 14)); };

function volumes(p) {
  const yn = couY(p), e = [p.ex, p.fy, p.ez], haut = p.ez - 21, zc = Math.max(46, Math.min(p.cou - 1, haut - 2)), disque = (x, y, z) => cyl(20, 1).translate([x, y, z]);
  const bas = M.Manifold.hull([disque(0, 0, 43), disque(p.ex, yn, zc)]), fils = M.Manifold.union([bas, cyl(20, Math.max(1, haut - zc)).translate([p.ex, yn, zc])]);
  return { yn, e, fils,
    loge: prisme(LARG - .1, HAUT - .1, .5, 0, FOND + .01).translate(e), trou: cyl(40.8, LOIN).rotate([90, 0, 0]).translate([0, .01, 0]).translate(e),
    tunnel: prisme(LARG + 3, HAUT + 3, 4, FOND, LOIN).translate(e), couvercle: prisme(LARG + 2.7, HAUT + 2.7, 3.85, FOND + .1, LOIN).translate(e),
    bosses: j => M.Manifold.union([-1, 1].map(s => M.Manifold.sphere(2.5, 48).translate([p.ex + s * (LARG / 2 + 1.35 - 2.1 + j), p.fy + FOND + 3.2, p.ez]))),
    cle: j => M.Manifold.union([cyl(26 + 2 * j, 6 + j), pave(-1.5 - j, -14.5 - j, 0, 3 + 2 * j, 4, 6 + j)]).translate([p.ex, yn, p.cou - 1]),
    dupont: (() => { const z0 = Math.max(p.cou + TET.prof + 1, p.ez - 33), z1 = p.ez - HAUT / 2 + 1; return z1 - z0 > 1 ? pave(p.ex - 12, p.fy + 6, z0, 24, FOND - 6, z1 - z0) : null; })(),     // sous l'ecran : les fiches Dupont de la languette, et la place pour plier les fils
    tetons: (d, z0, h) => M.Manifold.union(TET.angles.map(a => cyl(d, h, d, 48).translate([p.ex + TET.r * Math.cos(a * Math.PI / 180), yn + TET.r * Math.sin(a * Math.PI / 180), z0]))) };
}
function controler(p) {
  const F = p.F = forme(p), V = volumes(p), b = F.boundingBox(), dehors = [], alertes = [];
  const test = (nom, m, seuil) => { const r = m.subtract(F); if (r.volume() > seuil) { dehors.push(maillage(r)); alertes.push(nom); } };
  test('tete', prisme(LARG + 2, HAUT + 2, 1.5, .5, FOND).translate(V.e), 12);
  test('corps', M.Manifold.union([cyl(54.4, 29).translate([0, 0, 1]), cyl(54.4, 16, 22.4).translate([0, 0, 30])]), 60);
  test('cou', p.couper ? cyl(30, 12).translate([p.ex, V.yn, p.cou - 5]) : V.fils, 25);
  if (p.couper && p.liaison === 'tetons') test('tetons', V.tetons(TET.manchon, p.cou - TET.prof - 1, 2 * TET.prof + 2), 4);
  if (V.dupont) test('dupont', V.dupont.add(pave(p.ex - 13, p.fy + 5, V.dupont.boundingBox().min[2] - 1.2, 26, FOND - 5, 1.2)), 8);
  const dos = F.rayCast([p.ex, 900, p.ez], [p.ex, p.fy, p.ez]); if (dos.length && dos[0].position[1] - p.fy - FOND < 4) alertes.push('dos');
  if (p.couper && (p.cou > p.ez - 32 || p.cou < 47)) alertes.push('coupe');
  return { alertes, dehors, interieur: [V.loge, V.fils, noyau.creux, ...(V.dupont ? [V.dupont] : []), ...(p.couper && p.liaison === 'tetons' ? [V.tetons(TET.d, p.cou - TET.prof, 2 * TET.prof)] : [])].map(maillage), clips: maillage(noyau.clips.translate(V.e)), taille: [b.max[0] - b.min[0], b.max[1] - b.min[1], b.max[2]].map(Math.round) };
}
function placer(p) {                                            // cherche tout seul la taille et la place de l'ecran
  for (let h = 100; h <= 260; h += 10) {
    const q = { ...p, h, ex: 0 }, F = q.F = forme(q); let m = null;
    if (cyl(54.4, 30).subtract(F).volume() > 200) continue;
    for (let ez = Math.max(78, h * .45); ez < h - p.bas - 26; ez += 3) {
      let y0 = -1 / 0, y1 = 1 / 0, ok = true, c = 0;
      for (let i = -3; i <= 3 && ok; i++) for (let j = -3; j <= 3; j++) {
        const x = i * 8.45, z = ez + j * 8.75, a = F.rayCast([x, -900, z], [x, 900, z]); if (!a.length) { ok = false; break; } const ys = a.map(r => r.position[1]);
        const d = Math.min(...ys), f = Math.max(...ys); if (!i && !j) c = d; y0 = Math.max(y0, d); if (Math.abs(i) < 3 && Math.abs(j) < 3) y1 = Math.min(y1, f);
      }
      if (!ok || y1 - y0 < FOND + 1) continue; const note = (y0 - c) + Math.abs(ez / (h - p.bas) - .68) * 12; if (!m || note < m.note) m = { note, ez, fy: y0 + .8 };
    }
    if (!m || m.note > 26) continue;
    let cou = m.ez - 33, aire = 1 / 0; for (let z = Math.min(48, m.ez - 32); z <= m.ez - 32; z += .5) { const a = F.slice(z).area(); if (a < aire && a > 1100) { aire = a; cou = z; } }
    return { h, ez: Math.round(m.ez), fy: Math.round(m.fy * 2) / 2, cou: Math.max(47, Math.floor(cou * 2) / 2 - .5), trouve: true };
  }
  return { h: 160, ez: 110, fy: -20, cou: 70, trouve: false };
}
function creuser(p) {
  const F = p.F = forme(p), V = volumes(p), creux = M.Manifold.union([noyau.creux, pave(-7, 0, -1, 14, LOIN, 15)]), socle = noyau.socle.translate(V.e), r = {};
  let aPlat = null;
  const vides = [V.loge, V.trou, V.tunnel, V.bosses(.1), V.fils, creux, ...(V.dupont ? [V.dupont] : [])];
  let tout = M.Manifold.difference([F, ...vides]).add(socle);
  const propre = m => { const l = m.decompose().filter(q => q.volume() > 60); return l.length ? M.Manifold.union(l) : m; };
  if (p.couper) {
    let haut, bas;
    if (p.liaison === 'tetons') {             // trous en face dans la tete et le corps, epaissis d'un manchon, et des tetons a imprimer
      const manchon = (z0, h) => V.tetons(TET.manchon, z0, h).intersect(F), vide = M.Manifold.union(vides);
      haut = tout.trimByPlane([0, 0, 1], p.cou).add(manchon(p.cou, TET.prof + 1).subtract(vide)).subtract(V.tetons(TET.d + 2 * TET.jt, p.cou - .01, TET.prof + .01));
      bas = tout.trimByPlane([0, 0, -1], -p.cou).add(manchon(p.cou - TET.prof - 1, TET.prof + 1).subtract(vide)).subtract(V.tetons(TET.d + 2 * TET.jc, p.cou - TET.prof, TET.prof + .01));
      const t = M.Manifold.union([cyl(TET.d - 1.2, .6, TET.d, 48), cyl(TET.d, TET.long - 1.2, TET.d, 48).translate([0, 0, .6]), cyl(TET.d, .6, TET.d - 1.2, 48).translate([0, 0, TET.long - .6])]);     // bouts chanfreines
      r.tetons = M.Manifold.union(TET.angles.map(a => t.translate([p.ex + TET.r * Math.cos(a * Math.PI / 180), V.yn + TET.r * Math.sin(a * Math.PI / 180), p.cou - TET.long / 2])));
      aPlat = M.Manifold.union(TET.angles.map((a, i) => t.translate([i * (TET.d + 4), 0, 0])));
    } else { haut = tout.trimByPlane([0, 0, 1], p.cou).subtract(V.cle(.25)); bas = tout.trimByPlane([0, 0, -1], -p.cou).add(V.cle(0).subtract(V.fils)); }
    r.tete = propre(haut); r.corps = propre(bas);
  } else r.corps = propre(tout);
  r.couvercle = propre(F.intersect(V.couvercle).add(V.bosses(0).intersect(F)));
  r.fond = noyau.fond; r.clips = noyau.clips.translate(V.e);
  if (r.tetons) { const t = r.tetons; delete r.tetons; r.tetons = t; }      // en dernier dans la liste
  const pieces = {}; for (const n in r) {
    if (r[n].isEmpty()) throw Error('La pièce « ' + n + ' » est vide. Vérifie la position de l\'écran.');
    let i = n === 'clips' ? noyau.plat : n === 'tetons' ? aPlat : n === 'couvercle' ? r[n].rotate([90, 0, 0]) : r[n]; i = i.translate([0, 0, -i.boundingBox().min[2]]);
    pieces[n] = { vue: maillage(r[n]), stl: maillage(i), volume: r[n].volume(), morceaux: r[n].decompose().length };
  }
  const L = Object.keys(r), chocs = []; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const v = r[L[i]].intersect(r[L[j]]).volume(); if (v > 2) chocs.push([L[i], L[j], v]); }
  return { pieces, chocs };
}
let file = Promise.resolve();
onmessage = ({ data: d }) => { file = file.then(async () => {
  try {
    await pret; let r = {};
    menage(() => {
      if (d.quoi === 'lire') { const o = ouvrir(lire(d.buf, d.nom).t); r.repare = o.repare; jeter(brut); brut = garder(o.m); orienter({ rx: /\.obj$/i.test(d.nom) ? 90 : 0, rz: 0 }); r.modele = maillage(base); r.orient = orient; }
      if (d.quoi === 'orienter') { orienter(d.orient); r.modele = maillage(base); }
      if (d.quoi === 'placer') r = placer(d.p);
      if (d.quoi === 'controler') r = controler(d.p);
      if (d.quoi === 'creuser') r = creuser(d.p);
    });
    postMessage({ id: d.id, r });
  } catch (x) { console.error(x); postMessage({ id: d.id, erreur: typeof x === 'object' && x?.message || 'Le calcul a échoué.' }); }
}); };

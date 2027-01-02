// Calculs de l'éditeur de coques, dans un fil à part. Tout part du fichier d'origine et de la liste des objets posés : rien n'abîme le modèle.
// Pièce : z en haut, en mm. Objet : son repère a -y vers l'extérieur de la pièce, z vers le haut ; « m » est sa matrice, colonne par colonne.
import { M, pret, garder, jeter, menage, cyl, pave, prisme, plat, maillage, lire, ouvrir, evider } from './solide.js';
import { personnage } from './personnages.js';
const LOIN = 600, AXE = { x: [90, 0, 0], y: [0, 90, 0], z: [0, 0, 90] };
let brut = null, unite = 100, extras = [], accents = [], forme = null, cleF = '', vide = null, cleV = '';
const unir = l => M.Manifold.union(l), vol = m => m.volume();
const pt = (m, [x, y, z]) => [0, 1, 2].map(i => m[i] * x + m[4 + i] * y + m[8 + i] * z + m[12 + i]);
const inverse = m => [m[0], m[4], m[8], 0, m[1], m[5], m[9], 0, m[2], m[6], m[10], 0, ...[0, 1, 2].map(i => -(m[i * 4] * m[12] + m[i * 4 + 1] * m[13] + m[i * 4 + 2] * m[14])), 1];

function faireForme({ rot, taille, k = 1 }) {                   // le modèle tourné, à sa taille, posé à z = 0 ; k : étiré en profondeur
  const c = rot + '|' + taille + '|' + k; if (c === cleF) return forme;
  const tourner = m => { if (k !== 1) m = m.scale([1, k, 1]); for (const a of rot) m = m.rotate(AXE[a]); return m; }, t = tourner(brut), b = t.boundingBox(), poser = m => m.translate([-(b.min[0] + b.max[0]) / 2, -(b.min[1] + b.max[1]) / 2, -b.min[2]]).scale(taille / unite), m = poser(t); m.numTri();
  jeter(forme); forme = garder(m); for (const a of accents) jeter(a.m); accents = extras.map(a => { const m = poser(tourner(a.m)); m.numTri(); let pied = null; if (a.pied) { const [x, y, z, r] = a.pied, q = poser(tourner(M.Manifold.sphere(r, 32).translate([x, y, z]))).boundingBox(); pied = { c: [0, 1, 2].map(i => (q.min[i] + q.max[i]) / 2) }; } return { ...a, m: garder(m), pied }; }); cleF = c; return forme;
}
function faireVide(F, v) {
  const c = cleF + '|' + v.ep; if (c === cleV) return vide; jeter(vide); vide = null; const r = evider(F, v.ep); if (r) { r.numTri(); vide = garder(r); } cleV = c; return vide;
}

// ---------- ce que chaque module enlève et ajoute, dans son propre repère
// Écran E : image (diamètre visible), verre (diamètre), verreEp, l et h (circuit), ep, prof (place derrière). Le rond est en haut du circuit, la languette descend. dessus, facultatif : du haut du circuit au haut du verre, quand le rond est plus bas.
// L'écran se glisse par derrière dans une poche du devant. Un bloc troué s'emboîte derrière lui, et dépasse de la coupe pour s'emboîter aussi dans l'arrière.
const LEVRE = 2, PAROI = 1.8, FICHES = 14;                      // devant du verre, tour de la poche, hauteur laissée aux fiches Dupont en bas du circuit
const cadre = E => { const l = E.l + .6, c = E.dessus == null ? E.l / 2 : E.dessus + E.verre / 2, haut = c + .3, bas = Math.max(E.dessus == null ? E.l / 2 : E.verre / 2, E.h - c) + .3, av = LEVRE + E.verreEp, dos = av + E.ep; return { l, h: haut + bas, z: (haut - bas) / 2, haut, bas, av, dos, coupe: dos + 5, fin: dos + 9.5 }; };
const bloc = (K, marge, r, y0, y1) => prisme(K.l + 2 * marge, K.h + 2 * marge, r, y0, y1).translate([0, 0, K.z]);
const aretes = (K, h) => unir([K.coupe - 2.2, K.coupe + 2.2].flatMap(y => { const p = [[K.l / 2 - .6, y - 1], [K.l / 2 + h, y - .15], [K.l / 2 + h, y + .15], [K.l / 2 - .6, y + 1]]; return [p, p.map(([a, b]) => [-a, b]).reverse()].map(q => plat([q]).extrude(20).translate([0, 0, -10])); }));
const poche = (K, y1) => bloc(K, 0, .8, 0, y1).add(aretes(K, .5));
function socle(E) {
  const K = cadre(E), rond = (d, y, h, d2 = d) => cyl(d, h, d2).rotate([-90, 0, 0]).translate([0, y, 0]);
  return rond(E.verre + 4, 0, K.av).add(bloc(K, .5, 2, K.av - 1.2, K.av)).subtract(unir([rond(E.image + .8, -1, K.av + 2), rond(E.image + 3.4, -.01, 1.3, E.image + .8), rond(E.verre + .6, LEVRE, E.verreEp + 5)]));      // rond devant, rectangulaire seulement contre le circuit
}
function tenon(E, jeu = .15) {                                             // le bloc : un cadre, ouvert en bas pour les fiches ; il n'appuie sur le circuit qu'au milieu des côtés
  const K = cadre(E), o = Math.min(24, E.l - 8), c = bloc(K, -jeu, 1.4, K.dos, K.fin).subtract(unir([bloc(K, -2.4, 1, K.dos - 1, K.fin + 1), pave(-o / 2, K.dos - 1, -K.bas - 1, o, 12, FICHES), pave(-99, K.dos - 1, 13, 198, 2.2, 99), pave(-99, K.dos - 1, -112, 198, 2.2, 99)]));
  return unir([c, pave(-K.l / 2 + 1, K.dos + 3.5, FICHES - K.bas, K.l - 2, K.fin - K.dos - 3.5, 2.2), aretes(K, .35)]);
}
const tenonPlat = m => m.rotate([-90, 0, 0]);                   // la barre contre le plateau : rien ne s'imprime dans le vide
// Le kit d'essai d'un écran : l'avant et l'arrière du logement, et trois blocs plus ou moins serrés, marqués de 1 à 3 trous. Tout s'imprime à plat, sans support.
function kit(E) {
  const K = cadre(E), o = Math.min(14, E.l / 2 - 4), rond = (d, y, h, d2 = d) => cyl(d, h, d2).rotate([-90, 0, 0]).translate([0, y, 0]), trous = unir([rond(E.image + .8, -1, K.av + 2), rond(E.image + 3.4, -.01, 1.3, E.image + .8), rond(E.verre + .6, LEVRE, E.verreEp + 5)]);
  const avant = bloc(K, PAROI, 3, 0, K.coupe).subtract(poche(K, K.fin)).add(bloc(K, PAROI, 3, 0, K.av).subtract(trous)).add(socle(E));
  const arriere = bloc(K, PAROI, 3, K.coupe, K.fin + 2.1).subtract(unir([poche(K, K.fin + .3), bloc(K, -4, 2, K.coupe - 1, K.fin + 9), pave(-o, K.coupe - 1, -K.bas - 5, 2 * o, K.fin, FICHES + 5)]));
  const b = [.1, .15, .22].map((jeu, i) => tenon(E, jeu).subtract(unir(Array.from({ length: i + 1 }, (_, n) => cyl(1.8, 12, 1.8, 24).translate([(n - i / 2) * 4, K.dos + 6.5, FICHES - K.bas - 5])))));
  return [['1-avant', avant.rotate([90, 0, 0])], ['2-arriere', tenonPlat(arriere)], ['3-bloc-serre-1-trou', tenonPlat(b[0])], ['4-bloc-normal-2-trous', tenonPlat(b[1])], ['5-bloc-souple-3-trous', tenonPlat(b[2])]].map(([nom, m]) => ({ nom, stl: maillage(m.translate([0, 0, -m.boundingBox().min[2]])) }));
}

// À quelle profondeur, dans le repère de l'objet, la coupe la plus proche traverse son contour : la première et la dernière fois. Le module entre par là.
function versCoupe(m, coins, coupes, y0) {
  let r = null; for (const c of coupes) {
    const n = [c.m[8], c.m[9], c.m[10]], sc = v => v.reduce((a, x, i) => a + x * n[i], 0), pente = sc([m[4], m[5], m[6]]); if (Math.abs(pente) < .35) continue; const d = sc([c.m[12], c.m[13], c.m[14]]);
    const l = coins.map(([x, z]) => (d - sc(pt(m, [x, 0, z]))) / pente), a = Math.min(...l), b = Math.max(...l); if (b > y0 && b < 260 && (!r || b < r[1])) r = [a, b];
  } return r;
}
function ecran(o, F, E, emb, coupes, plein) {                   // emb : une coupe passe au bon endroit, le bloc réunit les deux moitiés
  const K = cadre(E), FOND = E.prof, coins = [-1, 1].flatMap(s => [[s * K.l / 2, -K.bas], [s * K.l / 2, K.haut]]), vc = emb ? null : versCoupe(o.m, coins, coupes, K.dos), bout = emb ? K.fin + .3 : vc ? Math.max(K.fin + .3, vc[1] + .5) : FOND, gaine = emb ? K.fin + .3 : vc ? Math.max(K.dos, Math.min(vc[0], plein ? 260 : K.fin)) : plein ? FOND : K.fin + .3;
  // devant : on n'ouvre que la matière collée à l'écran, pas un sourcil ou un nez plus loin
  const R = E.image / 2 + 1; let sort = 0; for (const [r, n] of [[0, 1], [R * .5, 8], [R, 24]]) for (let i = 0; i < n; i++) { const a = i * 2 * Math.PI / n, q = [r * Math.cos(a), -.05, r * Math.sin(a)], h = F.rayCast(pt(o.m, q), pt(o.m, [q[0], -LOIN, q[2]])).map(h => h.distance * LOIN); if (h.length % 2) sort = Math.max(sort, Math.min(...h)); }
  const e = { renforts: [], reserves: [poche(K, bout).trimByPlane([0, 1, 0], K.av - 1.2).add(cyl(E.verre + 4, K.av).rotate([-90, 0, 0])).add(pave(-14, K.dos, -K.bas, 28, Math.max(FOND, K.fin) - K.dos, FICHES))], supports: [socle(E), bloc(K, PAROI, 2.6, K.av - 1.2, gaine).subtract(poche(K, 300))], percements: [cyl(E.image + 3.4, sort + 1, E.image + 3.4 + Math.min(sort, 8) * .8).rotate([90, 0, 0]).translate([0, .01, 0])], coupee: !!coupes.length && !emb && !vc, acces: emb || !!vc };
  let fin = 0;
  const sortie = (x, z) => {                                    // l'épaisseur de matière derrière l'écran, là où elle le touche ; jamais un autre mur plus loin
    const s = F.rayCast(pt(o.m, [x, 0, z]), pt(o.m, [x, LOIN, z])).map(r => ({ y: r.distance * LOIN, n: r.normal })).filter(r => r.y > FOND).sort((a, b) => a.y - b.y)[0]; return s && s.n[0] * o.m[4] + s.n[1] * o.m[5] + s.n[2] * o.m[6] > 0 ? s.y : 0;
  };
  e.libre = !sortie(0, 0); if (o.trappe) for (const x of [-K.l / 2, 0, K.l / 2]) for (const z of [-K.bas, 0, K.haut]) { const y = sortie(x, z); if (y) fin = Math.max(fin, y + 2); }
  if (fin) {
    const boss = j => unir([-1, 1].map(s => M.Manifold.sphere(2.5, 48).translate([s * (K.l / 2 - .75 + j), FOND + 3.2, 0])));
    e.reserves.push(bloc(K, 1.5, 3, FOND, fin), boss(.1)); e.couvercle = [bloc(K, 1.35, 2.85, FOND + .1, fin), boss(0)];
  }
  e.renforts.push(bloc(K, 2.4, 3.9, -o.enf - 5, fin || K.fin + .3)); if (emb) e.renforts.push(bloc(K, 60, 3, K.coupe + .02, K.fin + .3));      // une cloison à l'arrière, tenue par toute la paroi
  e.corps = bloc(K, 1.2, 2.7, K.av - .8, K.fin).add(cyl(E.verre + 3, K.av).rotate([-90, 0, 0]).translate([0, .5, 0])); e.fil = [0, FOND - 8, 7 - K.bas]; return e;
}
// Carte B : l (largeur), long, ep. Composants dessous, picots et Dupont dessus.
const ZB = 7;
function esp32(o, B, coupes, plein, F) {                                          // plateau, rails et butée ; le trou de la prise est à l'origine
  const g = .25, m = 2.4, L = B.l, lz = ZB + B.ep + .3, Y = B.long + 2.5, dehors = o.entree === 'carte', l0 = L + 2 * (g + m), P = [pave(-l0 / 2, 0, 0, l0, Y, 2.4)];
  const R = []; for (const s of [-1, 1]) { const x = (a, l) => s > 0 ? a : -a - l; R.push(pave(x(L / 2 - .5, .5 + g + m), 1.7, 2.3, .5 + g + m, B.long - .8, ZB - 2.3), pave(x(L / 2 + g, m), 0, 2.3, m, B.long + 1, lz + 1.6 - 2.3)); }
  const vc = plein && !dehors && versCoupe(o.m, [-1, 1].flatMap(s => [[s * (l0 / 2 + 1.8), 1.6 - ZB], [s * (l0 / 2 + 1.8), 29.6 - ZB]]), coupes, Y), bout = vc ? Math.max(Y - .9, vc[1] - 1.9) : Y - .9;      // plein : un tunnel jusqu'à la coupe, par où la carte entre
  R.push(pave(-l0 / 2, 0, 2.3, l0, 1.8, lz + 1.6 - 2.3), M.Manifold.hull([pave(-4, 0, lz, 8, 4.8, 1.6), pave(-4, 0, lz + .6, 8, 5.8, 1)]));
  let rails = unir(R); if (dehors) rails = rails.rotate([0, 0, 180]).translate([0, Y, 0]);
  P.push(rails); const bas = m => m.translate([0, 0, -ZB + 1.6]), dessous = o.pied > 0 ? pave(-l0 / 2, 0, -o.pied, l0, Y, o.pied + .1) : null;
  // de la prise jusqu'à l'air libre : loin du bord, c'est un tunnel où passe la fiche du câble
  let loin = o.enf; for (const [x, z] of [[0, 0], [-7, 0], [7, 0], [0, -5], [0, 5]]) { const h = F.rayCast(pt(o.m, [x, 0, z]), pt(o.m, [x, -LOIN, z])).map(h => h.distance * LOIN); if (h.length % 2) loin = Math.max(loin, Math.min(Math.min(...h), o.enf + 30)); }
  const tunnel = loin > 12, prise = (j, y0, y1) => prisme(13.5 + tunnel + j, 8.5 + tunnel + j, 3.6 + j / 2, y0, y1);
  return { renforts: [bas(pave(-l0 / 2 - 3.5, 0, -2, l0 + 7, 8, 30)), ...(tunnel ? [prise(5, -loin, 1)] : []), ...(dessous ? [bas(dessous)] : [])], supports: [bas(unir(P))], corps: bas(P[0]), fil: [0, Y * .68, 11],
    gaines: [...(tunnel ? [prise(3.6, 6 - loin, .5)] : []), ...(vc ? [bas(pave(-l0 / 2 - 3.6, 5, -1.8, l0 + 7.2, Y - 1.7, 31.6)), bas(pave(-l0 / 2 - 3.6, 5, -1.8, l0 + 7.2, bout - .8, 21.6))] : [])], place: bas(pave(-l0 / 2 - 1.8, 2.4, 0, l0 + 3.6, Y - .9, 28)),
    reserves: [bas(pave(-l0 / 2 - 1.8, dehors ? -.01 : 2.4, 0, l0 + 3.6, dehors ? Y + 4 : Y - .9, 28)), ...(vc ? [bas(pave(-l0 / 2 - 1.8, 2.4, 0, l0 + 3.6, bout, 18))] : [])],
    percements: [dehors ? bas(pave(-L / 2 - 3, -o.enf - 15, 2.4, L + 6, o.enf + 15.5, 21)) : prise(0, -loin - 15, 2.6)] };
}
function trou(o) {
  const { l, h, p } = o, plus = o.mode === 'ajouter', y0 = plus ? -p : -2 - o.enf, y1 = plus ? 2 : p;
  if (o.forme === 'sphere') return M.Manifold.sphere(.5, 64).scale([l, p, h]);
  if (o.forme === 'pave') return pave(-l / 2, y0, -h / 2, l, y1 - y0, h);
  return cyl(1, y1 - y0).rotate([-90, 0, 0]).scale([l, 1, h]).translate([0, y0, 0]);
}

// ---------- tétons d'une coupe : on cherche, dans la section, des places libres et bien écartées
const TET = { d: 4, long: 13, jeu: .25, manchon: 8.6 };
function tetons(o, F, plein) {
  const inv = inverse(o.m), S = F.transform(inv).slice(0), lieux = [];
  for (const r of S.decompose().filter(r => r.area() > 60).sort((a, b) => b.area() - a.area()).slice(0, 4)) {
    let c = []; for (const poly of r.offset(-4.7).toPolygons()) for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4)); for (let k = 0; k < n; k++) c.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
    if (!c.length) continue; const pas = Math.max(1, Math.floor(c.length / 60)); c = c.filter((_, i) => i % pas === 0); const pris = [], voulu = r.area() > 1200 ? 3 : 2; let x0 = 0, y0 = 0; for (const q of c) { x0 += q[0] / c.length; y0 += q[1] / c.length; }
    for (let essai = 0; essai < 60 && c.length && pris.length < voulu; essai++) {
      const ecart = q => pris.length ? Math.min(...pris.map(k => Math.hypot(k[0] - q[0], k[1] - q[1]))) : Math.hypot(q[0] - x0, q[1] - y0); let i = 0; for (let k = 1; k < c.length; k++) if (ecart(c[k]) > ecart(c[i])) i = k;
      const q = c.splice(i, 1)[0]; if (pris.length && Math.min(...pris.map(k => Math.hypot(k[0] - q[0], k[1] - q[1]))) < 10) break;
      const t = cyl(TET.manchon, 15.5, TET.manchon, 24).translate([q[0], q[1], -7.75]).transform(o.m), coeur = cyl(5.4, 15, 5.4, 16).translate([q[0], q[1], -7.5]).transform(o.m); if (vol(coeur.subtract(F)) > 3 || plein && vol(t.intersect(plein)) > .5) continue; pris.push(q);
    }
    lieux.push(...pris);
  }
  return lieux;
}

// ---------- une corne se clipse : son pied passe la paroi, un épaulement l'empêche de s'enfoncer, et une épingle plate, glissée par la coupe, le traverse à l'intérieur
// Repère : z sort de la coque, y va vers la coupe, 0 est à la surface. null : pas la place ici, la corne se colle.
const EPINGLE = { l: 2.6, ep: 2, bec: .8, tete: 3.6, jeu: .15 };
function clipser(a, F, v, coupes, serre) {
  if (!a.pied || !v.on || coupes.length !== 1) return null;
  const sc = (p, q) => p.reduce((s, x, i) => s + x * q[i], 0), { c } = a.pied, o = coupes[0].m, b = F.boundingBox(), { l, ep, bec, tete, jeu } = EPINGLE, HAUT = -1.6, BAS = -2.7;      // l'épaulement, sous la surface, même là où la coque s'arrondit
  let y = [o[8], o[9], o[10]], d = sc(y, [o[12], o[13], o[14]]) - sc(y, c); if (d < 0) { y = y.map(x => -x); d = -d; }
  const loin = c.map((x, i) => x - (b.min[i] + b.max[i]) / 2), k = sc(loin, y), vers = loin.map((x, i) => x - k * y[i]), n0 = Math.hypot(...vers); if (n0 < 1) return null;
  const tir = F.rayCast(c.map((x, i) => x - vers[i] / n0 * 12), c.map((x, i) => x + vers[i] / n0 * 30)).sort((p, q) => q.distance - p.distance)[0]; if (!tir) return null;
  const nn = sc(tir.normal, y); let z = tir.normal.map((x, i) => x - nn * y[i]); const nz = Math.hypot(...z); if (Math.abs(nn) > .5) return null; z = z.map(x => x / nz);
  const s = F.rayCast(c.map((x, i) => x - z[i] * 12), c.map((x, i) => x + z[i] * 30)).sort((p, q) => q.distance - p.distance)[0]; if (!s) return null;
  const x = [y[1] * z[2] - y[2] * z[1], y[2] * z[0] - y[0] * z[2], y[0] * z[1] - y[1] * z[0]], ici = [...x, 0, ...y, 0, ...z, 0, ...s.position, 1];
  // le pied est centré sous la corne telle qu'elle est à cet endroit : rien ne dépasse autour
  const t = a.m.transform(inverse(ici)).slice(HAUT); if (t.isEmpty()) return null; const e = t.bounds(), cx = (e.min[0] + e.max[0]) / 2, cy = (e.min[1] + e.max[1]) / 2, r1 = Math.min(e.max[0] - e.min[0], e.max[1] - e.min[1]) / 2 - 1.1, B = r1 + .35; if (r1 < l + 1.2 || d - cy < B + 2.2) return null;
  const m = [...ici.slice(0, 12), ...pt(ici, [cx, cy, 0]), 1], h = v.ep + jeu, bas = h + ep + 1.8, T = q => q.transform(m);
  const garde = j => pave(-60, -60, HAUT - j, 120, 120, 120), col = t.translate([-cx, -cy]);
  const pied = (j, fond) => unir([cyl(2 * (r1 + j), fond + HAUT).translate([0, 0, -fond]), M.Manifold.hull([(j ? col.offset(j, 'Round', 2, 48) : col).extrude(.02).translate([0, 0, HAUT - j - .01]), cyl(2 * (r1 + j), .02).translate([0, 0, BAS - j])])]);
  const corne = a.m.transform(inverse(m)), q = corne.boundingBox(), mi = [0, 1, 2].map(i => (q.min[i] + q.max[i]) / 2), large = corne.translate(mi.map(t => -t)).scale([0, 1, 2].map(i => 1 + 2 * jeu / (q.max[i] - q.min[i]))).translate(mi);
  const pointe = B + 2.4, epingle = plat([[-tete, B + 1.6], [-tete, B], [-l, B], [-l, -B], [-l - bec, -B], [-l + .8, -pointe], [-1.1, -pointe], [-1.1, B - 1.5], [1.1, B - 1.5], [1.1, -pointe], [l - .8, -pointe], [l + bec, -B], [l, -B], [l, B], [tete, B], [tete, B + 1.6]]).extrude(ep);
  const passe = pave(-tete - .2, -pointe - .4, -h - ep - jeu, 2 * tete + .4, pointe + .4 + d - cy + 1, ep + 2 * jeu);
  const enleve = T(unir([large.intersect(garde(jeu)), pied(jeu, bas + .4), passe])), piece = corne.intersect(garde(0)).add(pied(0, bas)).subtract(pave(-l - .2, -30, -h - ep - jeu, 2 * l + .4, 60, ep + 2 * jeu)), mise = epingle.translate([0, 0, -h - ep]);
  if (serre.length && vol(T(unir([pied(jeu, bas + .4), passe])).intersect(unir(serre))) > .5) return null;      // un écran ou une carte est déjà là
  if (piece.decompose().filter(t => vol(t) > 1).length !== 1) return null;
  return { enleve, m: T(piece), plat: piece, epingle, mise: T(mise) };
}

function calculer(p) {
  const F = faireForme(p), KE = cadre(p.mat.ecran), alertes = [], pieces = [], dehors = []; let corps = F, creux = null, petit = false, acces = false;
  if (p.vider.on) { creux = faireVide(F, p.vider); if (!creux) alertes.push('La pièce est trop fine pour être vidée à cette épaisseur.'); }
  if (creux) {
    let v = creux; if (p.vider.dessous) { const z = F.boundingBox().min[2], s = creux.slice(creux.boundingBox().min[2] + .8); if (!s.isEmpty()) v = v.add(s.extrude(p.vider.ep + 6).translate([0, 0, z - 3])); } corps = F.subtract(v);
  }
  const coupes = p.objets.filter(o => o.type === 'coupe');
  const emboite = o => p.objets.some(c => { if (c.type !== 'coupe' || Math.abs([4, 5, 6].reduce((a, i, k) => a + o.m[i] * c.m[8 + k], 0)) < .98) return false; const y = [0, 1, 2].reduce((a, k) => a + (c.m[12 + k] - o.m[12 + k]) * o.m[4 + k], 0); return Math.abs(y - KE.coupe) < 1.5; });
  const L = p.objets.map(o => ({ o, e: o.type === 'ecran' ? ecran(o, F, p.mat.ecran, emboite(o), coupes, !creux) : o.type === 'esp' ? esp32(o, p.mat.esp, coupes, !creux, F) : null })).filter(x => x.e).map(({ o, e }) => {
    const T = m => m.transform(o.m); for (const k of ['renforts', 'reserves', 'supports', 'percements']) e[k] = e[k].map(T); e.corps = T(e.corps); e.place = T(e.place ?? poche(KE, KE.fin)); e.gaines = (e.gaines ?? []).map(T); e.sort = vol(e.corps.subtract(F)) / vol(e.corps); if (e.couvercle) e.couvercle = e.couvercle.map(T); return { o, e };
  });
  const trous = p.objets.filter(o => o.type === 'trou').map(o => ({ o, m: trou(o).transform(o.m) }));
  const ajouts = trous.filter(t => t.o.mode === 'ajouter').map(t => t.m), enleve = trous.filter(t => t.o.mode !== 'ajouter').map(t => t.m);
  if (creux && L.length) corps = corps.add(unir(L.flatMap(x => x.e.renforts)).intersect(F));
  if (ajouts.length) corps = unir([corps, ...ajouts]);
  // les fils : un passage entre chaque ESP32 et chaque écran
  const fils = []; for (const a of L) if (a.o.type === 'esp' && a.o.fils) for (const b of L) if (b.o.type === 'ecran') {
    const l = [a, b].map(x => pt(x.o.m, x.e.fil)), boules = l => M.Manifold.hull(l.map(q => M.Manifold.sphere(6, 24).translate(q))); let f = boules(l);
    // une rainure ouverte sur la coupe : on couche les fils dedans, au lieu de les enfiler. Le tour de la poche reste entier, il tient le bloc.
    for (const c of coupes) { let n = [c.m[8], c.m[9], c.m[10]], d = n.reduce((s, x, i) => s + x * c.m[12 + i], 0), h = l.map(q => n.reduce((s, x, i) => s + x * q[i], 0) - d); if (h[0] < 0) { n = n.map(x => -x); d = -d; h = h.map(x => -x); } if (Math.min(...h) < 0 || Math.max(...h) > 120) continue;
      f = boules([...l, ...l.map((q, k) => q.map((x, i) => x - n[i] * h[k]))]).trimByPlane(n, d); for (const x of L) if (x.o.type === 'ecran') f = f.subtract(bloc(KE, PAROI, 2.6, 0, KE.fin + .3).transform(x.o.m)); f = f.add(boules(l).trimByPlane(n, d)); break; }
    fils.push(f);
  }
  if (!creux) corps = unir([corps, ...L.flatMap(x => x.e.gaines), ...fils.map(m => m.minkowskiSum(M.Manifold.sphere(1.8, 12)))]);      // le tunnel des fils garde une paroi s'il passe près du bord
  const reserves = [...L.flatMap(x => x.e.reserves), ...fils]; if (reserves.length) corps = M.Manifold.difference([corps, ...reserves]);
  const supports = L.flatMap(x => x.e.supports.map(m => x.o.raser || x.o.type === 'esp' && x.e.sort < .12 ? m.intersect(F) : m)); if (supports.length) corps = unir([corps, ...supports]);
  const perce = [...L.flatMap(x => x.e.percements), ...enleve]; if (perce.length) corps = M.Manifold.difference([corps, ...perce]);

  const clips = [], couleurs = accents.map(a => { let m = a.m; const k = clipser(a, F, p.vider, coupes, [...L.map(x => x.e.place), ...fils, ...enleve]); if (k) { corps = corps.subtract(k.enleve); clips.push(k); return { ...a, m: k.m, plat: k.plat }; } if (m.intersect(F).volume() > 2) { const b = m.boundingBox(), c = [0, 1, 2].map(i => (b.min[i] + b.max[i]) / 2), k = [0, 1, 2].map(i => 1 + .3 / (b.max[i] - b.min[i])); corps = corps.subtract(m.translate(c.map(x => -x)).scale(k).translate(c)); } if (perce.length) m = M.Manifold.difference([m, ...perce]); return { ...a, m }; });
  const ressort = o => contour(KE.l / 2 + PAROI, -KE.bas - PAROI, KE.haut + PAROI, 3).filter(([x, z]) => [KE.av, KE.coupe].some(y => { const a = pt(o.m, [x, y, z]); return !dedans(F, a) && !F.rayCast(a, pt(o.m, [x * 9, y, KE.z + (z - KE.z) * 9])).length; })).length > 1;      // dehors, et sans rien autour : dans une orbite, ça ne se voit pas
  for (const { o, e } of L) {
    const k = e.sort; if (k >= (o.type === 'ecran' ? .5 : .12)) { const d = e.corps.subtract(F); dehors.push(maillage(d)); if (!o.raser) petit = true; if (!o.raser) alertes.push(`${o.nom} : ${k > .97 ? 'il est hors de la pièce' : 'il dépasse de la pièce'} (en rouge).`); }
    if (o.type === 'ecran' && k < .5 && ressort(o)) { petit = true; alertes.push(`${o.nom} : un coin de son cadre ressort. Déplace-le, enfonce-le, ou agrandis la pièce.`); }
    if (o.type === 'ecran' && e.coupee) alertes.push(`${o.nom} : la coupe ne passe pas derrière lui, il ne peut pas entrer.`); else if (o.type === 'ecran' && !e.couvercle && !e.libre && !e.acces && !(creux && p.vider.dessous) && k < .97) { acces = true; alertes.push(`${o.nom} : il faut une ouverture pour le monter, une coupe ou une trappe arrière.`); }
    if (o.type === 'esp' && o.entree !== 'carte' && !coupes.length && !(creux && p.vider.dessous) && k < .5) alertes.push(`${o.nom} : la carte ne peut pas entrer. Choisis l'ouverture pour la carte, ou ajoute une coupe.`);
  }
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) if (vol(L[i].e.corps.intersect(L[j].e.place)) + vol(L[j].e.corps.intersect(L[i].e.place)) > 5) { petit = true; alertes.push(`${L[i].o.nom} et ${L[j].o.nom} se touchent : écarte-les.`); }

  const chevilles = [];
  for (const o of coupes) if (o.tetons) {
    const plein = [...reserves, ...perce].length ? unir([...reserves, ...perce]) : null, l = tetons(o, F, plein); if (!l.length) { alertes.push(`${o.nom} : pas de place pour des tétons ici, il faudra coller.`); continue; } if (l.length < 2) alertes.push(`${o.nom} : un seul téton trouve sa place ici, la pièce pourra tourner.`);
    const mets = (d, h) => unir(l.map(q => cyl(d, h, d, 40).translate([q[0], q[1], -h / 2]))).transform(o.m);
    let man = mets(TET.manchon, 15.5).intersect(F); if (plein) man = man.subtract(plein); corps = corps.add(man).subtract(mets(TET.d + 2 * TET.jeu, TET.long + 1));
    const t = unir([cyl(TET.d - 1.2, .6, TET.d, 40), cyl(TET.d, TET.long - 1.2, TET.d, 40).translate([0, 0, .6]), cyl(TET.d, .6, TET.d - 1.2, 40).translate([0, 0, TET.long - .6])]);
    chevilles.push({ vue: unir(l.map(q => t.translate([q[0], q[1], -TET.long / 2]))).transform(o.m), n: l.length, t });
  }
  let parts = [corps]; for (const o of coupes) { const n = [o.m[8], o.m[9], o.m[10]], d = n[0] * o.m[12] + n[1] * o.m[13] + n[2] * o.m[14]; parts = parts.flatMap(m => m.splitByPlane(n, d)).filter(m => !m.isEmpty()); }
  const mini = Math.max(40, parts.reduce((s, m) => s + vol(m), 0) * .005); let morceaux = parts.flatMap(m => m.decompose()).filter(m => vol(m) > mini); if (morceaux.length > 12) morceaux = parts; morceaux.sort((a, b) => vol(b) - vol(a));
  if (!morceaux.length) throw Error('Il ne reste plus de matière. Annule le dernier geste.');
  if (morceaux.length > 1 && !coupes.length) alertes.push(`La pièce est en ${morceaux.length} morceaux séparés.`);
  const poser = (nom, genre, m, plat = m) => { const v = maillage(m), V = vol(m), peau = Math.min(V, m.surfaceArea() * 1.1); pieces.push({ nom, genre, volume: V, poids: (peau + (V - peau) * .15) * .00124, vue: v, stl: maillage(plat.translate([0, 0, -plat.boundingBox().min[2]])), centre: [0, 1, 2].map(i => { const b = m.boundingBox(); return (b.min[i] + b.max[i]) / 2; }) }); };
  const seule = coupes.length === 1 && Math.abs(coupes[0].m[10]) < .7 ? inverse(coupes[0].m) : null, couche = m => { if (!seule) return m; const q = m.transform(seule), b = q.boundingBox(); return b.max[2] > -b.min[2] ? q : q.rotate([180, 0, 0]); };
  const face = morceaux.length === 2 && seule ? m => { const b = m.boundingBox(); return b.min[1] + b.max[1]; } : null; if (face) morceaux.sort((a, b) => face(a) - face(b));
  morceaux.forEach((m, i) => poser(face ? ['Devant', 'Derrière'][i] : morceaux.length > 1 ? 'Pièce ' + (i + 1) : 'Pièce', 'corps', m, couche(m)));
  for (const a of couleurs) if (!a.m.isEmpty()) { poser(a.nom, 'accent', a.m, a.plat); Object.assign(pieces[pieces.length - 1], { coul: a.coul, libre: !!a.libre, devant: !!a.devant }); }
  const LE = L.filter(x => x.o.type === 'ecran');
  for (const { o, e } of LE) if (e.couvercle) { let c = F.intersect(e.couvercle[0]).add(e.couvercle[1].intersect(F)); if (enleve.length) c = M.Manifold.difference([c, ...enleve]); const g = c.decompose().filter(m => vol(m) > 40); if (g.length) { c = unir(g); poser('Trappe' + (LE.length > 1 ? ' ' + o.nom : ''), 'trappe', c, c.transform(inverse(o.m)).rotate([90, 0, 0])); } }
  for (const { o } of LE) poser('Bloc' + (LE.length > 1 ? ' ' + o.nom : ''), 'clips', tenon(p.mat.ecran).transform(o.m), tenonPlat(tenon(p.mat.ecran)));
  chevilles.forEach((c, i) => poser('Tétons' + (chevilles.length > 1 ? ' ' + (i + 1) : ''), 'tetons', c.vue, unir(Array.from({ length: c.n }, (_, k) => c.t.translate([k * 8, 0, 0])))));
  if (clips.length) poser('Épingles des cornes', 'tetons', unir(clips.map(c => c.mise)), unir(clips.map((c, i) => c.epingle.translate([i * 12, 0, 0]))));
  return { pieces, alertes, dehors, petit, acces };
}

// ---------- trouver la place et la taille. « s » : combien le modèle est agrandi par rapport à F ; on rapetisse les modules d'autant pour chercher dans F.
const reduire = (m, s) => m.map((v, i) => i < 12 && i % 4 < 3 ? v / s : v), avancer = (m, y) => { const r = m.slice(); for (let i = 0; i < 3; i++) r[12 + i] += m[4 + i] * y; return r; };
const contour = (x, z0, z1, r) => { const l = []; for (const [cx, cz, a0] of [[x - r, z1 - r, 0], [r - x, z1 - r, 90], [r - x, z0 + r, 180], [x - r, z0 + r, 270]]) for (const a of [0, 45, 90]) { const t = (a0 + a) * Math.PI / 180; l.push([cx + r * Math.cos(t), cz + r * Math.sin(t)]); } l.push([0, z0], [0, z1], [x, (z0 + z1) / 2], [-x, (z0 + z1) / 2]); return l; };
function gabarit(type, mat, libre) {                            // la place prise par un module, en morceaux : un contour à plusieurs profondeurs, et sa boîte pour les chocs
  if (type === 'ecran') {
    const E = mat.ecran, K = cadre(E), r = E.verre / 2 + 2, y0 = K.av - .8, fin = libre ? E.prof : K.fin, rond = Array.from({ length: 16 }, (_, i) => [r * Math.cos(i * Math.PI / 8), r * Math.sin(i * Math.PI / 8)]);
    const bord = contour(K.l / 2 + PAROI, -K.bas - PAROI, K.haut + PAROI, 3), l = [{ bord: rond, ys: [.6], x: r, z0: -r, z1: r }, { bord, ys: [y0, K.coupe, fin], x: K.l / 2 + 1, z0: -K.bas - 1, z1: K.haut + 1 }];
    if (!libre) l.push({ bord: contour(15.2, -K.bas - 1.4, FICHES - K.bas, 1), ys: [K.fin, (K.fin + E.prof) / 2, E.prof], x: 14, z0: -K.bas, z1: FICHES - K.bas });
    return { l, creux: [...rond.map(([x, z]) => [x, z, .3]), ...bord.map(([x, z]) => [x, z, y0 - .3])], fond: libre ? E.prof : K.fin, K };
  }
  const x = mat.esp.l / 2 + 2, z0 = 1.6 - ZB, fond = mat.esp.long + 4, creux = []; for (let i = -2; i <= 2; i++) for (let j = 0; j <= 4; j++) creux.push([i * x / 2, z0 + (6 - z0) * j / 4, 0]);
  return { l: [{ bord: contour(mat.esp.l / 2 + 4.6, z0, z0 + 28, 1), ys: [4, fond / 2, fond], x, z0, z1: 6 }], creux, fond };
}
const DIR = [.0731, .9861, .1493];
const dedans = (F, q) => F.rayCast(q, q.map((x, i) => x + DIR[i] * 5000)).length % 2 === 1;
function creuxDe(F, m, g, pose) {                           // de combien rentrer le module pour que son tour affleure ; dans une orbite, c'est négatif : il avance
  let y = -1 / 0; const l = []; for (const [x, z, d] of g.creux) { const r = F.rayCast(pt(m, [x, -30, z]), pt(m, [x, 25, z])).map(r => r.distance * 55 - 30); if (r.length) { y = Math.max(y, Math.min(...r) - d); l.push(Math.min(...r) - d); } }
  if (pose && l.length) { l.sort((a, b) => a - b); const c = F.rayCast(pt(m, [0, -30, 0]), pt(m, [0, 25, 0])).map(r => r.distance * 55 - 30); const c0 = c.length ? Math.min(...c) : 0, orbite = l[l.length >> 1] < c0 - 2; return Math.round(2 * Math.max(-25, orbite ? Math.min(l[Math.floor(l.length * .7)], c0) : Math.min(y, c0 + 9))) / 2; }      // posé à la main. Dans une orbite, il avance jusqu'aux bords
  return Number.isFinite(y) ? Math.max(0, Math.min(20, Math.ceil(y * 2) / 2)) : 0;
}
function rentre(F, m, g, enfs) { for (const e of enfs) { const n = avancer(m, e); if (g.l.every(q => q.ys.every(y => q.bord.every(([x, z]) => dedans(F, pt(n, [x, y, z])))))) return e; } return null; }
const essais = (F, m, g, max) => { const e = creuxDe(F, m, g); return [0, .5, 1, 2, 3.5, 5].map(x => e + x).filter(x => x <= max); };
const enfoncer = p => { const F = faireForme(p); return { enf: creuxDe(F, p.m, gabarit(p.type, p.mat), p.type === 'ecran') }; };
function sens(p) {                                              // vers où regarde la surface, en moyenne sous le module : une bosse sous le clic ne le met pas de travers
  const F = faireForme(p), R = p.type === 'ecran' ? p.mat.ecran.verre / 2 : 10, l = []; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const x = i * R / 3, z = j * R / 3; if (Math.hypot(x, z) > R + .1) continue; const h = F.rayCast(pt(p.m, [x, -30, z]), pt(p.m, [x, 25, z])).map(r => r.distance * 55 - 30); if (h.length) l.push([x, z, Math.min(...h)]); }
  const c = l.map(v => v[2]).sort((a, b) => a - b)[l.length >> 1], v = l.filter(q => Math.abs(q[2] - c) < 14); if (v.length < 6) return {}; const n = v.length, moy = k => v.reduce((a, q) => a + q[k], 0) / n, mx = moy(0), mz = moy(1), my = moy(2), S = (a, b) => v.reduce((t, q) => t + a(q) * b(q), 0), X = q => q[0] - mx, Z = q => q[1] - mz, Y = q => q[2] - my;
  const xx = S(X, X), zz = S(Z, Z), xz = S(X, Z), xy = S(X, Y), zy = S(Z, Y), d = xx * zz - xz * xz; if (d < 1e-6) return {}; const a = (xy * zz - zy * xz) / d, b = (zy * xx - xy * xz) / d, k = Math.hypot(a, 1, b); return { n: [0, 1, 2].map(i => (a * p.m[i] - p.m[4 + i] + b * p.m[8 + i]) / k) };
}
function ranger(p) {                                            // la carte juste derrière les écrans, prise vers le dos, avec un tunnel pour le câble. p.m : son orientation ; p.ecrans : leurs matrices
  const F = faireForme(p), K = cadre(p.mat.ecran), B = p.mat.esp, g = gabarit('esp', p.mat), n = [-p.m[4], -p.m[5], -p.m[6]], x = [p.m[0], p.m[1], p.m[2]], z = [p.m[8], p.m[9], p.m[10]], sc = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0), E = p.ecrans.map(m => [m[12], m[13], m[14]]), c = [0, 1, 2].map(i => E.reduce((s, q) => s + q[i], 0) / E.length);
  let mieux = null; for (const dz of [-2, 2, -4, 6, 10, -9, 14, -14, -20, -28]) for (const dx of [0, -8, 8, -16, 16]) for (const recul of [0, 4, 8, 14, 22, 32]) {
    const c1 = c.map((v, i) => v + z[i] * dz + x[i] * dx); let fond = -1 / 0;
    for (const q of E) { const d = q.map((v, i) => c1[i] - v), gene = Math.abs(sc(d, x)) < 15 + B.l / 2 + 4.5 && sc(d, z) - ZB - .4 < FICHES - K.bas && sc(d, z) + 23 > -K.bas; fond = Math.max(fond, sc(q, n) + (gene ? p.mat.ecran.prof + 1.5 : K.fin + 1.5)); }
    const O = c1.map((v, i) => v + n[i] * (fond + recul + g.fond - sc(c1, n))), m = p.m.slice(); for (let i = 0; i < 3; i++) m[12 + i] = O[i]; if (!g.l.every(q => q.ys.every(y => q.bord.every(([a, b]) => dedans(F, pt(m, [a, y, b])))))) continue;
    const A = O.map((v, i) => v + x[i] * .13 + z[i] * .09), h = F.rayCast(A, A.map((v, i) => v + n[i] * LOIN)).map(r => r.distance * LOIN); if (h.length % 2 === 0) continue; const t = Math.min(...h), note = recul + Math.abs(dz) * .8 + Math.abs(dx) * 3 + t * .1;      // près des écrans d'abord, bien au milieu, puis le tunnel le plus court
     if (t < 145 && (!mieux || note < mieux.note)) mieux = { note, enf: Math.round(t * 2) / 2, pos: O.map((v, i) => v + n[i] * Math.round(t * 2) / 2) };
  }
  return mieux ?? {};
}
const DEVANT = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], DERRIERE = [-1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0];

function placer(F, p, gE, gB, s, pas, encore) {                 // la première taille, à partir de s, où tout rentre
  const b = F.boundingBox(), D = b.max.map((x, i) => x - b.min[i]), K = gE.K, bord = (z, dos) => { const l = F.rayCast([0, -5000, z], [0, 5000, z]).map(q => q.position[1]); return l.length ? dos ? Math.max(...l) : Math.min(...l) : null; };
  const zs = (p.z ? [0, .015, .03, .045, .06, .08, -.02].map(d => p.z + d * p.taille) : Array.from({ length: 15 }, (_, i) => D[2] * (.2 + i * .05)).sort((x, y) => Math.abs(x - D[2] * .62) - Math.abs(y - D[2] * .62))).map(z => [z, bord(z)]).filter(x => x[1] !== null);
  const loin = p.z ? [] : Array.from({ length: 12 }, (_, i) => D[2] * (.08 + i * .06));
  for (s = Math.max(s, (K.l + 3) / D[0], (K.h + 3) / D[2], (gE.fond + gB.fond) / D[1]); encore(s); s *= pas) for (const [z, y] of zs) {
    const mE = reduire([...DEVANT, 0, y, z, 1], s), e = rentre(F, mE, gE, essais(F, mE, gE, 14)); if (e === null) continue;
    for (const zd of [...[-2, -4, 1, -5, 3, -9, -13, -18].map(d => z + d / s), ...loin]) {       // l'ESP32 au-dessus des fiches de l'écran touche presque le bloc ; sinon il passe derrière elles
      const yd = bord(zd, 1), dessus = (zd - z) * s - ZB - .4 >= FICHES - K.bas, fin = y + (e + (dessus ? K.fin + 1 : p.mat.ecran.prof + 1.2)) / s; if (yd === null || yd - (gB.fond + 1) / s < fin) continue;
      const mB = reduire([...DERRIERE, 0, yd, zd, 1], s), f = rentre(F, mB, gB, essais(F, mB, gB, 9)); if (f === null || yd - (f + gB.fond + .5) / s < fin) continue;
      return { s, ecran: { pos: [0, y * s, z * s], enf: e }, esp: { pos: [0, yd * s, zd * s], enf: f } };
    }
  }
  return { mini: s * p.taille };                                // trop grand pour une imprimante courante
}
function equiper(p) {                                           // écran devant, ESP32 derrière. Un fichier est agrandi au besoin ; un personnage (p.z) prend la plus petite taille, quitte à être plus profond
  const gE = gabarit('ecran', p.mat), gB = gabarit('esp', p.mat), max = Math.max(256, p.taille); if (!p.z) return { ...placer(faireForme(p), p, gE, gB, 1, 1.04, s => s * p.taille <= max), k: p.k };
  const F = faireForme({ ...p, k: 1 }); let r = { mini: max }, note = 1 / 0;
  for (const k of [1, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6]) { const c = k ** .35, q = placer(k === 1 ? F : F.scale([1, k, 1]), p, gE, gB, .3, 1.015, s => s * p.taille <= max && s * c < note); if (q.s) { r = { ...q, k }; note = q.s * c; } }
  if (r.s && p.marge) { const G = r.k === 1 ? F : F.scale([1, r.k, 1]), b = F.boundingBox(), q = placer(G, p, gE, gB, r.s + 2 * p.marge / (b.max[0] - b.min[0]), 1.015, s => s * p.taille <= max); if (q.s) r = { ...q, k: r.k }; }      // un bord de plus autour, au goût
  return r;
}
function justeTaille(p) {                                       // la plus petite taille où tous les modules posés rentrent
  const F = faireForme(p), L = p.objets.filter(o => o.type === 'ecran' || o.type === 'esp').map(o => ({ o, g: gabarit(o.type, p.mat, !p.emb) })); if (!L.length) return {};
  const D = F.boundingBox(), mini = Math.max(...L.map(({ g }) => g.fond)) / Math.max(...D.max.map((x, i) => x - D.min[i]));
  for (let s = Math.max(.15, mini * .8); s < 12 && s * p.taille < 1500; s *= 1.03) {
    const r = []; for (const { o, g } of L) { const m = reduire(o.m, s), e = rentre(F, m, g, essais(F, m, g, 14)); if (e === null) break; r.push({ id: o.id, enf: e, m: avancer(m, e), g }); } if (r.length < L.length) continue;
    const choc = r.some((a, i) => r.some((b, j) => i !== j && a.g.l.some(u => b.g.l.some(v => [0, .5, 1].some(t => u.bord.some(([x, z]) => { const q = pt(a.m, [x, u.ys[0] + (u.ys.at(-1) - u.ys[0]) * t, z]), d = [0, 1, 2].map(i => q[i] - b.m[12 + i]), l = [0, 4, 8].map(c => (d[0] * b.m[c] + d[1] * b.m[c + 1] + d[2] * b.m[c + 2]) * s * s); return Math.abs(l[0]) < v.x && l[1] > 0 && l[1] < v.ys.at(-1) && l[2] > v.z0 && l[2] < v.z1; })))))); if (choc) continue;
    return { s, enfs: r.map(({ id, enf }) => ({ id, enf })) };
  }
  return {};
}

function equiperDeux(p) {                                       // une coque faite pour deux écrans : leur place est connue, on cherche la taille et la profondeur
  const gE = gabarit('ecran', p.mat), K = gE.K, prise = [-1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  for (let s = Math.max(1, (K.l + 2 * PAROI + 1.2) / (2 * p.yeux)); s < 2.6; s *= 1.025) for (const k of [1, 1.12, 1.25, 1.45, 1.7, 2]) {
    const q = { ...p, taille: p.taille * s, k: (p.k0 ?? 1) * k }, F = faireForme(q), z = p.z * s, pos = [-1, 1].map(c => { const h = F.rayCast([c * p.yeux * s, -500, z], [c * p.yeux * s, 500, z]); return h.length ? [c * p.yeux * s, Math.min(...h.map(x => x.position[1])), z] : null; }); if (pos.includes(null)) continue;
    const ecrans = pos.map(o => { const m = [...DEVANT, ...o, 1], e = rentre(F, m, gE, [0, .5, 1, 2]); return e === null ? null : { pos: o, enf: e, m: avancer(m, e) }; }); if (ecrans.includes(null)) { if (k === 1) break; continue; }
    const esp = ranger({ ...q, m: prise, ecrans: ecrans.map(e => e.m) }); if (!esp.pos) continue;
    const a = [esp.pos[0] + .07, esp.pos[1] - esp.enf - p.mat.esp.long / 2, esp.pos[2] - ZB + 1.6], sol = F.rayCast(a, [a[0], a[1], -500]).map(h => a[2] - h.position[2]); return { s, k: q.k, ecrans, esp: { ...esp, pied: Math.min(60, Math.ceil(Math.min(60, ...sol))) } };      // pied : la carte repose sur le bas de la coque
  }
  return { mini: p.taille * 2.6 };
}

const oublier = () => { jeter(brut); for (const a of extras) jeter(a.m); extras = []; cleF = cleV = ''; };
let file = Promise.resolve();
onmessage = ({ data: d }) => { file = file.then(async () => {
  try {
    await pret; let r;
    menage(() => {
      if (d.quoi === 'lire') { const l = lire(d.buf, d.nom), o = ouvrir(l.t, n => postMessage({ info: n })); oublier(); brut = garder(o.m); unite = 100; r = { taille: l.taille, repare: o.repare, avant: o.avant, apres: o.apres }; }
      if (d.quoi === 'personnage') { const q = personnage(d.nom), b = q.corps.boundingBox(); q.corps.numTri(); oublier(); brut = garder(q.corps); unite = Math.max(...b.max.map((x, i) => x - b.min[i])); extras = q.accents.map(a => { a.m.numTri(); return { ...a, m: garder(a.m) }; }); r = { taille: unite, z: q.z, yeux: q.yeux }; }
      if (d.quoi === 'equiper') r = d.p.yeux ? equiperDeux(d.p) : equiper(d.p);
      if (d.quoi === 'juste') r = justeTaille(d.p);
      if (d.quoi === 'kit') r = kit(d.mat.ecran);
      if (d.quoi === 'forme') { const F = faireForme(d.p), b = F.boundingBox(); r = { modele: maillage(F), dim: b.max.map((x, i) => x - b.min[i]) }; }
      if (d.quoi === 'sens') r = sens(d.p);
      if (d.quoi === 'ranger') r = ranger(d.p);
      if (d.quoi === 'enfoncer') r = enfoncer(d.p);
      if (d.quoi === 'calculer') r = calculer(d.p);
    });
    postMessage({ id: d.id, r });
  } catch (x) { console.error(x); postMessage({ id: d.id, erreur: typeof x === 'object' && x?.message || 'Le calcul a échoué : le modèle est peut-être trop lourd pour cet appareil.' }); }
}); };

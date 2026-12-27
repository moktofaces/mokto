// Calculs de l'éditeur de coques, dans un fil à part. Tout part du fichier d'origine et de la liste des objets posés : rien n'abîme le modèle.
// Pièce : z en haut, en mm. Objet : son repère a -y vers l'extérieur de la pièce, z vers le haut ; « m » est sa matrice, colonne par colonne.
import { M, pret, garder, jeter, menage, cyl, pave, prisme, plat, maillage, lire, ouvrir, evider } from './solide.js';
import { personnage } from './personnages.js';
const LOIN = 600, AXE = { x: [90, 0, 0], y: [0, 90, 0], z: [0, 0, 90] };
let brut = null, unite = 100, extras = [], accents = [], forme = null, cleF = '', vide = null, cleV = '';
const unir = l => M.Manifold.union(l), vol = m => m.volume();
const pt = (m, [x, y, z]) => [0, 1, 2].map(i => m[i] * x + m[4 + i] * y + m[8 + i] * z + m[12 + i]);
const inverse = m => [m[0], m[4], m[8], 0, m[1], m[5], m[9], 0, m[2], m[6], m[10], 0, ...[0, 1, 2].map(i => -(m[i * 4] * m[12] + m[i * 4 + 1] * m[13] + m[i * 4 + 2] * m[14])), 1];

function faireForme({ rot, taille }) {                          // le modèle tourné, à sa taille, posé à z = 0
  const c = rot + '|' + taille; if (c === cleF) return forme;
  const tourner = m => { for (const a of rot) m = m.rotate(AXE[a]); return m; }, t = tourner(brut), b = t.boundingBox(), poser = m => m.translate([-(b.min[0] + b.max[0]) / 2, -(b.min[1] + b.max[1]) / 2, -b.min[2]]).scale(taille / unite), m = poser(t); m.numTri();
  jeter(forme); forme = garder(m); for (const a of accents) jeter(a.m); accents = extras.map(a => { const m = poser(tourner(a.m)); m.numTri(); return { ...a, m: garder(m) }; }); cleF = c; return forme;
}
function faireVide(F, v) {
  const c = cleF + '|' + v.ep; if (c === cleV) return vide; jeter(vide); vide = null; const r = evider(F, v.ep); if (r) { r.numTri(); vide = garder(r); } cleV = c; return vide;
}

// ---------- ce que chaque module enlève et ajoute, dans son propre repère
// Écran E : image (diamètre visible), verre (diamètre), verreEp, l et h (circuit), ep, prof (place derrière). Le rond est en haut du circuit, la languette descend.
const cadre = E => { const l = E.l + 9.7, haut = E.l / 2 + 2, bas = Math.max(E.l / 2, E.h - E.l / 2) + 2; return { l, h: haut + bas, z: (haut - bas) / 2, haut, bas, av: 3.2 + E.verreEp }; };
const bloc = (K, marge, r, y0, y1) => prisme(K.l + 2 * marge, K.h + 2 * marge, r, y0, y1).translate([0, 0, K.z]);
function socle(E) {
  const K = cadre(E), rond = (d, y, h, d2 = d) => cyl(d, h, d2).rotate([-90, 0, 0]).translate([0, y, 0]), ex = E.l / 2 + .3, P = [];
  for (const s of [-1, 1]) for (const z of [-9, 9]) P.push(pave(s * (ex + .9) - .9, K.av - 1, z - 5.2, 1.8, 6, 10.4).subtract(pave(s * (ex + .9) - 1.9, K.av + .2, z - 4.4, 3.8, 2.3, 8.8)));
  return M.Manifold.union([bloc(K, 0, 6, 0, K.av).subtract(M.Manifold.union([rond(E.image + .8, -1, K.av + 2), rond(E.image + 8.4, -.01, 2.41, E.image + .8), rond(E.verre + .6, 3.2, E.verreEp + 5)])), ...P]);
}
function profilClip(E) {
  const K = cadre(E), ex = E.l / 2 + .3, bx = ex + 1.95, appui = K.av + E.ep - .2, pont = K.av + E.ep + 10, cz = K.av + 2.4, miroir = p => p.map(([x, y]) => [-x, y]).reverse(), P = [[[-bx - 1.4, pont], [bx + 1.4, pont], [bx + 1.4, pont + 2.6], [-bx - 1.4, pont + 2.6]]];
  for (const q of [[[13, appui], [ex - .6, appui], [ex - .6, pont + .1], [13, pont + .1]], [[bx, pont + .1], [bx - .0, cz], [bx - .7, cz], [bx - .7, cz - .6], [bx + .5, K.av + .4], [bx + 1.4, K.av + .4], [bx + 1.4, pont + .1]]]) P.push(q, miroir(q));
  return M.CrossSection.union(P.map(p => plat([p]))).extrude(8);
}
const clips = E => M.Manifold.union([-13, 5].map(z => profilClip(E).translate([0, 0, z])));
const clipsPlats = E => { const c = profilClip(E); return c.add(c.translate([0, 18, 0])); };

function ecran(o, F, E) {
  const K = cadre(E), FOND = E.prof, e = { renforts: [], reserves: [bloc(K, -.05, 6, 0, FOND + .01)], supports: [socle(E)], percements: [cyl(E.image + 8.4, o.enf + 15).rotate([90, 0, 0]).translate([0, .01, 0])] };
  let fin = 0;
  const sortie = (x, z) => {                                    // l'épaisseur de matière derrière l'écran, là où elle le touche ; jamais un autre mur plus loin
    const s = F.rayCast(pt(o.m, [x, 0, z]), pt(o.m, [x, LOIN, z])).map(r => ({ y: r.distance * LOIN, n: r.normal })).filter(r => r.y > FOND).sort((a, b) => a.y - b.y)[0]; return s && s.n[0] * o.m[4] + s.n[1] * o.m[5] + s.n[2] * o.m[6] > 0 ? s.y : 0;
  };
  e.libre = !sortie(0, 0); if (o.trappe) for (const x of [-K.l / 2, 0, K.l / 2]) for (const z of [-K.bas, 0, K.haut]) { const y = sortie(x, z); if (y) fin = Math.max(fin, y + 2); }
  if (fin) {
    const boss = j => unir([-1, 1].map(s => M.Manifold.sphere(2.5, 48).translate([s * (K.l / 2 - .75 + j), FOND + 3.2, 0])));
    e.reserves.push(bloc(K, 1.5, 7.5, FOND, fin), boss(.1)); e.couvercle = [bloc(K, 1.35, 7.35, FOND + .1, fin), boss(0)];
  }
  e.renforts.push(bloc(K, 3.5, 9, 0, fin || 13)); e.corps = bloc(K, 0, 6, .5, K.av + 4.8); e.fil = [0, FOND - 8, 0]; return e;
}
// Carte B : l (largeur), long, ep. Composants dessous, picots et Dupont dessus.
const ZB = 7;
function esp32(o, B) {                                          // plateau, rails et butée ; le trou de la prise est à l'origine
  const g = .25, m = 2.4, L = B.l, lz = ZB + B.ep + .3, Y = B.long + 2.5, dehors = o.entree === 'carte', l0 = L + 2 * (g + m), P = [pave(-l0 / 2, 0, 0, l0, Y, 2.4)];
  const R = []; for (const s of [-1, 1]) { const x = (a, l) => s > 0 ? a : -a - l; R.push(pave(x(L / 2 - .5, .5 + g + m), 1.7, 2.3, .5 + g + m, B.long - .8, ZB - 2.3), pave(x(L / 2 + g, m), 0, 2.3, m, B.long + 1, lz + 1.6 - 2.3)); }
  R.push(pave(-l0 / 2, 0, 2.3, l0, 1.8, lz + 1.6 - 2.3), M.Manifold.hull([pave(-4, 0, lz, 8, 4.8, 1.6), pave(-4, 0, lz + .6, 8, 5.8, 1)]));
  let rails = unir(R); if (dehors) rails = rails.rotate([0, 0, 180]).translate([0, Y, 0]);
  P.push(rails); const bas = m => m.translate([0, 0, -ZB + 1.6]), dessous = o.pied > 0 ? pave(-l0 / 2, 0, -o.pied, l0, Y, o.pied + .1) : null;
  return { renforts: [bas(pave(-l0 / 2 - 3.5, 0, -2, l0 + 7, 8, 30)), ...(dessous ? [bas(dessous)] : [])], supports: [bas(unir(P))], corps: bas(P[0]), fil: [0, Y * .68, 11],
    reserves: [bas(pave(-l0 / 2 - 1.8, dehors ? -.01 : 2.4, 0, l0 + 3.6, dehors ? Y + 4 : Y + 1.6, 28))],
    percements: [dehors ? bas(pave(-L / 2 - 3, -o.enf - 15, 2.4, L + 6, o.enf + 15.5, 21)) : prisme(13.5, 8.5, 3.6, -o.enf - 15, 2.6)] };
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

function calculer(p) {
  const F = faireForme(p), alertes = [], pieces = [], dehors = []; let corps = F, creux = null, petit = false;
  if (p.vider.on) { creux = faireVide(F, p.vider); if (!creux) alertes.push('La pièce est trop fine pour être vidée à cette épaisseur.'); }
  if (creux) {
    let v = creux; if (p.vider.dessous) { const z = F.boundingBox().min[2], s = creux.slice(creux.boundingBox().min[2] + .8); if (!s.isEmpty()) v = v.add(s.extrude(p.vider.ep + 6).translate([0, 0, z - 3])); } corps = F.subtract(v);
  }
  const L = p.objets.map(o => ({ o, e: o.type === 'ecran' ? ecran(o, F, p.mat.ecran) : o.type === 'esp' ? esp32(o, p.mat.esp) : null })).filter(x => x.e).map(({ o, e }) => {
    const T = m => m.transform(o.m); for (const k of ['renforts', 'reserves', 'supports', 'percements']) e[k] = e[k].map(T); e.corps = T(e.corps); e.sort = vol(e.corps.subtract(F)) / vol(e.corps); if (e.couvercle) e.couvercle = e.couvercle.map(T); return { o, e };
  });
  const trous = p.objets.filter(o => o.type === 'trou').map(o => ({ o, m: trou(o).transform(o.m) })), coupes = p.objets.filter(o => o.type === 'coupe');
  const ajouts = trous.filter(t => t.o.mode === 'ajouter').map(t => t.m), enleve = trous.filter(t => t.o.mode !== 'ajouter').map(t => t.m);
  if (creux && L.length) corps = corps.add(unir(L.flatMap(x => x.e.renforts)).intersect(F));
  if (ajouts.length) corps = unir([corps, ...ajouts]);
  // les fils : un passage entre chaque ESP32 et chaque écran
  const fils = []; for (const a of L) if (a.o.type === 'esp' && a.o.fils) for (const b of L) if (b.o.type === 'ecran') fils.push(M.Manifold.hull([[a, 7], [b, 7]].map(([x, r]) => M.Manifold.sphere(r, 24).translate(pt(x.o.m, x.e.fil)))));
  const reserves = [...L.flatMap(x => x.e.reserves), ...fils]; if (reserves.length) corps = M.Manifold.difference([corps, ...reserves]);
  const supports = L.flatMap(x => x.e.supports.map(m => x.o.raser || x.e.sort < .12 ? m.intersect(F) : m)); if (supports.length) corps = unir([corps, ...supports]);
  const perce = [...L.flatMap(x => x.e.percements), ...enleve]; if (perce.length) corps = M.Manifold.difference([corps, ...perce]);

  const couleurs = accents.map(a => { let m = a.m; if (m.intersect(F).volume() > 2) { const b = m.boundingBox(), c = [0, 1, 2].map(i => (b.min[i] + b.max[i]) / 2), k = [0, 1, 2].map(i => 1 + .3 / (b.max[i] - b.min[i])); corps = corps.subtract(m.translate(c.map(x => -x)).scale(k).translate(c)); } if (perce.length) m = M.Manifold.difference([m, ...perce]); return { ...a, m }; });
  for (const { o, e } of L) {
    const k = e.sort; if (k >= .12) { const d = e.corps.subtract(F); dehors.push(maillage(d)); if (!o.raser) petit = true; if (!o.raser) alertes.push(`${o.nom} : ${k > .97 ? 'il est hors de la pièce' : 'il dépasse de la pièce'} (en rouge).`); }
    if (o.type === 'ecran' && !e.couvercle && !e.libre && !coupes.length && !(creux && p.vider.dessous) && k < .5) alertes.push(`${o.nom} : aucun accès pour le monter. Ajoute une trappe arrière ou une coupe.`);
    if (o.type === 'esp' && o.entree !== 'carte' && !coupes.length && !(creux && p.vider.dessous) && k < .5) alertes.push(`${o.nom} : la carte ne peut pas entrer. Choisis l'ouverture pour la carte, ou ajoute une coupe.`);
  }
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) if (vol(L[i].e.corps.intersect(L[j].e.reserves[0])) + vol(L[j].e.corps.intersect(L[i].e.reserves[0])) > 5) { petit = true; alertes.push(`${L[i].o.nom} et ${L[j].o.nom} se touchent : écarte-les.`); }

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
  const poser = (nom, genre, m, plat = m) => { const v = maillage(m); pieces.push({ nom, genre, volume: vol(m), vue: v, stl: maillage(plat.translate([0, 0, -plat.boundingBox().min[2]])), centre: [0, 1, 2].map(i => { const b = m.boundingBox(); return (b.min[i] + b.max[i]) / 2; }) }); };
  const seule = coupes.length === 1 && Math.abs(coupes[0].m[10]) < .7 ? inverse(coupes[0].m) : null, couche = m => { if (!seule) return m; const q = m.transform(seule), b = q.boundingBox(); return b.max[2] > -b.min[2] ? q : q.rotate([180, 0, 0]); };
  const face = morceaux.length === 2 && seule ? m => { const b = m.boundingBox(); return b.min[1] + b.max[1]; } : null; if (face) morceaux.sort((a, b) => face(a) - face(b));
  morceaux.forEach((m, i) => poser(face ? ['Devant', 'Derrière'][i] : morceaux.length > 1 ? 'Pièce ' + (i + 1) : 'Pièce', 'corps', m, couche(m)));
  for (const a of couleurs) if (!a.m.isEmpty()) { poser(a.nom, 'accent', a.m); pieces[pieces.length - 1].coul = a.coul; }
  const LE = L.filter(x => x.o.type === 'ecran');
  for (const { o, e } of LE) if (e.couvercle) { let c = F.intersect(e.couvercle[0]).add(e.couvercle[1].intersect(F)); if (enleve.length) c = M.Manifold.difference([c, ...enleve]); const g = c.decompose().filter(m => vol(m) > 40); if (g.length) { c = unir(g); poser('Trappe' + (LE.length > 1 ? ' ' + o.nom : ''), 'trappe', c, c.transform(inverse(o.m)).rotate([90, 0, 0])); } }
  for (const { o } of LE) poser('Clips' + (LE.length > 1 ? ' ' + o.nom : ''), 'clips', clips(p.mat.ecran).transform(o.m), clipsPlats(p.mat.ecran));
  chevilles.forEach((c, i) => poser('Tétons' + (chevilles.length > 1 ? ' ' + (i + 1) : ''), 'tetons', c.vue, unir(Array.from({ length: c.n }, (_, k) => c.t.translate([k * 8, 0, 0])))));
  return { pieces, alertes, dehors, petit };
}

// ---------- trouver la place et la taille. « s » : combien le modèle est agrandi par rapport à F ; on rapetisse les modules d'autant pour chercher dans F.
const reduire = (m, s) => m.map((v, i) => i < 12 && i % 4 < 3 ? v / s : v), avancer = (m, y) => { const r = m.slice(); for (let i = 0; i < 3; i++) r[12 + i] += m[4 + i] * y; return r; };
const contour = (x, z0, z1, r) => { const l = []; for (const [cx, cz, a0] of [[x - r, z1 - r, 0], [r - x, z1 - r, 90], [r - x, z0 + r, 180], [x - r, z0 + r, 270]]) for (const a of [0, 45, 90]) { const t = (a0 + a) * Math.PI / 180; l.push([cx + r * Math.cos(t), cz + r * Math.sin(t)]); } l.push([0, z0], [0, z1], [x, (z0 + z1) / 2], [-x, (z0 + z1) / 2]); return l; };
function gabarit(type, mat) {                                   // la place prise par un module : son contour, à plusieurs profondeurs
  if (type === 'ecran') { const K = cadre(mat.ecran); return { bord: contour(K.l / 2, -K.bas, K.haut, 6), ys: [.6, 5, mat.ecran.prof * .6, mat.ecran.prof], x: K.l / 2 - 1, z0: -K.bas + 1, z1: K.haut - 1, fond: mat.ecran.prof }; }
  const l = mat.esp.l / 2 + 4.6, z0 = 1.6 - ZB; return { bord: contour(l, z0, z0 + 28, 1), ys: [4, (mat.esp.long + 4) / 2, mat.esp.long + 4], x: mat.esp.l / 2 + 2, z0, z1: 6, fond: mat.esp.long + 4 };
}
const DIR = [.0731, .9861, .1493];
const dedans = (F, q) => F.rayCast(q, q.map((x, i) => x + DIR[i] * 5000)).length % 2 === 1;
function creuxDe(F, m, g, n = 2) {                              // de combien rentrer le module pour que son cadre affleure sans dépasser
  let y = -1 / 0; for (let i = -n; i <= n; i++) for (let j = 0; j <= 2 * n; j++) { const x = i * g.x / n, z = g.z0 + (g.z1 - g.z0) * j / (2 * n), r = F.rayCast(pt(m, [x, -20, z]), pt(m, [x, 25, z])).map(r => r.distance * 45 - 20); if (r.length) y = Math.max(y, Math.min(...r)); }
  return Number.isFinite(y) ? Math.max(0, Math.min(20, Math.ceil(y * 2) / 2 + .5)) : 0;
}
function rentre(F, m, g, enfs) { for (const e of enfs) { const n = avancer(m, e); if (g.ys.every(y => g.bord.every(([x, z]) => dedans(F, pt(n, [x, y, z]))))) return e; } return null; }
const essais = (F, m, g, max) => { const e = creuxDe(F, m, g); return [0, 1.5, 3, 5].map(x => e + x).filter(x => x <= max); };
const enfoncer = p => { const F = faireForme(p); return { enf: creuxDe(F, p.m, gabarit(p.type, p.mat), 3) }; };
const DEVANT = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], DERRIERE = [-1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0];

function equiper(p) {                                           // écran devant, ESP32 derrière, une coupe entre les deux ; agrandit le modèle tant que ça ne rentre pas ; un personnage (p.z) part du plus petit possible
  const F = faireForme(p), b = F.boundingBox(), D = b.max.map((x, i) => x - b.min[i]), gE = gabarit('ecran', p.mat), gB = gabarit('esp', p.mat), zs = p.z ? [p.z] : Array.from({ length: 15 }, (_, i) => D[2] * (.2 + i * .05)).sort((x, y) => Math.abs(x - D[2] * .62) - Math.abs(y - D[2] * .62));
  const zb = p.z ? [-.12, -.08, -.16, -.04, 0, .04, .08, -.2].map(d => p.z + d * p.taille) : Array.from({ length: 12 }, (_, i) => D[2] * (.08 + i * .06));
  const devant = zs.map(z => [z, F.rayCast([0, -5000, z], [0, 5000, z])[0]]).filter(x => x[1]).map(([z, r]) => [z, Math.min(...F.rayCast([0, -5000, z], [0, 5000, z]).map(q => q.position[1]))]);
  const dos = zb.map(z => [z, F.rayCast([0, -5000, z], [0, 5000, z]).map(q => q.position[1])]).filter(x => x[1].length).map(([z, l]) => [z, Math.max(...l)]);
  let s = Math.max(p.z ? .3 : 1, (gE.x * 2 + 4) / D[0], (gE.z1 - gE.z0 + 4) / D[2], (gE.fond + gB.fond) / D[1]); 
  for (; s * p.taille <= Math.max(256, p.taille); s *= p.z ? 1.015 : 1.04) for (const [z, y] of devant) {
    const mE = reduire([...DEVANT, 0, y, z, 1], s), e = rentre(F, mE, gE, essais(F, mE, gE, 14)); if (e === null) continue;
    const fin = y + (e + gE.fond + 1.2) / s; for (const [zd, yd] of dos) { if (yd - (gB.fond + 1) / s < fin) continue; const mB = reduire([...DERRIERE, 0, yd, zd, 1], s), f = rentre(F, mB, gB, essais(F, mB, gB, 9)); if (f === null || yd - (f + gB.fond + .5) / s < fin) continue;
      return { s, ecran: { pos: [0, y * s, z * s], enf: e }, esp: { pos: [0, yd * s, zd * s], enf: f }, coupe: fin * s - .6 }; }
  }
  return { mini: s * p.taille };                                // trop grand pour une imprimante courante
}
function justeTaille(p) {                                       // la plus petite taille où tous les modules posés rentrent
  const F = faireForme(p), L = p.objets.filter(o => o.type === 'ecran' || o.type === 'esp').map(o => ({ o, g: gabarit(o.type, p.mat) })); if (!L.length) return {};
  const D = F.boundingBox(), mini = Math.max(...L.map(({ g }) => g.fond)) / Math.max(...D.max.map((x, i) => x - D.min[i]));
  for (let s = Math.max(.15, mini * .8); s < 12 && s * p.taille < 1500; s *= 1.03) {
    const r = []; for (const { o, g } of L) { const m = reduire(o.m, s), e = rentre(F, m, g, essais(F, m, g, 14)); if (e === null) break; r.push({ id: o.id, enf: e, m: avancer(m, e), g }); } if (r.length < L.length) continue;
    const choc = r.some((a, i) => r.some((b, j) => i !== j && [0, .5, 1].some(k => a.g.bord.some(([x, z]) => { const q = pt(a.m, [x, a.g.fond * k, z]), d = [0, 1, 2].map(i => q[i] - b.m[12 + i]), l = [0, 4, 8].map(c => (d[0] * b.m[c] + d[1] * b.m[c + 1] + d[2] * b.m[c + 2]) * s * s); return Math.abs(l[0]) < b.g.x && l[1] > 0 && l[1] < b.g.fond && l[2] > b.g.z0 && l[2] < b.g.z1; })))); if (choc) continue;
    return { s, enfs: r.map(({ id, enf }) => ({ id, enf })) };
  }
  return {};
}

const oublier = () => { jeter(brut); for (const a of extras) jeter(a.m); extras = []; cleF = cleV = ''; };
let file = Promise.resolve();
onmessage = ({ data: d }) => { file = file.then(async () => {
  try {
    await pret; let r;
    menage(() => {
      if (d.quoi === 'lire') { const l = lire(d.buf, d.nom), o = ouvrir(l.t, n => postMessage({ info: n })); oublier(); brut = garder(o.m); unite = 100; r = { taille: l.taille, repare: o.repare, avant: o.avant, apres: o.apres }; }
      if (d.quoi === 'personnage') { const q = personnage(d.nom), b = q.corps.boundingBox(); q.corps.numTri(); oublier(); brut = garder(q.corps); unite = Math.max(...b.max.map((x, i) => x - b.min[i])); extras = q.accents.map(a => { a.m.numTri(); return { ...a, m: garder(a.m) }; }); r = { taille: unite, z: q.z }; }
      if (d.quoi === 'equiper') r = equiper(d.p);
      if (d.quoi === 'juste') r = justeTaille(d.p);
      if (d.quoi === 'essai') r = maillage(socle(d.mat.ecran).rotate([-90, 0, 0]).translate([0, 0, 0]));
      if (d.quoi === 'forme') { const F = faireForme(d.p), b = F.boundingBox(); r = { modele: maillage(F), dim: b.max.map((x, i) => x - b.min[i]) }; }
      if (d.quoi === 'enfoncer') r = enfoncer(d.p);
      if (d.quoi === 'calculer') r = calculer(d.p);
    });
    postMessage({ id: d.id, r });
  } catch (x) { console.error(x); postMessage({ id: d.id, erreur: typeof x === 'object' && x?.message || 'Le calcul a échoué : le modèle est peut-être trop lourd pour cet appareil.' }); }
}); };

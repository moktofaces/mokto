// Calculs de l'éditeur de coques, dans un fil à part. Tout part du fichier d'origine et de la liste des objets posés : rien n'abîme le modèle.
// Pièce : z en haut, en mm. Objet : son repère a -y vers l'extérieur de la pièce, z vers le haut ; « m » est sa matrice, colonne par colonne.
import { M, noyau, pret, garder, jeter, menage, cyl, pave, prisme, maillage, LARG, HAUT, lire, ouvrir, evider } from './solide.js';
const LOIN = 600, FOND = 28, AXE = { x: [90, 0, 0], y: [0, 90, 0], z: [0, 0, 90] };
let brut = null, forme = null, cleF = '', vide = null, cleV = '';
const unir = l => M.Manifold.union(l), vol = m => m.volume();
const pt = (m, [x, y, z]) => [0, 1, 2].map(i => m[i] * x + m[4 + i] * y + m[8 + i] * z + m[12 + i]);
const inverse = m => [m[0], m[4], m[8], 0, m[1], m[5], m[9], 0, m[2], m[6], m[10], 0, ...[0, 1, 2].map(i => -(m[i * 4] * m[12] + m[i * 4 + 1] * m[13] + m[i * 4 + 2] * m[14])), 1];

function faireForme({ rot, taille }) {                          // le modèle tourné, à sa taille, posé à z = 0
  const c = rot + '|' + taille; if (c === cleF) return forme;
  let m = brut; for (const a of rot) m = m.rotate(AXE[a]); const b = m.boundingBox(), k = taille / 100;
  m = m.translate([-(b.min[0] + b.max[0]) / 2, -(b.min[1] + b.max[1]) / 2, -b.min[2]]).scale(k); m.numTri();
  jeter(forme); forme = garder(m); cleF = c; return forme;
}
function faireVide(F, v) {
  const c = cleF + '|' + v.ep; if (c === cleV) return vide; jeter(vide); vide = null; const r = evider(F, v.ep); if (r) { r.numTri(); vide = garder(r); } cleV = c; return vide;
}

// ---------- ce que chaque module enlève et ajoute, dans son propre repère
function ecran(o, F) {
  const e = { renforts: [], reserves: [prisme(LARG - .1, HAUT - .1, .5, 0, FOND + .01)], supports: [noyau.socle], percements: [cyl(40.8, o.enf + 15).rotate([90, 0, 0]).translate([0, .01, 0])] };
  let fin = 0;
  const sortie = (x, z) => {                                    // l'épaisseur de matière derrière l'écran, là où elle le touche ; jamais un autre mur plus loin
    const s = F.rayCast(pt(o.m, [x, 0, z]), pt(o.m, [x, LOIN, z])).map(r => ({ y: r.distance * LOIN, n: r.normal })).filter(r => r.y > FOND).sort((a, b) => a.y - b.y)[0]; return s && s.n[0] * o.m[4] + s.n[1] * o.m[5] + s.n[2] * o.m[6] > 0 ? s.y : 0;
  };
  e.libre = !sortie(0, 0); if (o.trappe) for (const x of [-24, 0, 24]) for (const z of [-25, 0, 25]) { const y = sortie(x, z); if (y) fin = Math.max(fin, y + 2); }
  if (fin) {
    const boss = j => unir([-1, 1].map(s => M.Manifold.sphere(2.5, 48).translate([s * (LARG / 2 - .75 + j), FOND + 3.2, 0])));
    e.reserves.push(prisme(LARG + 3, HAUT + 3, 4, FOND, fin), boss(.1)); e.couvercle = [prisme(LARG + 2.7, HAUT + 2.7, 3.85, FOND + .1, fin), boss(0)];
  }
  e.renforts.push(prisme(LARG + 7, HAUT + 7, 3, 0, fin || 13)); e.corps = prisme(LARG, HAUT, .5, .5, 9.5); e.fil = [0, 20, 0]; return e;
}
function esp32(o) {                                             // plateau, rails et butée ; le trou de la prise est à l'origine
  const g = .25, m = 2.4, L = 18, zb = 6.3, lz = zb + 1.3, Y = 25, dehors = o.entree === 'carte', P = [pave(-L / 2 - g - m, 0, 0, L + 2 * (g + m), Y, 2.4)];
  const R = []; for (const s of [-1, 1]) { const x = (a, l) => s > 0 ? a : -a - l; R.push(pave(x(L / 2 - .5, .5 + g + m), 1.7, 2.3, .5 + g + m, 21.7, zb - 2.3), pave(x(L / 2 + g, m), 0, 2.3, m, 23.5, lz + 1.6 - 2.3)); }
  R.push(pave(-L / 2 - g - m, 0, 2.3, L + 2 * (g + m), 1.8, lz + 1.6 - 2.3), M.Manifold.hull([pave(-4, 0, lz, 8, 4.8, 1.6), pave(-4, 0, lz + .6, 8, 5.8, 1)]));
  let rails = unir(R); if (dehors) rails = rails.rotate([0, 0, 180]).translate([0, Y, 0]);
  P.push(rails); const bas = m => m.translate([0, 0, -zb + 1.6]), dessous = o.pied > 0 ? pave(-L / 2 - g - m, 0, -o.pied, L + 2 * (g + m), Y, o.pied + .1) : null;
  return { renforts: [bas(pave(-15, 0, -2, 30, 8, 30)), ...(dessous ? [bas(dessous)] : [])], supports: [bas(unir(P))], corps: bas(P[0]), fil: [0, 17, 11],
    reserves: [bas(pave(-13.5, dehors ? -.01 : 2.4, 0, 27, dehors ? 29 : 26.6, 28))],
    percements: [dehors ? bas(pave(-12, -o.enf - 15, 2.4, 24, o.enf + 15.5, 21)) : prisme(13, 8, 3.4, -o.enf - 15, 2.6)] };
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
  const F = faireForme(p), alertes = [], pieces = [], dehors = []; let corps = F, creux = null;
  if (p.vider.on) { creux = faireVide(F, p.vider); if (!creux) alertes.push('La pièce est trop fine pour être vidée à cette épaisseur.'); }
  if (creux) {
    let v = creux; if (p.vider.dessous) { const z = F.boundingBox().min[2], s = creux.slice(creux.boundingBox().min[2] + .8); if (!s.isEmpty()) v = v.add(s.extrude(p.vider.ep + 6).translate([0, 0, z - 3])); } corps = F.subtract(v);
  }
  const L = p.objets.map(o => ({ o, e: o.type === 'ecran' ? ecran(o, F) : o.type === 'esp' ? esp32(o) : null })).filter(x => x.e).map(({ o, e }) => {
    const T = m => m.transform(o.m); for (const k of ['renforts', 'reserves', 'supports', 'percements']) e[k] = e[k].map(T); e.corps = T(e.corps); if (e.couvercle) e.couvercle = e.couvercle.map(T); return { o, e };
  });
  const trous = p.objets.filter(o => o.type === 'trou').map(o => ({ o, m: trou(o).transform(o.m) })), coupes = p.objets.filter(o => o.type === 'coupe');
  const ajouts = trous.filter(t => t.o.mode === 'ajouter').map(t => t.m), enleve = trous.filter(t => t.o.mode !== 'ajouter').map(t => t.m);
  if (creux && L.length) corps = corps.add(unir(L.flatMap(x => x.e.renforts)).intersect(F));
  if (ajouts.length) corps = unir([corps, ...ajouts]);
  // les fils : un passage entre chaque ESP32 et chaque écran
  const fils = []; for (const a of L) if (a.o.type === 'esp' && a.o.fils) for (const b of L) if (b.o.type === 'ecran') fils.push(M.Manifold.hull([[a, 7], [b, 7]].map(([x, r]) => M.Manifold.sphere(r, 24).translate(pt(x.o.m, x.e.fil)))));
  const reserves = [...L.flatMap(x => x.e.reserves), ...fils]; if (reserves.length) corps = M.Manifold.difference([corps, ...reserves]);
  const supports = L.flatMap(x => x.e.supports.map(m => x.o.raser ? m.intersect(F) : m)); if (supports.length) corps = unir([corps, ...supports]);
  const perce = [...L.flatMap(x => x.e.percements), ...enleve]; if (perce.length) corps = M.Manifold.difference([corps, ...perce]);

  for (const { o, e } of L) {
    const d = e.corps.subtract(F), k = vol(d) / vol(e.corps); if (k > .02) { dehors.push(maillage(d)); if (!o.raser) alertes.push(`${o.nom} : ${k > .97 ? 'il est hors de la pièce' : 'il dépasse de la pièce'} (en rouge).`); }
    if (o.type === 'ecran' && !e.couvercle && !e.libre && !coupes.length && !(creux && p.vider.dessous) && k < .5) alertes.push(`${o.nom} : aucun accès pour le monter. Ajoute une trappe arrière ou une coupe.`);
    if (o.type === 'esp' && o.entree !== 'carte' && !coupes.length && !(creux && p.vider.dessous) && k < .5) alertes.push(`${o.nom} : la carte ne peut pas entrer. Choisis l'ouverture pour la carte, ou ajoute une coupe.`);
  }
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) if (vol(L[i].e.corps.intersect(L[j].e.reserves[0])) + vol(L[j].e.corps.intersect(L[i].e.reserves[0])) > 5) alertes.push(`${L[i].o.nom} et ${L[j].o.nom} se touchent : écarte-les.`);

  const chevilles = [];
  for (const o of coupes) if (o.tetons) {
    const plein = [...reserves, ...perce].length ? unir([...reserves, ...perce]) : null, l = tetons(o, F, plein); if (!l.length) { alertes.push(`${o.nom} : pas de place pour des tétons ici, il faudra coller.`); continue; } if (l.length < 2) alertes.push(`${o.nom} : un seul téton trouve sa place ici, la pièce pourra tourner.`);
    const mets = (d, h) => unir(l.map(q => cyl(d, h, d, 40).translate([q[0], q[1], -h / 2]))).transform(o.m);
    let man = mets(TET.manchon, 15.5).intersect(F); if (plein) man = man.subtract(plein); corps = corps.add(man).subtract(mets(TET.d + 2 * TET.jeu, TET.long + 1));
    const t = unir([cyl(TET.d - 1.2, .6, TET.d, 40), cyl(TET.d, TET.long - 1.2, TET.d, 40).translate([0, 0, .6]), cyl(TET.d, .6, TET.d - 1.2, 40).translate([0, 0, TET.long - .6])]);
    chevilles.push({ vue: unir(l.map(q => t.translate([q[0], q[1], -TET.long / 2]))).transform(o.m), n: l.length, t });
  }
  let parts = [corps]; for (const o of coupes) { const n = [o.m[8], o.m[9], o.m[10]], d = n[0] * o.m[12] + n[1] * o.m[13] + n[2] * o.m[14]; parts = parts.flatMap(m => m.splitByPlane(n, d)).filter(m => !m.isEmpty()); }
  let morceaux = parts.flatMap(m => m.decompose()).filter(m => vol(m) > 40); if (morceaux.length > 12) morceaux = parts; morceaux.sort((a, b) => vol(b) - vol(a));
  if (!morceaux.length) throw Error('Il ne reste plus de matière. Annule le dernier geste.');
  if (morceaux.length > 1 && !coupes.length) alertes.push(`La pièce est en ${morceaux.length} morceaux séparés.`);
  const poser = (nom, genre, m, plat = m) => { const v = maillage(m); pieces.push({ nom, genre, volume: vol(m), vue: v, stl: maillage(plat.translate([0, 0, -plat.boundingBox().min[2]])), centre: [0, 1, 2].map(i => { const b = m.boundingBox(); return (b.min[i] + b.max[i]) / 2; }) }); };
  morceaux.forEach((m, i) => poser(morceaux.length > 1 ? 'Pièce ' + (i + 1) : 'Pièce', 'corps', m));
  const LE = L.filter(x => x.o.type === 'ecran');
  for (const { o, e } of LE) if (e.couvercle) { let c = F.intersect(e.couvercle[0]).add(e.couvercle[1].intersect(F)); if (enleve.length) c = M.Manifold.difference([c, ...enleve]); const g = c.decompose().filter(m => vol(m) > 40); if (g.length) { c = unir(g); poser('Trappe' + (LE.length > 1 ? ' ' + o.nom : ''), 'trappe', c, c.transform(inverse(o.m)).rotate([90, 0, 0])); } }
  for (const { o } of LE) poser('Clips' + (LE.length > 1 ? ' ' + o.nom : ''), 'clips', noyau.clips.transform(o.m), noyau.plat);
  chevilles.forEach((c, i) => poser('Tétons' + (chevilles.length > 1 ? ' ' + (i + 1) : ''), 'tetons', c.vue, unir(Array.from({ length: c.n }, (_, k) => c.t.translate([k * 8, 0, 0])))));
  return { pieces, alertes, dehors };
}
function enfoncer(p) {                                          // de combien rentrer le module pour que son cadre affleure sans dépasser
  const F = faireForme(p), [lx, z0, z1] = p.type === 'ecran' ? [24, -24, 24] : [11, -4, 5]; let y = -1 / 0;
  for (let i = -3; i <= 3; i++) for (let j = 0; j <= 6; j++) { const x = i * lx / 3, z = z0 + (z1 - z0) * j / 6, r = F.rayCast(pt(p.m, [x, -20, z]), pt(p.m, [x, 25, z])).map(r => r.distance * 45 - 20); if (r.length) y = Math.max(y, Math.min(...r)); }
  return { enf: Number.isFinite(y) ? Math.max(0, Math.min(20, Math.ceil(y * 2) / 2 + .5)) : 0 };
}

let file = Promise.resolve();
onmessage = ({ data: d }) => { file = file.then(async () => {
  try {
    await pret; let r;
    menage(() => {
      if (d.quoi === 'lire') { const l = lire(d.buf, d.nom), o = ouvrir(l.t, n => postMessage({ info: n })); jeter(brut); brut = garder(o.m); cleF = cleV = ''; r = { taille: l.taille, repare: o.repare, avant: o.avant, apres: o.apres }; }
      if (d.quoi === 'forme') { const F = faireForme(d.p), b = F.boundingBox(); r = { modele: maillage(F), dim: b.max.map((x, i) => x - b.min[i]) }; }
      if (d.quoi === 'enfoncer') r = enfoncer(d.p);
      if (d.quoi === 'calculer') r = calculer(d.p);
    });
    postMessage({ id: d.id, r });
  } catch (x) { console.error(x); postMessage({ id: d.id, erreur: typeof x === 'object' && x?.message || 'Le calcul a échoué : le modèle est peut-être trop lourd pour cet appareil.' }); }
}); };

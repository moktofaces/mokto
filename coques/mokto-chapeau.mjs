// Le vieux chapeau de sorcier : une forme originale, calculée ici, puis creusée avec les pièces de montage de l'atelier.
//   node coques/mokto-chapeau.mjs            écrit les STL dans coques/chapeau/ (ou une seule version : visage, yeux)
// Deux versions : « visage » (un écran) et « yeux » (deux écrans, bouche sculptée).
// Repère de l'atelier : x = largeur, -y = devant, z = hauteur, en mm. Imprimé debout, bord sur le plateau.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import Module from '../public/coques/manifold.js';
const ici = f => fileURLToPath(new URL(f, import.meta.url));
export const M = await Module({ wasmBinary: readFileSync(ici('../public/coques/manifold.wasm')) }); M.setup();
const j = JSON.parse(readFileSync(ici('../public/coques/noyau.json'), 'utf8')), noyau = {};
for (const n in j) noyau[n] = new M.Manifold(new M.Mesh({ numProp: 3, vertProperties: new Float32Array(j[n].v), triVerts: new Uint32Array(j[n].f) }));
const FOND = 28, LARG = 48.2, HAUT = 50, LOIN = 300;            // les mêmes cotes que public/coques/travail.js

const VERSIONS = {
  visage: { ecrans: [0], fy: -34, ez: 82, bord: [84, 80],
    rx: [[0, 58], [25, 53], [55, 48], [85, 43], [112, 36], [135, 25], [160, 16], [185, 10], [205, 6], [216, 4]],
    ry: [[0, 52], [25, 49], [55, 46], [85, 42], [112, 35], [135, 25], [160, 16], [185, 10], [205, 6], [216, 4]] },
  yeux: { ecrans: [-27, 27], fy: -34, ez: 82, bord: [100, 82],
    rx: [[0, 74], [25, 70], [55, 66], [85, 63], [112, 58], [135, 39], [160, 20], [185, 12], [205, 7], [216, 4]],
    ry: [[0, 53], [25, 50], [55, 47], [85, 44], [112, 40], [135, 29], [160, 18], [185, 11], [205, 6.5], [216, 4]] },
};
const CX = [[0, 0], [112, 0], [135, 4], [160, 18], [185, 33], [205, 38], [216, 37]], CY = [[0, 0], [55, 0], [85, 2], [112, 5], [135, 9], [160, 13], [185, 11], [216, 4]];

// ---- petits outils de forme (distances signées : négatif = dedans)
function courbe(p) {                                             // passe par les points, sans à-coups
  const n = p.length, m = p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); });
  return z => { if (z <= p[0][0]) return p[0][1]; if (z >= p[n - 1][0]) return p[n - 1][1]; let i = 0; while (z > p[i + 1][0]) i++;
    const h = p[i + 1][0] - p[i][0], t = (z - p[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * p[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * p[i + 1][1] + (t3 - t2) * h * m[i + 1]; };
}
const unir = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; };
const oter = (a, b, k) => -unir(-a, b, k);
const lisse = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const segment = (x, y, [ax, ay, bx, by]) => { const u = bx - ax, v = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * u + (y - ay) * v) / (u * u + v * v))); return Math.hypot(x - ax - t * u, y - ay - t * v); };
const boite = (x, y, z, a, b, c, r) => { const p = Math.abs(x) - a + r, q = Math.abs(y) - b + r, s = Math.abs(z) - c + r; return Math.hypot(Math.max(p, 0), Math.max(q, 0), Math.max(s, 0)) + Math.min(Math.max(p, q, s), 0) - r; };

// Plis du tissu : hauteur, pente autour du chapeau, phase, creux, largeur
const PLIS = [[119, 5, .4, 2.6, 4.5], [131, 6, 2.6, 2.8, 4], [146, 5, 5, 2.4, 3.6], [157, 4, 1.2, 1.8, 3], [172, 4, 3.6, 1.7, 3], [190, 3, .6, 1.1, 2.4]];

function forme(v) {
  const rx = courbe(v.rx), ry = courbe(v.ry), cx = courbe(CX), cy = courbe(CY), deux = v.ecrans.length > 1, H = 216;
  const sourcils = v.ecrans.flatMap(e => deux ? [[e - Math.sign(e) * 19, v.ez + 23, e + Math.sign(e) * 3, v.ez + 32], [e + Math.sign(e) * 3, v.ez + 32, e + Math.sign(e) * 24, v.ez + 24]]
    : [[-3, v.ez + 25, -15, v.ez + 32], [-15, v.ez + 32, -31, v.ez + 21], [3, v.ez + 25, 15, v.ez + 32], [15, v.ez + 32, 31, v.ez + 21]]);
  const L = deux ? 40 : 0;                                       // demi-largeur de la bouche
  const piece = { a: .62, z: 40, l: 11, h: 11 };                 // pièce recousue, sur le côté
  return ([x, y, z]) => {
    const zz = Math.max(0, Math.min(H, z)), X = x - cx(zz), Y = y - cy(zz), a = rx(zz), b = ry(zz), n = 2 + .5 * (1 - lisse(105, 140, z));
    const an = Math.atan2(Y, X), q = (Math.abs(X / a) ** n + Math.abs(Y / b) ** n) ** (1 / n);
    let d = (q - 1) * Math.min(a, b);
    for (const [z0, pente, ph, creux, w] of PLIS) { const t = (z - z0 - pente * Math.sin(an + ph)) / w, f = .55 + .45 * Math.sin(an * 2 + ph * 3); d += creux * f * (Math.exp(-t * t) - .75 * Math.exp(-((t - 1.9) ** 2) / 1.6)); }
    const libre = 1 - lisse(95, 118, z);                         // drapé vertical doux, en bas, sur les côtés et derrière
    d += libre * lisse(-30, -5, y) * 1.3 * Math.sin(an * 9 + z * .03 + Math.sin(an * 2));
    d = oter(d, H - z, 5);                                       // pointe arrondie
    const peau = d;
    const cote = 14 * lisse(-24, -4, y);                         // les traits du visage s'effacent vers les côtés
    if (y < 0) {
      for (const s of sourcils) d = unir(d, Math.hypot(segment(x, z, s), peau - 1.5) - 5 + cote, 7);
      if (!deux) for (const [r0, ouv, w] of [[34, 1.15, 2.6], [43, .7, 1.8]]) {                     // poches de tissu sous l'écran
        const t = Math.atan2(x, v.ez - z) / ouv, bout = Math.max(0, Math.abs(t) - 1) * r0 * ouv, r = Math.hypot(x, z - v.ez) - r0 - 1.5 * Math.sin(t * 3 + r0), k = w * Math.sqrt(Math.max(0, 1 - t * t));
        d = unir(d, Math.hypot(r + 4, peau, bout) - k * 1.3 + cote, 6); d = oter(d, Math.hypot(r, peau * .6, bout) - k + cote, 3);
      }
    }
    for (const e of v.ecrans) {                                  // de la matière autour de l'écran, puis une orbite évasée
      d = unir(d, boite(x - e, y - (v.fy + 16), z - v.ez, 27.6, 18, 28.6, 4.5), 6);
    }
    for (const e of v.ecrans) if (y < v.fy + 6) d = oter(d, Math.max((Math.hypot(x - e, z - v.ez) - 21.2 - (v.fy - y) * .85) * .76, y - v.fy), 1.5);
    if (deux && y < 0) {                                         // bouche de travers : un grand pli et sa lèvre
      const t = Math.max(-1, Math.min(1, x / L)), zc = 33 + 7 * t * t + 3 * t + 1.6 * Math.sin(t * 7), w = 6 * Math.sqrt(Math.max(0, 1 - t * t)) + .3, hors = Math.max(0, Math.abs(x) - L);
      d = unir(d, Math.hypot(z - zc + 8, peau, hors * 2) - 3.2 * (1 - t * t) - .5 + cote, 6);
      d = oter(d, Math.hypot(z - zc, peau * .55, hors) - w + cote, 2.5);
    }
    // bord : dessous plat pour tenir sur le plateau, contour irrégulier, rebord qui remonte
    const ab = Math.atan2(y / v.bord[1], x / v.bord[0]), f = 1 + .025 * Math.sin(3 * ab + .7) + .018 * Math.sin(5 * ab + 2), rb = Math.hypot(x / v.bord[0], y / v.bord[1]) / f;
    const ep = 5 + (6 + 3.5 * Math.sin(2 * ab + .5) + 2 * Math.sin(5 * ab)) * lisse(.72, .97, rb), pb = (rb - 1) * Math.min(...v.bord) , hb = z - ep;
    const bord = Math.min(Math.max(pb + 3, hb + 3), 0) + Math.hypot(Math.max(pb + 3, 0), Math.max(hb + 3, 0)) - 3;
    d = unir(d, bord, 14);
    d = unir(d, Math.max(boite(x, y - 60, z - 4, 12.5, 40, 14.5, 7), pb + 1), 7);                      // pli derrière : il couvre le passage de la prise USB
    // pièce recousue et ses points
    const u = (an + piece.a) * 48, w = z - piece.z;              // devant, à droite
    if (Math.abs(u) < 20 && Math.abs(w) < 20) {
      d = Math.min(d, Math.max(peau - 1.1, Math.abs(u + w * .12) - piece.l, Math.abs(w - u * .1) - piece.h));
      for (let i = -1; i <= 1; i++) for (const s of [-1, 1]) {
        d = Math.min(d, Math.hypot(segment(u, w, [i * 6.5, s * (piece.h - 2.5), i * 6.5 + .8, s * (piece.h + 2.8)]), peau - .9) - 1);
        d = Math.min(d, Math.hypot(segment(u, w, [s * (piece.l - 2.5), i * 6.5, s * (piece.l + 2.8), i * 6.5 + .8]), peau - .9) - 1);
      }
    }
    return -Math.max(d, -z);
  };
}

const cyl = (d, h, d2 = d) => M.Manifold.cylinder(h, d / 2, d2 / 2, 96), pave = (x, y, z, l, p, h) => M.Manifold.cube([l, p, h]).translate([x, y, z]);
const prisme = (l, h, r, y0, y1) => M.CrossSection.square([l - 2 * r, h - 2 * r], true).offset(r, 'Round', 2, 48).extrude(y1 - y0).rotate([90, 0, 0]).translate([0, y1, 0]);
const propre = m => M.Manifold.union(m.decompose().filter(q => q.volume() > 60));

export function chapeau(nom, maille = 1.2) {
  const v = VERSIONS[nom], [bx, by] = v.bord, F = propre(M.Manifold.levelSet(forme(v), { min: [-bx - 8, -by - 8, -2], max: [bx + 8, by + 8, 220] }, maille).trimByPlane([0, 0, 1], .02).translate([0, 0, -.02])).simplify(.04);
  const vides = [noyau.creux, pave(-7, 0, -1, 14, LOIN, 15)], ajouts = [], P = { plein: F }, logements = [], deux = v.ecrans.length > 1, yn = v.fy + 14;
  v.ecrans.forEach((ex, i) => {
    const e = [ex, v.fy, v.ez], px = ex * .6, disque = (x, y, z) => cyl(22, 1).translate([x, y, z]);
    const bosses = k => M.Manifold.union([-1, 1].map(s => M.Manifold.sphere(2.5, 48).translate([ex + s * (LARG / 2 - .75 + k), v.fy + FOND + 3.2, v.ez])));
    vides.push(prisme(LARG - .1, HAUT - .1, .5, 0, FOND + .01).translate(e), cyl(40.8, LOIN).rotate([90, 0, 0]).translate([0, .01, 0]).translate(e), prisme(LARG + 3, HAUT + 3, 4, FOND, LOIN).translate(e), bosses(.1),
      M.Manifold.hull([disque(0, 0, 40), disque(px, yn, v.ez - 24)]), pave(ex - 12, v.fy + 6, v.ez - 33, 24, FOND - 6, 9));
    ajouts.push(noyau.socle.translate(e)); logements.push(prisme(LARG + 3, HAUT + 3, 1.5, .5, FOND).translate(e));
    const c = propre(F.intersect(prisme(LARG + 2.7, HAUT + 2.7, 3.85, FOND + .1, LOIN).translate(e)).add(bosses(0).intersect(F)));
    P['couvercle' + (deux ? ['-droit', '-gauche'][+(ex < 0)] : '')] = c;                                  // gauche et droite en regardant le chapeau de face
  });
  if (deux) vides.push(pave(-6, v.fy + 12, v.ez - 20, 12, 12, 14));                                       // fils d'un écran à l'autre
  P.corps = propre(M.Manifold.difference([F, ...vides]).add(M.Manifold.union(ajouts)));
  P.fond = noyau.fond; P.clips = M.Manifold.union(v.ecrans.map(ex => noyau.clips.translate([ex, v.fy, v.ez])));
  return { v, F, P, logements };
}
export function stl(m) {
  const g = m.getMesh(), n = g.numProp, p = g.vertProperties, t = g.triVerts, k = t.length / 3, o = Buffer.alloc(84 + 50 * k); o.write('Mokto, chapeau, CC BY-NC-SA 4.0'); o.writeUInt32LE(k, 80);
  for (let i = 0; i < k; i++) for (let a = 0; a < 3; a++) for (let c = 0; c < 3; c++) o.writeFloatLE(p[t[i * 3 + a] * n + c], 96 + i * 50 + a * 12 + c * 4);
  return o;
}
export function aPlat(nom, m) { const r = nom === 'clips' ? noyau.plat : nom.startsWith('couvercle') ? m.rotate([90, 0, 0]) : m; return r.translate([0, 0, -r.boundingBox().min[2]]); }

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  mkdirSync(ici('chapeau'), { recursive: true });
  for (const nom of process.argv[2] ? [process.argv[2]] : Object.keys(VERSIONS)) {
    const { P, F, logements } = chapeau(nom), L = Object.keys(P).filter(n => n !== 'plein'), soucis = [];
    for (const l of logements) { const x = l.subtract(F).volume(); if (x > 1) soucis.push(`un logement d'écran dépasse de ${x.toFixed(1)} mm³`); }
    for (const n of L) { if (P[n].status() !== 'NoError' || P[n].isEmpty()) soucis.push(n + ' : pièce invalide'); if (!['clips', 'fond'].includes(n) && P[n].decompose().length > 1) soucis.push(n + ' : en plusieurs morceaux'); }
    for (let i = 0; i < L.length; i++) for (let k = i + 1; k < L.length; k++) { const x = P[L[i]].intersect(P[L[k]]).volume(); if (x > 2) soucis.push(`${L[i]} touche ${L[k]} : ${x.toFixed(1)} mm³`); }
    for (const n in P) {
      if (n === 'fond' || n === 'clips') { writeFileSync(ici(`chapeau/chapeau-${n}.stl`), stl(aPlat(n, P[n]))); continue; }
      const m = aPlat(n, P[n]), b = m.boundingBox(); writeFileSync(ici(`chapeau/chapeau-${nom}-${n}.stl`), stl(m));
      console.log(nom, n, b.max.map((q, i) => (q - b.min[i]).toFixed(0)).join(' x '), 'mm,', m.numTri(), 'triangles,', (m.volume() / 1000).toFixed(0), 'cm³');
    }
    console.log(soucis.length ? 'À CORRIGER : ' + soucis.join(' ; ') : nom + ' : tout est bon'); if (soucis.length) process.exitCode = 1;
  }
}

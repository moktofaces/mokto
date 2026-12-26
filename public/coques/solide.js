// Base des calculs 3D, commune à l'éditeur et au montage automatique : lire un fichier, le fermer, l'alléger, libérer la mémoire.
import Module from './manifold.js';
export let M, noyau;
let suivis = null; const gardes = new WeakSet();
// Manifold ne libère rien tout seul : on note chaque objet créé pendant un calcul, et on efface tout à la fin, sauf ce qu'on garde.
const noter = r => { if (r && typeof r === 'object') { if (Array.isArray(r)) r.forEach(noter); else if (suivis && typeof r.delete === 'function' && typeof r.isDeleted === 'function' && !gardes.has(r)) suivis.add(r); } return r; };
export const garder = o => { gardes.add(o); suivis?.delete(o); return o; };
export const jeter = o => { if (o && !o.isDeleted()) { gardes.delete(o); suivis?.delete(o); o.delete(); } };
export function menage(f) { const avant = suivis; suivis = new Set(); try { return f(); } finally { const l = suivis; suivis = avant; for (const o of l) if (!o.isDeleted()) o.delete(); } }
function suivre(o) { for (const n of Object.getOwnPropertyNames(o)) { const f = o[n]; if (typeof f !== 'function' || /^(constructor|delete|isDeleted|deleteLater|isAliasOf|prototype)$/.test(n)) continue; try { o[n] = function (...a) { return noter(f.apply(this, a)); }; } catch { /* propriété figée */ } } }
export const neuf = g => noter(new M.Manifold(g));
export const pret = (async () => {
  const w = await Module({ locateFile: () => new URL('manifold.wasm', import.meta.url).href }); w.setup(); M = w;
  const a = M.Manifold.cube([1, 1, 1]), c = M.CrossSection.square([1, 1]); for (const o of [a, c]) { suivre(Object.getPrototypeOf(o)); o.delete(); } suivre(M.Manifold); suivre(M.CrossSection);
  const j = await (await fetch(new URL('noyau.json', import.meta.url))).json(); noyau = {};
  for (const n in j) noyau[n] = garder(new M.Manifold(new M.Mesh({ numProp: 3, vertProperties: new Float32Array(j[n].v), triVerts: new Uint32Array(j[n].f) })));
})();

export const LARG = 48.2, HAUT = 50;                            // la place du socle de l'écran
export const cyl = (d, h, d2 = d, n = 96) => M.Manifold.cylinder(h, d / 2, d2 / 2, n);
export const pave = (x, y, z, l, p, h) => M.Manifold.cube([l, p, h]).translate([x, y, z]);
export function prisme(l, h, r, y0, y1) {                       // pavé aux angles arrondis, couché le long de y
  return M.CrossSection.square([l - 2 * r, h - 2 * r], true).offset(r, 'Round', 2, 48).extrude(y1 - y0).rotate([90, 0, 0]).translate([0, y1, 0]);
}
export function maillage(m) { const g = m.getMesh(), n = g.numProp, k = g.vertProperties.length / n, v = new Float32Array(k * 3); for (let i = 0; i < k; i++) for (let a = 0; a < 3; a++) v[i * 3 + a] = g.vertProperties[i * n + a]; return { v, f: new Uint32Array(g.triVerts) }; }

const MAX = 6e6;
export function lire(buf, nom) {                                // rend les triangles, centrés, sur 100 unités ; taille : la vraie dimension
  const d = new DataView(buf), n = buf.byteLength > 84 ? d.getUint32(80, true) : 0; let t; const lourd = () => { throw Error('Ce modèle dépasse 6 millions de triangles. Allège-le un peu avant de le déposer.'); };
  if (/\.obj$/i.test(nom)) {
    const p = [], o = []; for (const l of new TextDecoder().decode(buf).split('\n')) { const s = l.trim().split(/\s+/); if (s[0] === 'v') p.push([+s[1], +s[2], +s[3]]); else if (s[0] === 'f') { const i = s.slice(1).map(q => { const k = parseInt(q); return k < 0 ? p.length + k : k - 1; }); for (let k = 2; k < i.length; k++) for (const q of [i[0], i[k - 1], i[k]]) o.push(...(p[q] || [NaN, 0, 0])); } }
    t = new Float32Array(o);
  } else if (n && 84 + n * 50 <= buf.byteLength && buf.byteLength < 84 + n * 50 + 4096) { if (n > MAX) lourd(); t = new Float32Array(n * 9); for (let i = 0; i < n; i++) for (let k = 0; k < 9; k++) t[i * 9 + k] = d.getFloat32(96 + i * 50 + k * 4, true); }
  else { const o = []; for (const m of new TextDecoder().decode(buf).matchAll(/vertex\s+(\S+)\s+(\S+)\s+(\S+)/g)) o.push(+m[1], +m[2], +m[3]); t = new Float32Array(o); }
  if (t.length < 36 || t.length % 9 || !t.every(Number.isFinite)) throw Error('Ce fichier ne contient pas de modèle 3D lisible. Utilise un STL ou un OBJ.');
  if (t.length / 9 > MAX) lourd();
  const a = [1 / 0, 1 / 0, 1 / 0], b = [-1 / 0, -1 / 0, -1 / 0]; for (let i = 0; i < t.length; i++) { const k = i % 3, x = t[i]; if (x < a[k]) a[k] = x; if (x > b[k]) b[k] = x; }
  const taille = Math.max(b[0] - a[0], b[1] - a[1], b[2] - a[2]); if (!(taille > 0)) throw Error('Ce modèle est vide.');
  for (let i = 0; i < t.length; i++) t[i] = (t[i] - (a[i % 3] + b[i % 3]) / 2) * 100 / taille;
  return { t, taille };
}
function souder(t) {                                            // les points confondus n'en font plus qu'un (table à adressage ouvert, pour les gros fichiers)
  const nc = t.length / 3; let cap = 1024; while (cap < nc * 1.5) cap *= 2; const tab = new Int32Array(cap).fill(-1), q = new Int32Array(t.length), v = new Float32Array(t.length), ids = new Uint32Array(nc); let nv = 0;
  for (let i = 0; i < nc; i++) {
    const x = Math.round(t[i * 3] * 5000), y = Math.round(t[i * 3 + 1] * 5000), z = Math.round(t[i * 3 + 2] * 5000); let h = Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791); h = (h ^ h >>> 15) & cap - 1;
    for (;;) { const j = tab[h]; if (j < 0) { tab[h] = nv; q[nv * 3] = x; q[nv * 3 + 1] = y; q[nv * 3 + 2] = z; v[nv * 3] = t[i * 3]; v[nv * 3 + 1] = t[i * 3 + 1]; v[nv * 3 + 2] = t[i * 3 + 2]; ids[i] = nv++; break; } if (q[j * 3] === x && q[j * 3 + 1] === y && q[j * 3 + 2] === z) { ids[i] = j; break; } h = h + 1 & cap - 1; }
  }
  const f = new Uint32Array(nc); let n = 0; for (let i = 0; i < nc; i += 3) { const a = ids[i], b = ids[i + 1], c = ids[i + 2]; if (a !== b && b !== c && a !== c) { f[n++] = a; f[n++] = b; f[n++] = c; } }
  return new M.Mesh({ numProp: 3, vertProperties: v.slice(0, nv * 3), triVerts: f.slice(0, n) });
}
function direct(t) {
  const g = souder(t); let m; try { m = neuf(g); } catch { g.merge(); try { m = neuf(g); } catch { return null; } }
  if (m.status() !== 'NoError' || m.isEmpty()) return null;
  const gros = m.decompose().filter(p => p.volume() > 1);       // les vides internes ont un volume négatif : on les rebouche
  if (!gros.length) return null; m = gros.length > 1 ? M.Manifold.union(gros) : gros[0];
  return m.isEmpty() ? null : m;
}
function reparer(t) {                                           // modèle troué ou mal fermé : on le refait en petits cubes, puis on lisse
  const N = 150, pas = 104 / N, o = -52, T = N * N * N, S = [1, N, N * N], large = new Uint8Array(T), dans = new Uint8Array(T), sur = new Uint8Array(T);
  for (let ax = 0; ax < 3; ax++) {
    const u = (ax + 1) % 3, w = (ax + 2) % 3, col = new Map();
    for (let i = 0; i < t.length; i += 9) {
      const A = [t[i + u], t[i + w], t[i + ax]], B = [t[i + 3 + u], t[i + 3 + w], t[i + 3 + ax]], C = [t[i + 6 + u], t[i + 6 + w], t[i + 6 + ax]], D = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]); if (!D) continue;
      const b = k => [Math.max(0, Math.ceil((Math.min(A[k], B[k], C[k]) - o) / pas - .5137)), Math.min(N - 1, Math.floor((Math.max(A[k], B[k], C[k]) - o) / pas - .5137))], [x0, x1] = b(0), [y0, y1] = b(1);
      for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) {
        const X = o + (x + .5137) * pas, Y = o + (y + .5137) * pas, p = ((X - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (Y - A[1])) / D, q = ((B[0] - A[0]) * (Y - A[1]) - (X - A[0]) * (B[1] - A[1])) / D;
        if (p < 0 || q < 0 || p + q > 1) continue; const k = x * N + y; let l = col.get(k); if (!l) col.set(k, l = []); l.push([A[2] + p * (B[2] - A[2]) + q * (C[2] - A[2]), D < 0 ? 1 : -1]);
      }
    }
    // Deux lectures : « large », du premier au dernier mur ; « dans », en comptant les entrées et les sorties, qui garde les trous d'un anneau.
    for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) {
      const l = col.get(x * N + y) ?? [], base = x * S[u] + y * S[w], s = S[ax], bas = z => Math.max(0, Math.ceil((z - o) / pas - .5)), haut = z => Math.min(N - 1, Math.floor((z - o) / pas - .5)); l.sort((a, b) => a[0] - b[0]);
      if (l.length > 1) for (let z = bas(l[0][0]); z <= haut(l[l.length - 1][0]); z++) large[base + z * s]++;
      if (l.reduce((a, b) => a + b[1], 0)) continue; for (let z = 0; z < N; z++) sur[base + z * s]++;
      let c = 0; for (let i = 0; i + 1 < l.length; i++) { c += l[i][1]; if (c) for (let z = bas(l[i][0]); z <= haut(l[i + 1][0]); z++) dans[base + z * s]++; }
    }
  }
  const fin = new Uint8Array(T); let a = 0, b = 0; for (let i = 0; i < T; i++) { const g = large[i] > 1; b += g; fin[i] = sur[i] ? dans[i] * 2 > sur[i] : g; a += fin[i]; } if (a < b * .04) for (let i = 0; i < T; i++) fin[i] = large[i] > 1;
  const c = Float32Array.from(fin);
  for (const s of [...S, ...S]) { const a = c.slice(); for (let i = s; i < c.length - s; i++) c[i] = (a[i - s] + 2 * a[i] + a[i + s]) / 4; }
  const m = M.Manifold.levelSet(champ(c, [N, N, N], [o, o, o], pas, .5), { min: [-52, -52, -52], max: [52, 52, 52] }, .9), g = m.decompose().filter(p => p.volume() > 1); if (!g.length) return null; return g.length > 1 ? M.Manifold.union(g) : g[0];
}
function champ(c, [X, Y, Z], o, pas, seuil) {                   // lecture d'une grille entre ses points
  const P = X * Y; return p => { const x = (p[0] - o[0]) / pas - .5, y = (p[1] - o[1]) / pas - .5, z = (p[2] - o[2]) / pas - .5, i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); if (i < 0 || j < 0 || k < 0 || i > X - 2 || j > Y - 2 || k > Z - 2) return -Math.max(seuil, .5); const a = x - i, b = y - j, e = z - k, n = i + j * X + k * P; const L = q => (c[q] * (1 - a) + c[q + 1] * a) * (1 - b) + (c[q + X] * (1 - a) + c[q + X + 1] * a) * b; return L(n) * (1 - e) + L(n + P) * e - seuil; };
}
export function ouvrir(t, dire, max = 250000) {                       // rend un solide fermé, allégé s'il est trop fin pour être édité en direct
  let m = direct(t), repare = !m; const avant = t.length / 9; m ??= reparer(t); if (!m) throw Error("Ce modèle n'a pas pu être fermé. Répare-le dans Bambu Studio, puis redépose-le.");
  if (m.numTri() > max) dire?.(avant); for (let tol = m.numTri() > max * 2 ? .06 : .03; m.numTri() > max && tol < .6; tol *= 2) m = m.simplify(tol);      // .06 sur une pièce de 100 mm : 6 centièmes de millimètre
  return { m, repare, avant, apres: m.numTri() };
}

export function evider(F, ep) {                                 // le vide intérieur, à « ep » mm de la surface : grille de distances, puis surface
  const b = F.boundingBox(), dim = [0, 1, 2].map(i => b.max[i] - b.min[i]), pas = Math.max(.7, Math.cbrt(dim[0] * dim[1] * dim[2] / 2e6)), o = b.min.map(x => x - 2 * pas), n = dim.map(x => Math.ceil(x / pas) + 4), [X, Y, Z] = n, D = new Float32Array(X * Y * Z);
  for (let x = 0; x < X; x++) for (let y = 0; y < Y; y++) {
    const px = o[0] + (x + .5137) * pas, py = o[1] + (y + .5137) * pas, h = F.rayCast([px, py, b.min[2] - 5], [px, py, b.max[2] + 5]).map(r => r.position[2]).sort((a, b) => a - b);
    for (let k = 0; k + 1 < h.length; k += 2) { const e = Math.min(Z - 1, Math.floor((h[k + 1] - o[2]) / pas - .5)); for (let z = Math.max(0, Math.ceil((h[k] - o[2]) / pas - .5)); z <= e; z++) D[x + X * (y + Y * z)] = 1e9; }
  }
  const m = Math.max(X, Y, Z), f = new Float64Array(m), v = new Int32Array(m), z = new Float64Array(m + 1);
  const ligne = (deb, s, L) => { for (let q = 0; q < L; q++) f[q] = D[deb + q * s]; let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20; for (let q = 1; q < L; q++) { let a; for (;;) { a = (f[q] + q * q - f[v[k]] - v[k] * v[k]) / (2 * q - 2 * v[k]); if (a <= z[k] && k > 0) k--; else break; } k++; v[k] = q; z[k] = a; z[k + 1] = 1e20; } k = 0; for (let q = 0; q < L; q++) { while (z[k + 1] < q) k++; D[deb + q * s] = (q - v[k]) ** 2 + f[v[k]]; } };
  for (let y = 0; y < Y; y++) for (let c = 0; c < Z; c++) ligne(X * (y + Y * c), 1, X); for (let x = 0; x < X; x++) for (let c = 0; c < Z; c++) ligne(x + X * Y * c, X, Y); for (let x = 0; x < X; x++) for (let y = 0; y < Y; y++) ligne(x + X * y, X * Y, Z);
  let max = 0; for (let i = 0; i < D.length; i++) { D[i] = (Math.sqrt(D[i]) - .5) * pas; if (D[i] > max) max = D[i]; } if (max < ep + pas) return null;
  const r = M.Manifold.levelSet(champ(D, n, o, pas, ep), { min: o, max: o.map((x, i) => x + n[i] * pas) }, pas * 1.5), g = r.decompose().filter(p => p.volume() > 50); return g.length ? M.Manifold.union(g) : null;
}

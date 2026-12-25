// Une creation refusee ne revient au vote qu'apres une modification majeure. Ici : la part qui a vraiment change.
// Le nom, les categories, la coque et les couleurs ne comptent pas : recolorier un dessin ne le change pas.
export const MAJEUR = 0.3;                // part du dessin (peau, traits, yeux, bouche) a changer
const G = 120, L = 240;

// calque du visage, meme format que decoder dans public/moteur.js, reduit a 120 x 120
function calque(s) {
  const o = atob(s), a = new Uint8Array(L * L), g = new Uint8Array(G * G); let i = 0;
  for (let j = 0; j < o.length && i < a.length; j++) { const c = o.charCodeAt(j), n = (c >> 5) + 1; a.fill(c & 31, i, i + n); i += n; }
  if (i <= G * G + 24) return a.slice(0, G * G);
  for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) g[y * G + x] = a[2 * y * L + 2 * x];
  return g;
}
// dessin d'un oeil au crayon : chaque piece depliee (voir plier dans public/yeux/dessin.js)
const deplier = (t, n) => (t ?? '').split('/').slice(0, n).map(l => l.replace(/(\d+)([a-zA-Z.])/g, (_, k, c) => c.repeat(Math.min(+k, n))).slice(0, n).padEnd(n, '.')).join('').padEnd(n * n, '.');
function memeOeil(a, b) {
  if (a?.tpl !== b?.tpl) return false; if (!a?.dessin || !b?.dessin) return true;
  if (a.dessin.taille !== b.dessin.taille) return true;      // changer la grille ne change pas le dessin
  let plein = 0, autre = 0;
  for (const k in a.dessin.pieces) { const x = deplier(a.dessin.pieces[k], a.dessin.taille), y = deplier(b.dessin.pieces?.[k], a.dessin.taille); for (let i = 0; i < x.length; i++) { const p = x[i] !== '.', q = y[i] !== '.'; if (p || q) { plein++; if (p !== q) autre++; } } }
  return autre <= plein * MAJEUR;
}
const lus = new WeakMap();                // le visage soumis est compare a plusieurs refus : on ne le lit qu'une fois
function lireVisage(d) {
  if (lus.has(d)) return lus.get(d);
  const peau = calque(d.fond), devant = calque(d.devant), zones = new Uint8Array(G * G); for (let i = 0; i < peau.length; i++) if (devant[i]) peau[i] = devant[i];
  const m = d.bouche, z = [...d.yeux.map(o => ({ ...o, quoi: o.modele })), ...(m ? [{ x: m.x, y: m.y, rx: m.w / 2, ry: Math.max(3, m.w / 6), quoi: { tpl: 'bouche ' + m.style } }] : [])];
  z.forEach((o, n) => { for (let y = Math.max(0, Math.ceil(o.y - o.ry)); y <= Math.min(G - 1, o.y + o.ry); y++) for (let x = Math.max(0, Math.ceil(o.x - o.rx)); x <= Math.min(G - 1, o.x + o.rx); x++) if (((x - o.x) / o.rx) ** 2 + ((y - o.y) / o.ry) ** 2 <= 1) zones[y * G + x] = n + 1; });
  const r = { peau, zones, z }; lus.set(d, r); return r;
}
export function changeVisage(da, db) {
  const a = lireVisage(da), b = lireVisage(db), n = new Uint32Array(1024), pareil = a.z.map(p => b.z.map(q => memeOeil(p.quoi, q.quoi)));
  const dedans = i => ((i % G) - 59.5) ** 2 + (Math.floor(i / G) - 59.5) ** 2 < 3600;      // l'ecran est rond
  for (let i = 0; i < G * G; i++) if (dedans(i) && !a.zones[i] && !b.zones[i]) n[a.peau[i] * 32 + b.peau[i]]++;
  // chaque couleur de l'un correspond a celle qui la remplace le plus souvent dans l'autre
  const va = new Uint8Array(32), vb = new Uint8Array(32), ta = new Uint32Array(32), tb = new Uint32Array(32);
  for (let x = 0; x < 32; x++) for (let y = 0; y < 32; y++) { const c = n[x * 32 + y]; ta[x] += c; tb[y] += c; if (c > n[x * 32 + va[x]]) va[x] = y; if (c > n[vb[y] * 32 + y]) vb[y] = x; }
  const fa = ta.indexOf(Math.max(...ta)), fb = tb.indexOf(Math.max(...tb)); let dessin = 0, autre = 0;
  for (let i = 0; i < G * G; i++) {
    if (!dedans(i)) continue; const p = a.zones[i], q = b.zones[i], x = a.peau[i], y = b.peau[i];
    if (p || q) { dessin++; if (!p || !q || !pareil[p - 1][q - 1]) autre++; } else { if (x !== fa || y !== fb) dessin++; if (va[x] !== y || vb[y] !== x) autre++; }
  }
  return dessin ? autre / dessin : 0;
}
// humeur : une etape est nouvelle si au moins 3 de ses reglages bougent d'un cinquieme de leur course. Il faut que plus de la moitie des etapes le soient.
export function changeHumeur(a, b, reglages) {
  const etapes = h => h.etapes?.length ? h.etapes.map(e => ({ ...h, ...e })) : [h], A = etapes(a), B = etapes(b);
  const ecarts = (x, y) => Object.entries(reglages).filter(([k, [min, max]]) => !['duree', 'alea', 'poids'].includes(k) && Math.abs((x[k] ?? 0) - (y[k] ?? 0)) >= (max - min) / 5).length;
  return B.filter(y => A.every(x => ecarts(x, y) >= 3)).length / B.length;
}

// Genere public/galerie/base.json : des visages plein ecran, la coque 3D fait le tour de la tete.
// Les personnages originaux dessines ici sont sous licence CC BY-NC-SA 4.0 (LICENSE-CREATIONS.txt), pas AGPL : pas de vente.
import fs from 'node:fs';
const ici = f => new URL('../public/' + f, import.meta.url), N = 240;
const F = new Function(fs.readFileSync(ici('moteur.js'), 'utf8') + '\nreturn Mokto;')();      // moteur.js est un script de page, sans export
function dessin(peau) {
  const pal = [peau], mk = () => new Uint8Array(N * N), fond = mk(), devant = mk(); let a = fond;
  const k = c => { let i = pal.indexOf(c, a === devant ? 1 : 0); if (i < 0) i = pal.push(c) - 1; return i; };
  const pt = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < N && y < N) a[y * N + x] = c; };
  const o = {
    pal, fond, devant, sur: () => { a = devant; return o; },
    // coordonnees de 0 a 120, dessin en 240
    forme(x0, y0, x1, y1, c, f) { c = k(c); for (let y = Math.max(0, Math.floor(y0 * 2)); y < Math.min(N, y1 * 2 + 1); y++) for (let x = Math.max(0, Math.floor(x0 * 2)); x < Math.min(N, x1 * 2 + 1); x++) if (f((x + .5) / 2, (y + .5) / 2)) pt(x, y, c); return o; },
    rect(x, y, w, h, c, r = 0) { return o.forme(x, y, x + w, y + h, c, (a, b) => { const u = Math.max(x + r - a, a - (x + w - r), 0), v = Math.max(y + r - b, b - (y + h - r), 0); return a >= x && a <= x + w && b >= y && b <= y + h && u * u + v * v <= r * r; }); },
    ell(cx, cy, rx, ry, c) { return o.forme(cx - rx, cy - ry, cx + rx, cy + ry, c, (a, b) => ((a - cx) / rx) ** 2 + ((b - cy) / ry) ** 2 <= 1); },
    ligne(p, e, c) { for (let i = 1; i < p.length; i++) { const [x0, y0] = p[i - 1], [x1, y1] = p[i], l = (x1 - x0) ** 2 + (y1 - y0) ** 2 || 1; o.forme(Math.min(x0, x1) - e, Math.min(y0, y1) - e, Math.max(x0, x1) + e, Math.max(y0, y1) + e, c, (a, b) => { const t = Math.max(0, Math.min(1, ((a - x0) * (x1 - x0) + (b - y0) * (y1 - y0)) / l)); return (a - x0 - t * (x1 - x0)) ** 2 + (b - y0 - t * (y1 - y0)) ** 2 <= e * e / 4; }); } return o; },
    trait(x0, y0, x1, y1, e, c) { return o.ligne([[x0, y0], [x1, y1]], e, c); },
    poly(p, c) { return o.forme(0, 0, 120, 120, c, (x, y) => { let d = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) d = !d; return d; }); },
    taches(n, c, r, g = 7) { for (let i = 0; i < n; i++) { const h = () => (g = (g * 48271) % 2147483647) / 2147483647; o.ell(h() * 120, h() * 120, r * (.5 + h()), r * (.35 + h() * .6), c); } return o; },
  };
  return o;
}
const yeux = (x, y, rx, ry, ri, blanc, iris, paup, trt, p = {}) => [-1, 1].map(c => ({ x: 60 + c * x - (c > 0 ? 0 : 0), y, rx, ry, cote: c, ri, fente: 0, lueur: 0, blanc, iris, paup, trt, ...p }));
const bouche = (y, w, style, trt, dedans, dent, langue, lueur = 0) => ({ x: 60, y, w, style, lueur, trt, dedans, dent, langue });
const L = [];
const ajouter = (nom, d, y, b, type, couleur, accent) => L.push({ nom, auteur: 'Mokto', d, y, b, coque: { type, couleur, accent, modele: '' } });
let d;


d = dessin('#3b2566').taches(9, '#452d75', 7).ell(17, 84, 5, 4, '#2f1c54').ell(103, 80, 6, 4, '#2f1c54').ell(95, 91, 3.5, 2.5, '#2f1c54').ell(27, 95, 3.5, 2.5, '#2f1c54').ell(60, 15, 8, 5, '#2f1c54').ell(73, 21, 3, 2, '#2f1c54');
ajouter('Mokto', d, yeux(24, 50, 21, 20, 12, '#ffcb2e', '#ee4438', '#57398f', '#1a0e30'), bouche(93, 32, 2, '#1a0e30', '#7a1838', '#ffffff', '#ff6a7c'), 1, '#3b2566', '#ee4438');

d = dessin('#0e1a32').ell(60, 40, 75, 44, '#12213f').ell(60, 30, 62, 28, '#16294c'); d.ligne([[14, 34], [20, 22], [31, 13]], 4, '#2c4a78');
ajouter('Boulon', d, yeux(25, 50, 18, 21, 12, '#4ee8f0', '#e8ffff', '#16294c', '#1d5468'), bouche(94, 34, 5, '#4ee8f0', '#000000', '#000000', '#000000'), 3, '#a9bfcc', '#f0982e');

d = dessin('#f08a24'); { const arc = (x, c, e, k) => d.ligne(Array.from({ length: 25 }, (_, i) => { const u = (i * 5 - 60) / 60; return [x + c * (1 - u * u), i * 5]; }), e, k); for (const [x, c] of [[18, -14], [40, -7], [80, 7], [102, 14]]) { arc(x + 2.6, c, 3, '#fba648'); arc(x, c, 3, '#cf6a14'); } }
d.sur().poly([[60, 63], [53, 75], [67, 75]], '#4a1810').ell(60, 74.5, 7, 2, '#4a1810');
ajouter('Potiron', d, yeux(27, 45, 20, 19, 11, '#ffd848', '#f06818', '#d87016', '#4a1810', { lueur: 1 }), bouche(90, 42, 3, '#4a1810', '#ffc840', '#e07c1c', '#ffc840', 1), 4, '#f08a24', '#5a8c3a');

d = dessin('#a45fe6').taches(10, '#af6cf0', 7).ell(15, 80, 6, 5, '#8444c4').ell(27, 93, 4, 3, '#8444c4').ell(105, 78, 6, 5, '#8444c4').ell(94, 93, 4, 3, '#8444c4');
ajouter('Cyclopin', d, [{ x: 60, y: 46, rx: 35, ry: 33, cote: 0, ri: 20, fente: 0, lueur: 0, blanc: '#fffaec', iris: '#2fbf6c', paup: '#8f4ed2', trt: '#2a0f4c' }], bouche(98, 30, 2, '#2a0f4c', '#78143c', '#ffffff', '#ff7088'), 1, '#a45fe6', '#ffe8b0');

d = dessin('#f6a64c').poly([[56, 0], [64, 0], [61, 21], [59, 21]], '#b8641e').poly([[41, 0], [48, 0], [48, 15], [46, 15]], '#b8641e').poly([[72, 0], [79, 0], [74, 15], [72, 15]], '#b8641e').poly([[0, 57], [14, 61], [0, 64]], '#b8641e').poly([[0, 70], [11, 73], [0, 77]], '#b8641e').poly([[120, 57], [106, 61], [120, 64]], '#b8641e').poly([[120, 70], [109, 73], [120, 77]], '#b8641e')
  .ell(46, 93, 20, 17, '#fff4e4').ell(74, 93, 20, 17, '#fff4e4').ell(60, 105, 20, 16, '#fff4e4').trait(32, 90, 6, 85, 1.2, '#7c4420').trait(32, 96, 7, 99, 1.2, '#7c4420').trait(88, 90, 114, 85, 1.2, '#7c4420').trait(88, 96, 113, 99, 1.2, '#7c4420');
d.sur().poly([[50, 78], [70, 78], [60, 88]], '#e85870').ell(60, 79, 10, 3.5, '#e85870').ell(56, 78.4, 3, 1.3, '#ffb0bc').rect(59.3, 86, 1.4, 8, '#4a2018');
ajouter('Moustique', d, yeux(26, 48, 20, 20, 17, '#e4f888', '#74c030', '#dc8a34', '#4a2018', { fente: 1 }), bouche(97, 15, 0, '#4a2018', '#a0243c', '#ffffff', '#ff8898'), 2, '#f6a64c', '#ff98a4');

d = dessin('#f2f8ff').taches(8, '#e6f0fb', 9).ell(16, 74, 11, 7, '#ffc4d2').ell(104, 74, 11, 7, '#ffc4d2');
d.sur().poly([[54, 61], [54, 79], [97, 75]], '#a44a14').ell(55, 70, 8, 9.6, '#a44a14').poly([[56, 63], [56, 77], [92, 74.2]], '#ff8c2c').ell(56, 70, 7, 8, '#ff8c2c').trait(65, 65, 64, 69, 1.8, '#d8661a').trait(75, 70, 74, 74, 1.8, '#d8661a').trait(57, 73, 57, 77, 1.8, '#d8661a');
ajouter('Flocon', d, yeux(24, 42, 14, 15, 9, '#1c2438', '#3c4868', '#d4e6f8', '#1c2438'), bouche(96, 36, 4, '#1c2438', '#1c2438', '#ffffff', '#1c2438'), 5, '#f2f8ff', '#e23c48');

d = dessin('#e8d6ac'); for (let i = -6; i < 14; i++) d.trait(-5, i * 15 + 2, 125, i * 15 + 38, 2, '#f7ebca').trait(-5, i * 15, 125, i * 15 + 36, 1.6, '#b49a70');
d.rect(0, 28, 120, 44, '#80684c').rect(0, 30, 120, 40, '#2a1c38');
ajouter('Bandelette', d, yeux(25, 50, 17, 16, 10, '#ffe460', '#ff9424', '#463054', '#5c4030'), bouche(92, 26, 1, '#3c2830', '#2a1c38', '#fbf0d2', '#2a1c38'), 17, '#e8d6ac', '#b49a70');

d = dessin('#8e8a8c').taches(26, '#9a9698', 8).taches(20, '#7e7a7e', 6, 99);
d.sur().poly([[8, 22], [52, 33], [52, 43], [6, 34]], '#5c585e').poly([[112, 22], [68, 33], [68, 43], [114, 34]], '#5c585e').poly([[55, 52], [65, 52], [70, 74], [50, 74]], '#6e6a70').poly([[56, 54], [60, 54], [58, 71], [53, 71]], '#a4a0a0');
for (const l of [[[86, 3], [80, 12], [90, 20]], [[7, 73], [17, 81], [12, 95]], [[113, 67], [104, 79], [111, 91]]]) d.ligne(l, 6, '#2a2428').ligne(l, 3, '#ff8a28').ligne(l, 1.2, '#ffd070');
ajouter('Rocaille', d, yeux(27, 50, 18, 14, 9, '#ff7c20', '#fff0a0', '#6e6a70', '#2a2428', { lueur: 1 }), bouche(93, 34, 3, '#2a2428', '#702010', '#c4c0bc', '#702010'), 6, '#8e8a8c', '#7aa84a');

d = dessin('#f8c098').ell(17, 66, 12, 8, '#ffa494').ell(103, 66, 12, 8, '#ffa494').ell(10, 110, 34, 30, '#f4f7fc').ell(110, 110, 34, 30, '#f4f7fc').ell(60, 123, 44, 26, '#f4f7fc').rect(0, 0, 120, 12, '#c4cee0').rect(0, 0, 120, 10, '#f4f7fc');
d.sur().ell(42, 82, 23, 10, '#a8b4cc').ell(78, 82, 23, 10, '#a8b4cc').ell(42, 80, 22, 9, '#ffffff').ell(78, 80, 22, 9, '#ffffff').ligne([[25, 29], [34, 23], [48, 23]], 6, '#ffffff').ligne([[95, 29], [86, 23], [72, 23]], 6, '#ffffff').ell(60, 66, 12, 11, '#d87060').ell(60, 65, 11, 10, '#f48c78').ell(56, 60.5, 4, 2.6, '#ffd0c4');
ajouter('Papi Noël', d, yeux(23, 44, 13, 14, 9, '#ffffff', '#3478cc', '#eaa880', '#5c2c30'), bouche(99, 18, 0, '#5c2c30', '#801830', '#ffffff', '#ff7888'), 7, '#f8c098', '#d92c38');

// Ferraille, en pixel art : grille de 30 x 30 carres de 8 pixels, seule la moitie gauche est dessinee.
{
  const P = { r: '#b85a2c', c: '#dc8440', f: '#86391f', n: '#5a2416', v: '#48a890', w: '#86d6b8', j: '#f4c34c', k: '#b27a22', x: '#170c14' };
  const plan = [
    'nnfffrrrcccccjj', 'nfffrrrrccccccj', 'nffrrrrrrccccjj', 'ffrrrrrrrrcccjj', 'ffrrvvrrrrrrcjj', 'frrvvwvrrrrrrjj', 'frrrvvrrrrrrrjj', 'frrrrrrrrrrrrjj',
    'jjjjjjjjjjjjjjj', 'jjjjjjjjjjjjjjj', 'kxxxxxxxxxxxxkj', 'xxxxxxxxxxxxxxj', 'xxxxxxxxxxxxxxj', 'xxxxxxxxxxxxxxj', 'xxxxxxxxxxxxxxk', 'kkxxxxxxxxxxkkj', 'kkkkkkkkkkkkkjj',
    'frrrrrrrrrrrrjj', 'frrrrrrrrrrrrjj', 'ffrrrrrrrrrrrjj', 'ffrvrrxxxxxxxxx', 'ffvvwxxxxxxxxxx', 'ffrvvxxxxxxxxxx', 'fffrvrxxxxxxxxx', 'nffrrrrrrrrrrjj', 'nfffrrrrrrrrrjj', 'nnfffrrrrrrrrkk', 'nnnffffrrrrrrkk', 'nnnnffffffrrrkk', 'nnnnnnffffffnkk'];
  d = dessin(P.r);
  const poser = garde => plan.forEach((l, y) => [...l, ...[...l].reverse()].forEach((c, x) => garde(c) && d.rect(x * 4, y * 4, 3.9, 3.9, P[c === 'c' && x > 14 ? 'r' : c === 'r' && x > 24 ? 'f' : c])));
  poser(() => true); for (const [x, y] of [[3, 8], [8, 8], [21, 8], [26, 8]]) d.rect(x * 4, y * 4 + 2, 3.9, 3.9, P.k);
  d.sur(); poser(c => c !== 'x');                      // le metal passe devant les yeux : leur contour devient pixelise
  ajouter('Ferraille', d, yeux(27, 52, 13, 13, 8, '#39d8d0', '#f0fffc', P.x, P.x, { lueur: 1 }), bouche(87, 30, 5, '#ffb84a', P.x, P.x, P.x, 1), 1, P.r, '#f3e3bd');
}

// Clins d'oeil a la pop culture : des personnages connus, a retirer si un ayant droit le demande.
// Les yeux en template (modele) se voient sur le site ; la carte dessine l'oeil classique donne a cote.
{
  const oeil = (x, y, rx, ry, ri, blanc, iris, paup, trt, p = {}) => yeux(x, y, rx, ry, ri, blanc, iris, paup, trt, p);
  const tpl = (l, tpl, reglages) => l.map(o => ({ ...o, modele: { tpl, reglages } }));

  d = dessin('#d9a21c').taches(6, '#cf961a', 9).rect(0, 46, 120, 8, '#6b6f75').rect(0, 48, 120, 4, '#55595f');
  ajouter('Wall-E', d, oeil(30, 52, 27, 21, 13, '#b9bec4', '#101216', '#6b6f75', '#4a4e55'), null, 3, '#d9a21c', '#6b6f75');

  d = dessin('#05070d');
  ajouter('EVE', d, tpl(oeil(27, 58, 22, 14, 10, '#05070d', '#5ab8ff', '#05070d', '#05070d', { lueur: 1 }), 'Robot', { forme: 'rond', proportion: 0.62, couleur: '#5ab8ff', halo: 18, ecran: '#05070d' }), null, 0, '#f2f4f7', '#cfd6de');

  d = dessin('#9aa4ae').taches(8, '#a3adb6', 8).rect(10, 26, 100, 42, '#5f6870', 14).rect(13, 29, 94, 36, '#20242a', 12).rect(26, 80, 68, 24, '#5f6870', 6).rect(28, 82, 64, 20, '#20242a', 5);
  ajouter('Bender', d, tpl(oeil(25, 46, 21, 20, 8, '#fff3b0', '#20242a', '#20242a', '#20242a'), 'Robot', { forme: 'rectangle', proportion: 0.95, arrondi: 20, couleur: '#fff3b0', halo: 4, ecran: '#20242a', lueur: false }), bouche(92, 30, 5, '#fff3b0', '#20242a', '#20242a', '#20242a', 1), 3, '#9aa4ae', '#5f6870');

  d = dessin('#ffd83a').rect(0, 44, 120, 12, '#2a2a2a').ell(60, 50, 37, 37, '#7d838c').ell(60, 50, 34, 34, '#aab0b8');
  ajouter('Minion', d, [{ x: 60, y: 50, rx: 29, ry: 29, cote: 0, ri: 13, fente: 0, lueur: 0, blanc: '#ffffff', iris: '#7a4a20', paup: '#ffd83a', trt: '#5a6068' }], bouche(94, 18, 0, '#2a1810', '#7a1838', '#ffffff', '#ff7088'), 0, '#ffd83a', '#3a6fc0');

  d = dessin('#8fd14f').taches(10, '#86c848', 7);
  ajouter('Mike', d, [{ x: 60, y: 46, rx: 34, ry: 33, cote: 0, ri: 15, fente: 0, lueur: 0, blanc: '#ffffff', iris: '#3aa04a', paup: '#78b83c', trt: '#2a4a18' }], bouche(96, 34, 1, '#2a4a18', '#7a1838', '#ffffff', '#ff7088'), 1, '#8fd14f', '#e8e4d0');

  d = dessin('#ffadc6').ell(26, 72, 9, 4.5, '#ff7a9a').ell(94, 72, 9, 4.5, '#ff7a9a');
  ajouter('Kirby', d, oeil(13, 52, 7, 17, 6, '#141040', '#2a5bd8', '#ffadc6', '#141040'), bouche(82, 7, 0, '#5a1830', '#c0304a', '#ffffff', '#ff7088'), 0, '#ffadc6', '#e8475a');

  d = dessin('#7a7f88').taches(8, '#80858e', 8).ell(60, 58, 5, 2.5, '#20232a');
  for (const c of [-1, 1]) d.trait(60 + c * 24, 64, 60 + c * 52, 60, 1.2, '#20232a').trait(60 + c * 24, 70, 60 + c * 52, 72, 1.2, '#20232a');
  ajouter('Totoro', d, oeil(32, 44, 14, 14, 6, '#ffffff', '#101216', '#7a7f88', '#20232a'), bouche(86, 40, 2, '#20232a', '#7a1838', '#ffffff', '#ff7088'), 2, '#7a7f88', '#e9e4d4');

  d = dessin('#ffd83a').ell(16, 74, 13, 12, '#e8322a').ell(104, 74, 13, 12, '#e8322a').sur().ell(60, 64, 2.6, 1.6, '#1a1410');
  ajouter('Pikachu', d, oeil(28, 50, 12, 12, 10, '#1a1410', '#1a1410', '#ffd83a', '#1a1410'), bouche(76, 9, 0, '#1a1410', '#a8283c', '#ffffff', '#ff7088'), 2, '#ffd83a', '#2a2018');

  d = dessin('#f6f6f6').taches(5, '#efefef', 10).trait(37, 56, 83, 56, 1.8, '#111111');
  ajouter('Baymax', d, oeil(23, 56, 8, 8, 8, '#111111', '#111111', '#f6f6f6', '#111111'), null, 0, '#f6f6f6', '#d8dade');

  d = dessin('#ffffff').sur().ell(60, 68, 6, 4, '#f2c21c');
  for (const c of [-1, 1]) for (const [a, b] of [[64, 60], [70, 70], [76, 80]]) d.trait(60 + c * 34, a, 60 + c * 54, b - 4, 1.4, '#111111');
  d.ell(78, 28, 9, 7, '#e8243a').ell(94, 24, 9, 7, '#e8243a').ell(86, 26, 4, 4, '#c41a2e');
  ajouter('Hello Kitty', d, oeil(26, 58, 6, 9, 6, '#111111', '#111111', '#ffffff', '#111111'), null, 2, '#ffffff', '#e8475a');

  d = dessin('#2a6fdb').taches(30, '#2560c4', 4).taches(24, '#3a80ec', 3, 41).sur().ell(30, 92, 3, 2, '#8a5a2a').ell(84, 98, 2.4, 1.8, '#8a5a2a');
  ajouter('Cookie', d, [-1, 1].map((c, i) => ({ x: 60 + c * 18, y: 28, rx: 17, ry: 17, cote: c, ri: 7, fente: 0, lueur: 0, blanc: '#ffffff', iris: '#111111', paup: '#2a6fdb', trt: '#111111' })), bouche(82, 40, 0, '#111111', '#111111', '#ffffff', '#5a1020'), 6, '#2a6fdb', '#1d4fa8');

  d = dessin('#9fc07a').taches(8, '#a6c682', 8).ell(60, 66, 3, 2, '#7a9a58');
  ajouter('Grogu', d, tpl(oeil(31, 52, 25, 20, 16, '#2a1a10', '#2a1a10', '#9fc07a', '#3a2a1a'), 'Réaliste', { iris: '#2a1a10', iris2: '#100806', tailleIris: 75, blanc: '#2a1a10', contour: '#3a2a1a', reflets: true, proportion: 0.85 }), bouche(92, 8, 0, '#3a2a1a', '#6a2a30', '#ffffff', '#c06070'), 2, '#9fc07a', '#b89a74');
}

// Super-heros Marvel, memes reserves que plus haut
{
  const tpl = (l, tpl, reglages) => l.map(o => ({ ...o, modele: { tpl, reglages } }));
  // Spider-Man, en pixel art (60 x 60 carres de 4 pixels) : la toile part du nez, grands verres blancs en goutte, contour noir fin.
  // Comme Deadpool : les verres sont ouverts et les paupieres noires, seule la forme du blanc donne l'expression.
  {
    const P = { s: '#8e1119', S: '#b0161f', t: '#d8202a', w: '#5a0a12', k: '#0c0c10', x: '#0c0c11' };
    const VERRE = [[47, 29], [35, 29], [18, 40], [7, 53], [8, 62], [18, 68], [31, 67], [43, 59], [48, 46]], VIDE = VERRE.map(([x, y]) => [29 + (x - 29) * .86, 48 + (y - 48) * .84]);      // [ecart au milieu, hauteur]
    const dedans = (p, x, y) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };
    const n = 14, pas = Math.PI * 2 / n, rayons = [15, 29, 45, 63], cases = [];
    for (let j = 0; j < 60; j++) for (let i = 0; i < 60; i++) {
      const x = i * 2 + 1 - 60, y = j * 2 + 1, dy = y - 62, r = Math.hypot(x, dy), u = ((Math.atan2(dy, x) / pas + .5) % 1 + 1) % 1, R = Math.hypot(x + 6, y - 54);
      let c = R > 62 ? 's' : R > 52 ? 'S' : 't';                                                              // rond, eclaire d'en haut a gauche
      if (r * Math.sin(Math.min(u, 1 - u) * pas) < 1 || rayons.some(q => Math.abs(r - q * (1 - .14 * Math.sin(u * Math.PI))) < 1)) c = 'w';      // la toile
      if (dedans(VERRE, Math.abs(x), y)) c = dedans(VIDE, Math.abs(x), y) ? 'x' : 'k';
      cases.push([i, j, c]);
    }
    d = dessin(P.t); const poser = garde => { for (const [i, j, c] of cases) if (garde(c)) d.rect(i * 2, j * 2, 1.95, 1.95, P[c]); };
    poser(() => true); d.sur(); poser(c => c !== 'x');
    ajouter('Spider-Man', d, yeux(29, 48, 27, 20, 1, '#ffffff', '#ffffff', P.k, P.k), null, 0, '#d8202a', '#1f4fc0');
    L.at(-1).grain = 4;
  }

  // Iron Man, en pixel art : le masque dore seul, jusqu'au bord de l'ecran, en facettes plates sur une grille de 80 x 80 carres de 3 pixels.
  // Les points sont donnes en [ecart au milieu, hauteur], de 0 a 120. Les yeux sont des lumieres pleines : leur couleur change avec l'humeur.
  {
    const P = { l: '#2a1604', A: '#6e430c', B: '#a26c16', C: '#c98f22', D: '#e6b23a', E: '#ffd870', F: '#fff3b8', x: '#010101' }, ZX = 1.3, ZY = 1.2;      // agrandi en largeur et en hauteur autour de (60, 57)
    const FACETTES = [
      ['l', [0, 7], [25, 7], [39, 17], [43, 36], [43, 62], [35, 75], [34, 94], [24, 113], [0, 113]],         // contour
      ['C', [0, 9], [24, 9], [37, 18], [41, 37], [41, 61], [33, 74], [32, 93], [23, 111], [0, 111]],         // fond du masque
      ['D', [0, 9], [15, 9], [10, 40], [0, 44]],                                                             // front, plaque du milieu
      ['E', [0, 9], [6, 9], [4, 42], [0, 44]],
      ['B', [30, 13], [37, 18], [41, 37], [41, 61], [36, 58], [36, 40]],                                     // tempe
      ['E', [0, 44], [10, 40], [37, 36], [38, 43], [10, 50], [0, 52]],                                       // arcade, tres eclairee
      ['F', [10, 41], [37, 37], [37, 39], [10, 44]],
      ['A', [0, 52], [10, 50], [38, 43], [39, 50], [36, 60], [10, 64], [6, 60]],                              // creux des yeux
      ['l', [7, 54], [36, 46], [38, 49], [35, 58], [11, 62], [8, 60]],
      ['x', [9, 56], [35, 48.5], [36, 50], [33.5, 56], [12, 60], [10, 59]],                                  // fente de l'oeil
      ['D', [0, 52], [5, 53], [9, 66], [12, 88], [0, 88]],                                                   // plaque centrale, plate : pas de nez
      ['E', [0, 52], [4, 53], [5, 70], [0, 74]],
      ['B', [5, 53], [9, 60], [12, 66], [16, 88], [12, 88], [9, 66]],
      ['D', [12, 65], [36, 60], [38, 64], [32, 73], [17, 82]],                                               // pommette, taillee en biais
      ['F', [13, 65], [36, 60], [37, 62], [14, 68]],
      ['B', [17, 82], [32, 73], [33, 75], [32, 93], [23, 111], [21, 94]],                                    // joue creusee
      ['A', [26, 78], [33, 74], [32, 93], [23, 111], [22, 102]],
      ['l', [0, 90], [17, 90], [19, 92.8], [0, 92.8]],                                                       // bouche, une fente droite
      ['D', [0, 93], [18, 93], [18, 104], [14, 111], [0, 111]],                                    // menton carre
      ['E', [0, 93], [13, 93], [15, 96], [0, 96]],
      ['C', [0, 105], [17, 105], [14, 111], [0, 111]],
    ];
    const JOINTS = [[15, 9, 10, 40], [17, 82, 21, 95], [20, 96, 19, 110], [32, 73, 40, 62]];                 // joints entre les plaques
    const dedans = (p, x, y) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };
    const pres = ([a, b, c, e], x, y) => { const l = (c - a) ** 2 + (e - b) ** 2, t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (e - b)) / l)); return Math.hypot(x - a - t * (c - a), y - b - t * (e - b)) < .85; };
    const ordre = 'lABCDEF', cases = [];
    for (let j = 0; j < 80; j++) for (let i = 0; i < 80; i++) {
      const x = Math.abs((i + .5) * 1.5 - 60) / ZX, y = ((j + .5) * 1.5 - 57) / ZY + 57; let c = 'A'; for (const [k, ...p] of FACETTES) if (dedans(p, x, y)) c = k;
      if (!'lx'.includes(c)) { if (JOINTS.some(q => pres(q, x, y))) c = 'A'; else if (i >= 40 && c !== 'A') c = ordre[ordre.indexOf(c) - 1]; }   // lumiere venue de la gauche
      cases.push([i, j, P[c]]);
    }
    d = dessin(P.C); const poser = garde => { for (const [i, j, c] of cases) if (garde(c)) d.rect(i * 1.5, j * 1.5, 1.45, 1.45, c); };
    poser(() => true); d.sur(); poser(c => c !== P.x);
    ajouter('Iron Man', d, yeux(29, 53, 27, 14, 1, '#f4fdff', '#f4fdff', P.B, P.l, { lueur: 2 }), null, 3, '#b8141c', '#e8b830');
  }

  // Dr Fatalis, en pixel art pose case par case : grille de 48 x 48 carres de 5 pixels, seule la moitie gauche est decrite.
  // Masque d'acier froid sur fond noir (la capuche est la coque) : arcades en V tres epaisses, fentes des yeux en coin,
  // lueur verte qui deborde sur le metal, arete du nez, lignes des joues, grille de la bouche a fentes verticales.
  {
    const P = { '.': '#000000', o: '#0c0f16', d: '#2a3140', m: '#4d5668', c: '#7d889c', w: '#b9c3d4', b: '#eef2f8', l: '#161a24', g: '#2f5a34', k: '#05070a', x: '#020409' };
    const G = Array.from({ length: 48 }, () => Array(24).fill('.')), mettre = (x, y, c) => { if (x >= 0 && x < 24 && y >= 0 && y < 48) G[y][x] = c; };
    const trait = (x0, y0, x1, y1, c) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i <= n; i++) mettre(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), c); };
    const bloc = (x0, y0, x1, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) mettre(x, y, c); };
    // silhouette : premiere colonne du masque, ligne par ligne (dessus arrondi, machoire resserree)
    const E = [, , , 17, 14, 12, 11, 10, ...Array(22).fill(9), 10, 10, 11, 11, 12, 12, 13, 14, 15, 16, 17, 19];
    for (let y = 3; y <= 41; y++) { const e = E[y]; for (let x = e; x < 24; x++) mettre(x, y, y === 3 || y === 41 ? 'o' : x === e ? 'o' : x === e + 1 ? 'd' : x === e + 2 ? 'm' : y < 5 || y > 38 ? 'm' : 'c'); }
    bloc(13, 7, 16, 10, 'w'); mettre(14, 8, 'b'); mettre(15, 8, 'b'); mettre(14, 9, 'b');                       // reflet du front
    for (const [x0, y0, x1, y1] of [[22, 14, 22, 8], [20, 15, 18, 9], [17, 15, 15, 11]]) { trait(x0, y0, x1, y1, 'd'); trait(x0 - 1, y0, x1 - 1, y1, 'w'); }   // rides du front en eventail
    // arcades en V : reflet, sourcil sombre, puis la fente de l'oeil, en coin vers le nez, assez haute pour voir les paupieres
    for (let x = 11; x < 24; x++) { const t = 15 + Math.floor((x - 11) / 2.5); mettre(x, t, 'w'); mettre(x, t + 1, 'l'); for (let y = t + 2; y <= 23; y++) mettre(x, y, x >= 12 && x <= 20 ? 'x' : x < 12 ? 'd' : 'm'); }
    bloc(12, 24, 20, 24, 'g'); bloc(13, 25, 19, 25, 'd');                                                        // lueur verte et ombre sous les yeux
    for (let y = 19; y <= 29; y++) { mettre(23, y, 'w'); mettre(22, y, 'c'); mettre(21, y, 'm'); if (y > 21) mettre(20, y, 'd'); }   // arete du nez
    mettre(23, 27, 'b'); mettre(23, 28, 'b'); mettre(22, 28, 'w'); bloc(20, 29, 23, 29, 'd'); bloc(19, 30, 23, 30, 'l');   // bout du nez, ombre dessous
    bloc(12, 25, 15, 27, 'w'); mettre(13, 25, 'b');                                                              // pommette
    trait(12, 24, 14, 36, 'l'); trait(20, 25, 17, 31, 'l');                                                      // lignes des joues jusqu'a la bouche
    bloc(17, 31, 23, 31, 'w'); bloc(16, 32, 23, 32, 'o'); bloc(16, 35, 23, 35, 'o'); mettre(16, 33, 'o'); mettre(16, 34, 'o');   // grille de la bouche
    for (let x = 17; x < 24; x++) { mettre(x, 33, x % 2 ? 'k' : 'm'); mettre(x, 34, x % 2 ? 'k' : 'm'); }
    bloc(17, 36, 23, 36, 'w'); bloc(20, 37, 23, 37, 'd'); bloc(20, 38, 23, 39, 'w'); mettre(23, 38, 'b');          // levre du bas, pli et reflet du menton
    const ombre = (c, x) => x < 24 ? c : c === 'b' ? 'w' : c === 'w' ? 'c' : x > 35 && c === 'c' ? 'm' : c;   // lumiere venue de la gauche
    d = dessin(P.c);
    const poser = garde => G.forEach((l, y) => [...l, ...[...l].reverse()].forEach((c, x) => garde(c) && d.rect(x * 2.5, y * 2.5, 2.45, 2.45, P[ombre(c, x)])));
    poser(() => true);
    d.sur(); poser(c => c !== 'x');                      // le masque passe devant les yeux : fentes en coin, regard en colere
    ajouter('Dr Fatalis', d, yeux(18.75, 52, 12.5, 9.5, 4.5, '#34c42a', '#c4ff7a', P.d, P.x, { lueur: 1 }), null, 0, '#2e6b2e', '#9aa0a6');
  }

  // Wolverine : masque jaune, ailerons noirs, rouflaquettes
  d = dessin('#f2c21c').poly([[0, 70], [30, 66], [60, 74], [90, 66], [120, 70], [120, 120], [0, 120]], '#e0a878');
  for (const c of [-1, 1]) { d.poly([[60 + c * 4, 56], [60 + c * 8, 34], [60 + c * 30, 0], [60 + c * 44, 30], [60 + c * 52, 58], [60 + c * 36, 70], [60 + c * 10, 66]], '#1a1a1a'); d.poly([[60 + c * 46, 70], [60 + c * 60, 64], [60 + c * 60, 110], [60 + c * 44, 100], [60 + c * 36, 84]], '#3a2414'); }
  ajouter('Wolverine', d, yeux(23, 50, 14, 9, 1, '#ffffff', '#ffffff', '#1a1a1a', '#1a1a1a'), bouche(92, 22, 2, '#3a2414', '#6a1a20', '#ffffff', '#c05060'), 1, '#f2c21c', '#1a1a1a');

  // Cyclope : masque bleu, visiere rouge sur monture doree
  d = dessin('#e0a878').rect(0, 0, 120, 74, '#1f3c8c').poly([[0, 74], [26, 74], [36, 64], [84, 64], [94, 74], [120, 74], [120, 66], [0, 66]], '#1f3c8c');
  d.rect(4, 36, 112, 26, '#e8b830', 12).rect(10, 40, 100, 18, '#7a0a10', 9);
  ajouter('Cyclope', d, tpl(yeux(22, 49, 24, 8, 4, '#7a0a10', '#ff3a2a', '#7a0a10', '#7a0a10', { lueur: 1 }), 'Robot', { forme: 'rectangle', proportion: 0.32, arrondi: 60, couleur: '#ff3a2a', halo: 24, ecran: '#7a0a10', regard: 0 }), bouche(92, 18, 0, '#5a2a20', '#7a1838', '#ffffff', '#ff7088'), 0, '#1f3c8c', '#e8b830');

  // Deadpool, en pixel art : cagoule rouge jusqu'au bord de l'ecran, cousue au milieu, grandes taches noires en goutte.
  // Les taches sont ouvertes et les paupieres noires comme elles : seule la forme du blanc donne l'expression.
  {
    const P = { s: '#7e0f16', S: '#971419', t: '#b21a22', u: '#dc3a3e', v: '#ff8a84', k: '#0c0c10' };
    const TACHE = [[40, 30], [30, 32], [14, 42], [6, 50], [6, 63], [12, 70], [18, 76], [26, 77], [36, 70], [43, 62], [46, 52], [46, 40]];      // [ecart au milieu, hauteur]
    const dedans = (p, x, y) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };
    const cases = [];
    for (let j = 0; j < 48; j++) for (let i = 0; i < 48; i++) {
      const x = (i + .5) * 2.5 - 60, y = (j + .5) * 2.5, R = Math.hypot(x + 6, y - 54); let c = R > 62 ? 's' : R > 52 ? 'S' : 't';      // rond, eclaire d'en haut a gauche
      if (Math.abs(x) < 2.5 && (y < 34 || y > 78)) c = 's';                                                     // couture du milieu
      if (i >= 11 && i <= 16 && j >= 5 && j <= 7) c = i <= 13 && j === 6 ? 'v' : 'u';                           // reflet
      if (dedans(TACHE, Math.abs(x), y)) c = 'k';
      cases.push([i, j, c]);
    }
    d = dessin(P.t); const poser = garde => { for (const [i, j, c] of cases) if (garde(c)) d.rect(i * 2.5, j * 2.5, 2.45, 2.45, P[c]); };
    poser(() => true); d.sur(); poser(c => c !== 'k');
    ajouter('Deadpool', d, yeux(27, 54, 14, 11, 1, '#ffffff', '#ffffff', P.k, P.k), null, 0, '#b21a22', '#111111');
    L.at(-1).grain = 4;                                // le blanc en gros pixels, comme le dessin
  }
}

// 0.10 : trente-cinq personnages originaux de plus, avec les nouveaux yeux et les nouvelles bouches.
// « humeurs » : d'autres yeux quand l'humeur change (docs/yeux-calques.md).
{
  const tpl = (l, tpl, reglages = {}, humeurs) => l.map(o => ({ ...o, modele: { tpl, reglages }, ...(humeurs ? { humeurs: Object.fromEntries(Object.entries(humeurs).map(([k, m]) => [k, typeof m === 'string' ? { tpl: m, reglages: {} } : m])) } : {}) }));
  const cotes = f => { for (const c of [-1, 1]) f(c); };

  d = dessin('#f7f4ec').taches(6, '#efeade', 8).ell(4, 8, 24, 22, '#26222b').ell(116, 8, 24, 22, '#26222b').ell(16, 82, 9, 5, '#ffd0d6').ell(104, 82, 9, 5, '#ffd0d6');
  d.sur().ell(60, 73, 7.5, 5, '#26222b').ell(57.5, 71.4, 2.4, 1.2, '#6a6474').rect(59.2, 77, 1.6, 6, '#26222b');
  ajouter('Bambou', d, tpl(yeux(23, 49, 14, 14, 9, '#ffffff', '#7a4a26', '#26222b', '#26222b'), 'Panda', { tache: 104 }, { dodo: { tpl: 'Endormi', reglages: { iris: '#26222b', lettre: '#8b86a0' } } }), bouche(90, 17, 6, '#26222b', '#8c2a44', '#ffffff', '#ff8898'), 8, '#f7f4ec', '#26222b');

  d = dessin('#e9c08a').ell(14, 34, 34, 44, '#8a5530').ell(60, 96, 38, 34, '#fbeed8').ell(60, 10, 11, 40, '#fbeed8');
  d.sur().ell(60, 69, 12, 8, '#2a1a18').ell(56, 66, 4, 2, '#7a5a58').rect(59.2, 76, 1.6, 9, '#2a1a18');
  for (const [x, y] of [[40, 84], [35, 90], [43, 92], [80, 84], [85, 90], [77, 92]]) d.ell(x, y, 1.1, 1.1, '#a07850');
  ajouter('Croquette', d, tpl(yeux(25, 45, 15, 15, 11, '#ffffff', '#5a3418', '#d2a56c', '#2a1a18'), 'Kawaii', { joues: 'rien', iris: '#2a1812', iris2: '#8a5530' }, { content: 'Rieur', surpris: 'Émerveillé', dodo: 'Endormi' }), bouche(89, 19, 9, '#2a1a18', '#7a1838', '#ffffff', '#ff7a90'), 9, '#e9c08a', '#8a5530');

  d = dessin('#6cc04a').taches(9, '#62b442', 6).ell(60, 104, 52, 30, '#d8eeae').ell(18, 74, 6, 4, '#4f9c36').ell(102, 72, 5, 3.4, '#4f9c36').ell(60, 14, 7, 4, '#4f9c36').ell(56, 68, 1.4, 1, '#2f6a22').ell(64, 68, 1.4, 1, '#2f6a22');
  ajouter('Coasse', d, tpl(yeux(28, 42, 20, 20, 13, '#ffc53d', '#15180c', '#8fd070', '#234a18'), 'Grenouille'), bouche(86, 42, 0, '#234a18', '#8a2440', '#ffffff', '#ff7088'), 10, '#6cc04a', '#d8eeae');

  d = dessin('#7a5638').taches(12, '#6e4c30', 5).ell(60, 104, 40, 28, '#d9b88a');
  for (let j = 0; j < 3; j++) for (let i = 0; i < 5 - j; i++) d.ligne([[36 + j * 6 + i * 12 - 4, 98 + j * 8], [36 + j * 6 + i * 12, 102 + j * 8], [36 + j * 6 + i * 12 + 4, 98 + j * 8]], 1.8, '#a87c4c');
  cotes(c => d.poly([[60 + c * 8, 26], [60 + c * 34, 2], [60 + c * 54, 0], [60 + c * 44, 26]], '#5a3c24'));
  ajouter('Hulotte', d, tpl(yeux(25, 52, 17, 17, 9, '#ff9a1f', '#1c120a', '#a8805a', '#1c120a'), 'Hibou', {}, { fache: { tpl: 'Hibou', reglages: { iris: '#ff4a1f' } } }), bouche(80, 11, 7, '#1c120a', '#5a1a20', '#f0a030', '#5a1a20'), 11, '#7a5638', '#d9b88a');

  d = dessin('#e2a578').taches(6, '#d99a6c', 7).rect(0, 0, 120, 23, '#b9222e').rect(0, 21, 120, 4, '#8a1420').ell(22, 74, 9, 6, '#ee8c74').ell(98, 74, 9, 6, '#ee8c74');
  for (const [x, y] of [[14, 14], [34, 9], [56, 14], [78, 8], [100, 14]]) d.ell(x, y, 3, 3, '#fbeed8');
  d.sur().ell(60, 69, 8, 6.5, '#c97a56').ell(60, 68, 7, 5.5, '#efae84');
  ajouter('Bigorneau', d, tpl(yeux(25, 48, 16, 15, 9, '#fffaf0', '#2f8f8a', '#c98d62', '#2a1710'), 'Pirate'), bouche(86, 30, 26, '#3a1a10', '#7a1838', '#5a3018', '#ff7088'), 19, '#e2a578', '#33262e');

  d = dessin('#e6ecfa').ell(38, 20, 60, 44, '#f4f7ff').ell(12, 86, 9, 6, '#cbb8ee').ell(108, 86, 9, 6, '#cbb8ee'); for (let i = 0; i < 5; i++) d.ell(12 + i * 24, 121, 11, 7, '#c4cfe8');
  ajouter('Drapinou', d, tpl(yeux(22, 48, 12, 16, 8, '#1b1730', '#9fe8ff', '#e6ecfa', '#1b1730'), 'Fantôme', {}, { dodo: { tpl: 'Endormi', reglages: { iris: '#1b1730', lettre: '#8f9ac8', cils: 0 } } }), bouche(88, 16, 11, '#1b1730', '#1b1730', '#ffffff', '#5a4a8a'), 12, '#e6ecfa', '#9fb4e8');

  d = dessin('#cfd3e4').taches(5, '#c6cadd', 8).poly([[0, 0], [120, 0], [120, 30], [96, 20], [78, 22], [60, 38], [42, 22], [24, 20], [0, 30]], '#1a1622').ell(20, 78, 10, 6, '#b8a6c8').ell(100, 78, 10, 6, '#b8a6c8');
  ajouter('Vladou', d, tpl(yeux(23, 54, 15, 13, 8, '#fff4f4', '#c81e34', '#a9a4c4', '#1a1622'), 'Réaliste', { proportion: .85, blanc: '#fff4f4', iris: '#c81e34', contour: '#1a1622', paupiere: '#a9a4c4', tailleIris: 48 }, { content: 'Hypnotisé' }), bouche(88, 27, 21, '#1a1622', '#6a1024', '#ffffff', '#d84a60'), 16, '#cfd3e4', '#2a2034');

  d = dessin('#7f9a4a').taches(14, '#748e42', 5).ell(16, 88, 6, 5, '#5f7834').ell(100, 22, 5, 4, '#5f7834').ell(108, 80, 4, 3, '#5f7834');
  d.sur().poly([[10, 28], [54, 37], [54, 45], [8, 38]], '#4c5f28').poly([[110, 28], [66, 37], [66, 45], [112, 38]], '#4c5f28').ell(60, 68, 11, 7.5, '#64803a').ell(56, 70, 2.2, 1.8, '#3a4a1c').ell(64, 70, 2.2, 1.8, '#3a4a1c');
  ajouter('Grumdur', d, yeux(25, 50, 14, 12, 6, '#ffeeb0', '#b8341c', '#64803a', '#2c3814'), bouche(92, 33, 22, '#2c3814', '#5a1a1c', '#fff4d8', '#c0505a'), 0, '#7f9a4a', '#5f7834');

  d = dessin('#ffd9c4').taches(4, '#ffe0ce', 9).ell(18, 74, 11, 8, '#ffb0ac').ell(102, 74, 11, 8, '#ffb0ac').ligne([[60, 0], [58, 10], [64, 16], [70, 11], [64, 7]], 3, '#a8683c');
  ajouter('Babou', d, tpl(yeux(24, 50, 14, 14, 10, '#ffffff', '#5a8ad0', '#ffc6ac', '#5a3428'), 'Kawaii', { joues: 'rien', iris: '#3a2a4a', iris2: '#7a9ae0' }, { fache: 'En larmes', dodo: 'Endormi' }), bouche(85, 18, 28, '#3a5a8a', '#8fd0f4', '#ffd23e', '#8fd0f4'), 5, '#ffd9c4', '#8fd0f4');

  d = dessin('#26343c').rect(8, 22, 104, 58, '#3c4e58', 16).rect(11, 25, 98, 52, '#1a262c', 14).rect(24, 86, 72, 22, '#3c4e58', 7).rect(26, 88, 68, 18, '#101a1e', 6);
  for (const [x, y] of [[14, 14], [106, 14], [12, 104], [108, 104]]) d.ell(x, y, 3.4, 3.4, '#5c7480').rect(x - 2.6, y - .6, 5.2, 1.2, '#26343c');
  ajouter('Sonar', d, tpl(yeux(24, 51, 18, 18, 8, '#4dff88', '#0a1a12', '#3c4e58', '#101a1e', { lueur: 1 }), 'Radar', {}, { fache: 'Viseur' }), bouche(97, 27, 5, '#4dff88', '#101a1e', '#101a1e', '#101a1e', 1), 3, '#5c7480', '#4dff88');

  d = dessin('#ef3f52').poly([[0, 0], [120, 0], [120, 10], [104, 24], [92, 12], [76, 26], [60, 12], [44, 26], [28, 12], [16, 24], [0, 10]], '#4fae46').poly([[0, 0], [120, 0], [120, 4], [104, 15], [92, 6], [76, 16], [60, 6], [44, 16], [28, 6], [16, 15], [0, 4]], '#6cc85c');
  for (const [x, y] of [[10, 40], [60, 36], [110, 40], [8, 68], [60, 66], [112, 68], [20, 92], [100, 92], [42, 108], [78, 108]]) d.ell(x, y, 1.6, 2.6, '#ffe08a');
  ajouter('Fraisie', d, tpl(yeux(24, 54, 14, 15, 10, '#ffffff', '#3a1420', '#e0384a', '#3a1420'), 'Kawaii', { iris: '#3a1420', joue: '#ff9aa8' }, { content: 'Amoureux', dodo: 'Endormi' }), bouche(82, 15, 25, '#3a1420', '#8a1430', '#ffffff', '#ffb0b8'), 13, '#ef3f52', '#4fae46');

  d = dessin('#34141a').ell(60, 130, 86, 62, '#4e1a1c').ell(60, 136, 74, 46, '#74241c'); for (const [x, y, r] of [[14, 60, 1.6], [104, 54, 1.8], [22, 24, 1.3], [92, 18, 1.5], [60, 14, 1.2], [110, 84, 1.3], [8, 88, 1.4]]) d.ell(x, y, r, r * 1.4, '#ffb03a');
  ajouter('Braisou', d, tpl(yeux(24, 50, 18, 20, 9, '#ff8a2a', '#3a0c08', '#5a1a1c', '#5a1a1c', { lueur: 1 }), 'Brasier'), bouche(92, 32, 18, '#ff8a2a', '#3a0c08', '#ffd23e', '#3a0c08'), 6, '#4e1a1c', '#ff8a2a');

  d = dessin('#4f3d66').taches(22, '#5a4674', 4).taches(14, '#46365a', 4, 31).ell(60, 110, 34, 20, '#6a5488');
  ajouter('Mygalette', d, tpl(yeux(21, 60, 16, 16, 11, '#1a1020', '#8a3a6a', '#5e4a78', '#2a1c38'), 'Araignée'), bouche(94, 15, 21, '#1f1430', '#5a1a40', '#ffffff', '#d06a9a'), 28, '#4f3d66', '#d06a9a');

  d = dessin('#171336').ell(96, 26, 20, 16, '#221b4c').ell(18, 92, 22, 16, '#221b4c'); for (const [x, y, r] of [[14, 22, 1.2], [36, 12, .9], [60, 24, 1.3], [84, 8, 1], [108, 40, 1.2], [8, 58, 1], [112, 78, 1.4], [30, 108, 1], [92, 104, 1.2], [60, 76, .9]]) d.ell(x, y, r, r, '#fff6d0');
  ajouter('Cosmo', d, tpl(yeux(25, 50, 18, 16, 10, '#ff9d5c', '#3a1f4e', '#2a2454', '#5a2f6e'), 'Planète', {}, { surpris: 'Galaxie' }), bouche(90, 25, 10, '#ffe2a8', '#5a2f6e', '#ffffff', '#5a2f6e'), 14, '#171336', '#ff9d5c');

  // un habitant pour chaque nouvelle coque
  const etoiles = (l, c) => l.forEach(([x, y, r]) => d.ell(x, y, r, r, c));
  d = dessin('#9aa4ae').rect(0, 0, 120, 26, '#7d8791').rect(0, 24, 120, 3, '#5c656e').rect(57, 0, 6, 27, '#b8c1ca').rect(0, 78, 120, 42, '#7d8791').rect(0, 77, 120, 3, '#5c656e').rect(6, 34, 108, 38, '#242a33', 12);
  for (const x of [10, 30, 90, 110]) d.ell(x, 13, 3, 3, '#d5dbe1').ell(x, 112, 3, 3, '#d5dbe1');
  ajouter('Gontran', d, tpl(yeux(25, 53, 17, 15, 9, '#fff6d8', '#3a78c0', '#242a33', '#12161c'), 'Cartoon', {}, { fache: 'Furieux', content: 'Complice' }), bouche(95, 30, 15, '#2a3038', '#2a3038', '#e8edf2', '#2a3038'), 18, '#9aa4ae', '#d8202a');

  d = dessin('#8fbf5a').taches(8, '#84b24f', 6).poly([[0, 0], [120, 0], [120, 16], [98, 10], [60, 18], [22, 10], [0, 16]], '#3d2a5e').ligne([[6, 12], [2, 40], [10, 62], [4, 86]], 9, '#d0682e').ligne([[114, 12], [118, 40], [110, 62], [116, 86]], 9, '#d0682e').ell(26, 80, 9, 5, '#a9d678').ell(94, 80, 9, 5, '#a9d678');
  d.sur().poly([[54, 58], [66, 58], [71, 74], [60, 79], [52, 73]], '#78a648').ell(66, 70, 3, 2.6, '#5c8436').ell(66, 69, 1.2, 1, '#c5e49a');
  ajouter('Grimaude', d, tpl(yeux(25, 48, 15, 15, 8, '#fff7c8', '#8a3ac0', '#78a648', '#26381a'), 'Réaliste', { iris: '#8a3ac0', contour: '#26381a', paupiere: '#78a648' }, { content: 'Complice', surpris: 'Hypnotisé', fache: 'Brasier' }), bouche(92, 32, 27, '#26381a', '#4e1a3c', '#fff4d0', '#c0508a'), 20, '#8fbf5a', '#4b2f7a');

  d = dessin('#3f9e6a').ell(60, 108, 46, 32, '#e9d48a'); for (let i = 0; i < 4; i++) d.ligne([[28 + i * 2, 88 + i * 9], [60, 92 + i * 9], [92 - i * 2, 88 + i * 9]], 1.6, '#cdb468'); for (let j = 0; j < 3; j++) for (let i = 0; i < 6 - j; i++) d.ligne([[20 + j * 8 + i * 16 - 5, 6 + j * 8], [20 + j * 8 + i * 16, 10 + j * 8], [20 + j * 8 + i * 16 + 5, 6 + j * 8]], 1.8, '#318455');
  d.ell(52, 74, 2.6, 2, '#1f5a3a').ell(68, 74, 2.6, 2, '#1f5a3a');
  ajouter('Tisonnin', d, tpl(yeux(26, 46, 19, 18, 10, '#ffd23e', '#1a2a14', '#318455', '#143a26'), 'Dragon', {}, { fache: 'Brasier', dodo: 'Endormi' }), bouche(92, 36, 2, '#143a26', '#8a1c24', '#fffbe8', '#ff8a4a'), 21, '#3f9e6a', '#f0a030');

  d = dessin('#e9e2ee').ell(60, 92, 34, 26, '#ffffff').ell(16, 78, 10, 7, '#f8c2d2').ell(104, 78, 10, 7, '#f8c2d2').ell(60, 6, 14, 12, '#ffffff');
  d.sur().poly([[53, 66], [67, 66], [60, 74]], '#ee7a9a').ell(56, 67, 4, 2.6, '#ee7a9a').ell(64, 67, 4, 2.6, '#ee7a9a'); for (const c of [-1, 1]) for (const [a, b] of [[74, 70], [79, 80]]) d.trait(60 + c * 26, a, 60 + c * 52, b, 1.2, '#b9adc4');
  ajouter('Capucin', d, tpl(yeux(25, 47, 15, 17, 12, '#ffffff', '#c0486e', '#d4c8de', '#4a3450'), 'Kawaii', { joues: 'rien', iris: '#6a2a4a', iris2: '#e07aa0' }, { content: 'Rieur', surpris: 'Émerveillé', dodo: 'Endormi' }), bouche(84, 18, 16, '#4a3450', '#8c2a4c', '#ffffff', '#ff9ab0'), 22, '#e9e2ee', '#f3a5bd');

  d = dessin('#f08030').ell(10, 104, 46, 42, '#fbf3e6').ell(110, 104, 46, 42, '#fbf3e6').ell(60, 112, 30, 22, '#fbf3e6').poly([[40, 0], [80, 0], [68, 40], [60, 62], [52, 40]], '#f79a52');
  d.sur().ell(60, 72, 7.5, 5.5, '#2a1712').ell(57.4, 70, 2.4, 1.3, '#7a5a50').rect(59.2, 76, 1.6, 6, '#2a1712');
  ajouter('Filou', d, tpl(yeux(26, 47, 16, 14, 9, '#fffaf0', '#3f9a5a', '#d06a22', '#2a1712'), 'Chat', {}, { content: 'Complice', fache: 'Sceptique' }), bouche(88, 28, 20, '#2a1712', '#8a1c34', '#ffffff', '#ff7a88'), 23, '#f08030', '#c05a1c');

  d = dessin('#f0b850').taches(6, '#eaae42', 7).ell(60, 94, 34, 24, '#fbe6b8'); for (let i = 0; i < 11; i++) d.poly([[i * 12 - 7, 0], [i * 12 + 7, 0], [i * 12, 13 - (i % 2) * 5]], '#9a5320');
  d.sur().poly([[50, 66], [70, 66], [60, 77]], '#7a3a24').ell(60, 67, 10, 4, '#7a3a24').rect(59.2, 75, 1.6, 8, '#7a3a24'); for (const [x, y] of [[38, 82], [34, 88], [42, 90], [82, 82], [86, 88], [78, 90]]) d.ell(x, y, 1.2, 1.2, '#a8743a');
  ajouter('Gaspard', d, tpl(yeux(25, 47, 15, 14, 9, '#fffdf4', '#b0701c', '#dca03c', '#3a1f10'), 'Réaliste', { iris: '#b0701c', contour: '#3a1f10', paupiere: '#dca03c' }, { dodo: 'Endormi', fache: 'Furieux' }), bouche(89, 28, 2, '#3a1f10', '#8a2030', '#ffffff', '#ff7f80'), 24, '#f0b850', '#9a5320');

  d = dessin('#2c3a56').ell(36, 60, 32, 44, '#f6f8fc').ell(84, 60, 32, 44, '#f6f8fc').ell(60, 100, 46, 34, '#f6f8fc').ell(18, 76, 9, 6, '#ffc9c0').ell(102, 76, 9, 6, '#ffc9c0').poly([[46, 0], [74, 0], [60, 40]], '#2c3a56');
  ajouter('Igloo', d, tpl(yeux(23, 50, 13, 15, 10, '#ffffff', '#1c2434', '#f6f8fc', '#1c2434'), 'Kawaii', { joues: 'rien', iris: '#1c2434', iris2: '#5a7ab0' }, { content: 'Rieur', surpris: 'Émerveillé', fache: 'En larmes', dodo: 'Endormi' }), bouche(74, 17, 7, '#8a4a10', '#8a2a20', '#f39a2c', '#ff8890'), 25, '#2c3a56', '#f39a2c');

  d = dessin('#6f8fa8').ell(60, 112, 66, 44, '#e6eef4').taches(6, '#6584a0', 6).ell(54, 68, 2, 1.4, '#33485a').ell(66, 68, 2, 1.4, '#33485a'); for (const c of [-1, 1]) for (let i = 0; i < 3; i++) d.ligne([[60 + c * (50 - i * 1), 76 + i * 7], [60 + c * (43 - i), 80 + i * 7]], 2, '#4a667e');
  ajouter('Quenotte', d, tpl(yeux(28, 45, 14, 14, 9, '#ffffff', '#14202a', '#5a7a94', '#1c2c3a'), 'Cartoon', {}, { fache: 'Furieux', surpris: 'K.O.', content: 'Rieur' }), bouche(90, 44, 18, '#1c2c3a', '#8a1c34', '#ffffff', '#ff7a88'), 26, '#6f8fa8', '#3d5a72');

  d = dessin('#ffcf33').rect(0, 0, 120, 14, '#2a2030').rect(0, 98, 120, 12, '#2a2030').ell(60, 60, 56, 40, '#ffe07a').ell(16, 74, 9, 6, '#ff9f6a').ell(104, 74, 9, 6, '#ff9f6a');
  ajouter('Butine', d, tpl(yeux(25, 50, 17, 20, 12, '#ffffff', '#2a2030', '#f0bc20', '#2a2030'), 'Kawaii', { joues: 'rien', iris: '#2a2030', iris2: '#8a6a30' }, { fache: 'Insecte', content: 'Rieur', surpris: 'Étourdi', dodo: 'Endormi' }), bouche(84, 20, 0, '#2a2030', '#8a2030', '#ffffff', '#ff8088'), 27, '#ffcf33', '#2a2030');

  d = dessin('#fbeff6').ell(20, 0, 26, 22, '#d58be8').ell(50, -2, 22, 18, '#8fc8f4').ell(80, 0, 22, 20, '#ffb3d0').ell(106, 4, 20, 22, '#ffe08a').ell(60, 104, 32, 22, '#ffdbe8').ell(52, 78, 2, 1.6, '#c98ab0').ell(68, 78, 2, 1.6, '#c98ab0'); etoiles([[14, 60, 1.6], [106, 62, 1.6], [12, 92, 1.3], [108, 94, 1.3], [60, 32, 1.4]], '#d58be8');
  ajouter('Paillette', d, tpl(yeux(25, 52, 15, 18, 12, '#ffffff', '#8a5ae0', '#f0d6ea', '#4a2a6a'), 'Kawaii', { iris: '#5a2a9a', iris2: '#c09aff', joue: '#ffb3d0' }, { content: 'Amoureux', surpris: 'Émerveillé', fache: 'En larmes', dodo: 'Endormi' }), bouche(91, 20, 0, '#4a2a6a', '#a03a6a', '#ffffff', '#ff9ac0'), 29, '#fbeff6', '#d58be8');

  d = dessin('#6fb36a').taches(10, '#62a45e', 6).ell(60, 104, 44, 28, '#d9eaa8').ell(20, 20, 8, 5, '#e8703a').ell(100, 24, 7, 4.4, '#e8703a').ell(60, 12, 9, 5, '#e8703a').ell(53, 72, 2.4, 1.8, '#33623a').ell(67, 72, 2.4, 1.8, '#33623a');
  ajouter('Raptou', d, tpl(yeux(27, 46, 17, 17, 10, '#fff8d8', '#e0641c', '#5a9a56', '#1f3f24'), 'Caméléon', {}, { content: 'Rieur', dodo: 'Endormi' }), bouche(90, 40, 19, '#1f3f24', '#8a2030', '#ffffff', '#ff8a80'), 30, '#6fb36a', '#e8703a');

  d = dessin('#9be07a').ell(60, 20, 50, 30, '#aeea90').taches(5, '#8ad268', 5).ell(56, 76, 1.5, 2.2, '#4a8a3a').ell(64, 76, 1.5, 2.2, '#4a8a3a');
  ajouter('Zibulon', d, tpl(yeux(26, 48, 19, 23, 15, '#1c1030', '#6a4ad0', '#7ec85e', '#24401c'), 'Galaxie', {}, { fache: 'Viseur', surpris: 'Hypnotisé', dodo: 'Endormi' }), bouche(91, 14, 11, '#24401c', '#3a1a5a', '#ffffff', '#a07af0'), 31, '#9be07a', '#6a4ad0');

  d = dessin('#eef1f6').rect(9, 14, 102, 78, '#c4ccd8', 34).rect(13, 18, 94, 70, '#16264a', 30); etoiles([[28, 30, 1.2], [94, 34, 1.4], [60, 26, 1], [22, 66, 1], [100, 70, 1.1], [84, 80, 1]], '#fff6d0'); d.poly([[24, 28], [36, 21], [22, 52], [18, 44]], '#3a558a').rect(46, 100, 28, 12, '#ee7a30', 4).ell(32, 106, 3.4, 3.4, '#3a9be0').ell(88, 106, 3.4, 3.4, '#ee4438');
  ajouter('Orbite', d, tpl(yeux(22, 47, 13, 14, 9, '#ffffff', '#3a9be0', '#16264a', '#0c1630'), 'Cartoon', {}, { surpris: 'Galaxie', content: 'Rieur', dodo: 'Endormi' }), bouche(73, 22, 0, '#ffe2c0', '#8a2030', '#ffffff', '#ff8088'), 32, '#eef1f6', '#ee7a30');

  d = dessin('#f6e6cc').rect(0, 0, 120, 14, '#e0393e').ell(60, 14, 66, 8, '#e0393e').ell(20, 6, 9, 6, '#fbf6ea').ell(60, 9, 11, 7, '#fbf6ea').ell(100, 6, 9, 6, '#fbf6ea').ell(18, 78, 10, 7, '#f7b7a4').ell(102, 78, 10, 7, '#f7b7a4'); for (const x of [14, 30, 46, 62, 78, 94, 110]) d.trait(x, 106, x, 120, 1.6, '#dcc7a4');
  ajouter('Girolle', d, tpl(yeux(23, 52, 12, 16, 10, '#ffffff', '#4a2a1c', '#e8d4b4', '#4a2a1c'), 'Kawaii', { joues: 'rien', iris: '#3a1f14', iris2: '#a06a40' }, { content: 'Rieur', surpris: 'Étourdi', dodo: 'Endormi' }), bouche(85, 18, 11, '#4a2a1c', '#8a2434', '#ffffff', '#ff8890'), 33, '#f6e6cc', '#e0393e');

  d = dessin('#4fa35a'); for (const x of [8, 30, 52, 74, 96, 116]) d.rect(x, 0, 6, 120, '#459450', 3); for (const [x, y] of [[20, 14], [42, 22], [64, 10], [86, 20], [108, 12], [6, 40], [114, 44], [8, 76], [112, 80], [22, 100], [98, 102], [60, 110]]) d.trait(x - 3, y, x + 3, y, 1.2, '#e4f4c8').trait(x, y - 3, x, y + 3, 1.2, '#e4f4c8');
  ajouter('Piko', d, tpl(yeux(24, 52, 15, 14, 9, '#ffffff', '#2a1c10', '#3f8a4a', '#173a1e'), 'Cartoon', {}, { content: 'Lunettes', fache: 'Furieux', dodo: 'Endormi' }), bouche(86, 32, 8, '#173a1e', '#7a1c30', '#2a1c10', '#ff8080'), 34, '#4fa35a', '#e8743c');

  d = dessin('#f2b632'); for (let i = -6; i < 13; i++) d.trait(i * 20, 0, i * 20 + 60, 120, 1.8, '#d9962a').trait(i * 20 + 60, 0, i * 20, 120, 1.8, '#d9962a'); d.poly([[0, 0], [120, 0], [104, 16], [92, 6], [76, 20], [60, 6], [44, 20], [28, 6], [16, 16]], '#3f9a4a');
  ajouter('Ananou', d, tpl(yeux(25, 52, 20, 17, 8, '#ffffff', '#2a1c10', '#e8a828', '#5a3410'), 'Lunettes', {}, { content: 'Rieur', dodo: 'Endormi' }), bouche(90, 30, 19, '#5a3410', '#8a2030', '#ffffff', '#ff8080'), 35, '#f2b632', '#3f9a4a');

  d = dessin('#c79be0').taches(6, '#bd8fd8', 8).ell(18, 76, 10, 7, '#eaa6d0').ell(102, 76, 10, 7, '#eaa6d0').rect(0, 0, 120, 10, '#f2c230').rect(0, 9, 120, 3, '#c99a1c'); for (const [x, c] of [[14, '#e0393e'], [37, '#3a9be0'], [60, '#e0393e'], [83, '#3a9be0'], [106, '#e0393e']]) d.ell(x, 5, 4, 3, c);
  ajouter('Majesté', d, tpl(yeux(24, 48, 14, 14, 9, '#ffffff', '#5a2a8a', '#b283cc', '#3a1c50'), 'Réaliste', { iris: '#5a2a8a', contour: '#3a1c50', paupiere: '#b283cc', cils: 60 }, { content: 'Riche', fache: 'Sceptique', dodo: 'Endormi' }), bouche(86, 28, 8, '#3a1c50', '#7a1838', '#f4f1ea', '#ff7a9a'), 36, '#c79be0', '#f2c230');

  d = dessin('#d9935a').ell(20, 0, 30, 24, '#fdf6f0').ell(60, 0, 32, 28, '#fdf6f0').ell(100, 0, 30, 24, '#fdf6f0').ell(18, 76, 10, 7, '#f0a08a').ell(102, 76, 10, 7, '#f0a08a'); for (const [x, y, c] of [[14, 10, '#ff7aa8'], [34, 6, '#5cc8f0'], [52, 14, '#ffd23e'], [72, 8, '#7ad06a'], [92, 12, '#ff7aa8'], [108, 6, '#5cc8f0']]) d.trait(x, y, x + 5, y + 3, 2.6, c); for (const x of [10, 26, 42, 58, 74, 90, 106]) d.trait(x, 106, x + 1, 120, 2, '#b8743e');
  ajouter('Muffinet', d, tpl(yeux(24, 51, 14, 16, 11, '#ffffff', '#5a2a18', '#c98048', '#4a2012'), 'Kawaii', { joues: 'rien', iris: '#4a2012', iris2: '#c07a4a' }, { content: 'Amoureux', surpris: 'Émerveillé', dodo: 'Endormi' }), bouche(86, 20, 9, '#4a2012', '#8a2434', '#ffffff', '#ff7a98'), 37, '#b8743e', '#e8334a');

  d = dessin('#e2607a').taches(7, '#d8546e', 7).ell(18, 18, 9, 7, '#ffc2c0').ell(98, 14, 11, 8, '#ffc2c0').ell(58, 8, 6, 4.6, '#ffc2c0').ell(110, 40, 5, 4, '#ffc2c0').ell(8, 46, 4, 3.4, '#ffc2c0'); for (let i = 0; i < 6; i++) d.ell(10 + i * 20, 116, 6, 5, '#ffc2c0').ell(10 + i * 20, 116, 3, 2.4, '#d8546e');
  ajouter('Octave', d, tpl(yeux(27, 50, 18, 18, 10, '#fffaf0', '#3a1428', '#cc4a66', '#4a1428'), 'Grenouille', {}, { surpris: 'Étourdi', content: 'Rieur', dodo: 'Endormi' }), bouche(88, 20, 11, '#4a1428', '#7a1838', '#ffffff', '#ff9aa8'), 38, '#e2607a', '#ffc2c0');

  d = dessin('#8fb86a').taches(8, '#84ac60', 6).poly([[0, 0], [120, 0], [120, 22], [108, 14], [98, 26], [84, 14], [72, 24], [58, 14], [46, 26], [34, 14], [20, 24], [8, 14], [0, 22]], '#2a2430').rect(20, 32, 82, 6, '#789e56', 3).ligne([[92, 62], [104, 84]], 2, '#3f5a2c'); for (const [x, y] of [[94, 66], [98, 73], [102, 80]]) d.trait(x - 5, y + 3, x + 5, y - 3, 1.8, '#3f5a2c');
  ajouter('Ampère', d, tpl(yeux(25, 52, 15, 13, 6, '#fff8d0', '#3a4a1c', '#789e56', '#24301a'), 'Fatigué', {}, { surpris: 'K.O.', content: 'Cartoon', fache: 'Furieux' }), bouche(90, 34, 14, '#24301a', '#24301a', '#24301a', '#24301a'), 39, '#8fb86a', '#2a2430');

  // Pixou, en pixel art : une console de poche sur une grille de 30 x 30 carres de 8 pixels
  d = dessin('#1c1738'); const P = { a: '#3a2f6e', b: '#4a3d8a', c: '#5e4fa8', e: '#1c1738', r: '#ff3b5c', j: '#ffd23e' };
  for (let y = 0; y < 30; y++) for (let x = 0; x < 30; x++) { const ec = x >= 3 && x < 27 && y >= 5 && y < 25, b = x >= 2 && x < 28 && y >= 4 && y < 26; d.rect(x * 4, y * 4, 3.9, 3.9, P[ec ? 'e' : b ? 'c' : (x + y) % 2 ? 'a' : 'b']); }
  for (const [x, y, k] of [[12, 27, 'r'], [14, 27, 'j'], [16, 27, 'r'], [13, 1, 'j'], [14, 1, 'j'], [15, 1, 'j'], [16, 1, 'j']]) d.rect(x * 4, y * 4, 3.9, 3.9, P[k]);
  ajouter('Pixou', d, tpl(yeux(21, 48, 14, 13, 1, '#4ad8ff', '#4ad8ff', P.e, P.e, { lueur: 1 }), 'Arcade', { iris: '#4ad8ff' }, { content: { tpl: 'Arcade', reglages: { forme: 'coeur' } }, fache: { tpl: 'Arcade', reglages: { forme: 'envahisseur', iris: '#ff5a3c' } }, surpris: { tpl: 'Arcade', reglages: { forme: 'envahisseur' } } }), bouche(80, 25, 23, '#4ad8ff', '#0e2a4a', '#ffffff', '#ff5c7a'), 15, '#3a2f6e', '#4ad8ff');
  L.at(-1).grain = 4;
}

// categories de la galerie (liste dans public/app.js)
const TAGS = {"Mokto": ["Monstres", "Mignons"], "Boulon": ["Robots"], "Potiron": ["Fêtes"], "Cyclopin": ["Monstres"], "Moustique": ["Animaux", "Mignons"], "Flocon": ["Fêtes"], "Bandelette": ["Monstres", "Fêtes"], "Rocaille": ["Monstres"], "Papi Noël": ["Fêtes"], "Ferraille": ["Robots", "Pixel art"], "Wall-E": ["Robots", "Pop culture"], "EVE": ["Robots", "Pop culture"], "Bender": ["Robots", "Pop culture"], "Minion": ["Pop culture"], "Mike": ["Monstres", "Pop culture"], "Kirby": ["Pop culture", "Mignons"], "Totoro": ["Animaux", "Pop culture"], "Pikachu": ["Animaux", "Pop culture", "Mignons"], "Baymax": ["Robots", "Pop culture"], "Hello Kitty": ["Animaux", "Pop culture", "Mignons"], "Cookie": ["Monstres", "Pop culture"], "Grogu": ["Pop culture", "Mignons"], "Spider-Man": ["Héros", "Pop culture", "Pixel art"], "Iron Man": ["Héros", "Pop culture", "Pixel art"], "Dr Fatalis": ["Héros", "Pop culture", "Pixel art"], "Wolverine": ["Héros", "Pop culture"], "Cyclope": ["Héros", "Pop culture"], "Deadpool": ["Héros", "Pop culture", "Pixel art"], "Bambou": ["Animaux", "Mignons"], "Croquette": ["Animaux", "Mignons"], "Coasse": ["Animaux"], "Hulotte": ["Animaux"], "Bigorneau": ["Fêtes"], "Drapinou": ["Monstres", "Fêtes"], "Vladou": ["Monstres", "Fêtes"], "Grumdur": ["Monstres"], "Babou": ["Mignons"], "Sonar": ["Robots"], "Fraisie": ["Mignons"], "Braisou": ["Monstres"], "Mygalette": ["Animaux", "Monstres"], "Cosmo": ["Mignons"], "Pixou": ["Robots", "Pixel art"], "Gontran": ["Héros"], "Grimaude": ["Fêtes", "Monstres"], "Tisonnin": ["Monstres", "Animaux"], "Capucin": ["Animaux", "Mignons"], "Filou": ["Animaux"], "Gaspard": ["Animaux"], "Igloo": ["Animaux", "Mignons"], "Quenotte": ["Animaux"], "Butine": ["Animaux", "Mignons"], "Paillette": ["Animaux", "Mignons"], "Raptou": ["Animaux", "Monstres"], "Zibulon": ["Monstres"], "Orbite": ["Héros"], "Girolle": ["Mignons"], "Piko": ["Mignons"], "Ananou": ["Mignons"], "Majesté": ["Fêtes"], "Muffinet": ["Mignons"], "Octave": ["Animaux"], "Ampère": ["Monstres", "Fêtes"]};
const sortie = L.map(({ d, y, b, ...r }) => { if (d.pal.length > 32) throw r.nom; const v = F.verifier(F.fermer({ ...r, pal: d.pal, fond: d.fond, devant: d.devant, yeux: y, bouche: b })); if (!v) throw 'invalide ' + r.nom; y.forEach((o, i) => { if (o.modele) v.yeux[i].modele = o.modele; if (o.humeurs) v.yeux[i].humeurs = o.humeurs; }); if (TAGS[v.nom]) v.tags = TAGS[v.nom]; return v; });
fs.writeFileSync(ici('galerie/base.json'), '[' + sortie.map(v => JSON.stringify(v)).join(',\n') + ']\n');

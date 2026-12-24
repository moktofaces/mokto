// Des yeux faits de calques animes, decrits par des templates. Site seulement : la carte ne sait pas encore les lire.
// Un oeil est dessine dans son propre repere, en "unites" : x vers l'interieur du visage (le nez), y vers le bas.
// L'oeil droit est le miroir du gauche. Format decrit dans docs/yeux-calques.md.
const Calques = (() => {
  const N = 240, { abs, min, max, sqrt, sin, cos, floor, round, hypot, PI, random } = Math;
  const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
  const FORMES = ['rond', 'rect', 'anneau', 'etoile', 'poly', 'pixels'];
  const PROPS = ['dx', 'dy', 'rotation', 'echelle', 'sx', 'sy', 'opacite'];
  const VARS = ['haut', 'bas', 'incl', 'sourire', 'ouvert', 'large', 'pupille', 'oeil', 'gx', 'gy', 'clin', 'ferme', 'temps', 'onde', 'cote'];

  // ---- templates : un modele avec des parametres. Toute valeur peut etre "$param" ou une expression "= ..." ----
  const hex = v => '#' + v.map(x => round(cl(x, 0, 255)).toString(16).padStart(2, '0')).join('');
  const rgbDe = (v, ou) => { if (typeof v !== 'string' || !/^#[0-9a-f]{6}$/i.test(v)) throw new Error(`${ou} : une couleur comme "#ff8800"`); const n = parseInt(v.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const FONCTIONS = {
    min, max, abs, round, sqrt, cos: d => cos(d * PI / 180), sin: d => sin(d * PI / 180), borne: (v, a, b) => cl(v, a, b),
    clair: (c, t) => hex(rgbDe(c, 'clair').map(x => x + (255 - x) * t)), sombre: (c, t) => hex(rgbDe(c, 'sombre').map(x => x * (1 - t))),
    melange: (a, b, t) => { const p = rgbDe(a, 'melange'), q = rgbDe(b, 'melange'); return hex(p.map((x, i) => x + (q[i] - x) * t)); }
  };
  // une expression : nombres, 'textes', $params, + - * /, comparaisons, && || !, a ? b : c, fonctions. Pas de eval.
  function calculer(src, lire, ou) {
    const re = /\s*(\d+\.?\d*|\.\d+|\$[a-zA-Z_]\w*|[a-zA-Z_]\w*|'[^']*'|==|!=|<=|>=|&&|\|\||[-+*/()<>!?:,])/y, t = []; let m;
    while (re.lastIndex < src.length && (m = re.exec(src))) t.push(m[1]);
    if (src.slice(re.lastIndex).trim()) throw new Error(`${ou} : je ne comprends pas « ${src.slice(re.lastIndex).trim()} »`);
    let i = 0; const voir = () => t[i], prendre = x => { if (t[i] !== x) throw new Error(`${ou} : « ${x} » attendu`); i++; };
    const ternaire = () => { const c = ou_(); if (voir() !== '?') return c; i++; const a = ternaire(); prendre(':'); const b = ternaire(); return c ? a : b; };
    const ou_ = () => { let a = et(); while (voir() === '||') { i++; const b = et(); a = a || b; } return a; };
    const et = () => { let a = cmp(); while (voir() === '&&') { i++; const b = cmp(); a = a && b; } return a; };
    const cmp = () => { const a = add(), o = voir(); if (!['==', '!=', '<', '>', '<=', '>='].includes(o)) return a; i++; const b = add(); return o === '==' ? a === b : o === '!=' ? a !== b : o === '<' ? a < b : o === '>' ? a > b : o === '<=' ? a <= b : a >= b; };
    const add = () => { let a = mul(); while (voir() === '+' || voir() === '-') { const o = t[i++], b = mul(); a = o === '+' ? a + b : a - b; } return a; };
    const mul = () => { let a = un(); while (voir() === '*' || voir() === '/') { const o = t[i++], b = un(); a = o === '*' ? a * b : a / b; } return a; };
    const un = () => { if (voir() === '-') { i++; return -un(); } if (voir() === '!') { i++; return !un(); } return prim(); };
    const prim = () => {
      const x = t[i++];
      if (x === undefined) throw new Error(`${ou} : l'expression s'arrête trop tôt`);
      if (x === '(') { const v = ternaire(); prendre(')'); return v; }
      if (/^[\d.]/.test(x)) return +x;
      if (x[0] === "'") return x.slice(1, -1);
      if (x[0] === '$') return lire(x.slice(1), ou);
      if (x === 'vrai' || x === 'true') return true;
      if (x === 'faux' || x === 'false') return false;
      if (FONCTIONS[x]) { prendre('('); const a = []; if (voir() !== ')') { a.push(ternaire()); while (voir() === ',') { i++; a.push(ternaire()); } } prendre(')'); return FONCTIONS[x](...a); }
      throw new Error(`${ou} : « ${x} » inconnu. Fonctions : ${Object.keys(FONCTIONS).join(', ')}`);
    };
    const v = ternaire(); if (i < t.length) throw new Error(`${ou} : « ${t[i]} » en trop`);
    if (typeof v === 'number' && !isFinite(v)) throw new Error(`${ou} : le calcul ne donne pas un nombre (division par zéro ?)`);
    return v;
  }
  const TYPES = ['nombre', 'couleur', 'choix', 'oui'];
  function lireParams(T) {
    const l = T.params ?? []; if (!Array.isArray(l)) throw new Error('"params" : une liste de paramètres');
    return l.map((p, k) => {
      const ou = `params[${k}]`; if (!p || typeof p.id !== 'string' || !/^[a-zA-Z_]\w*$/.test(p.id)) throw new Error(ou + '.id : un nom sans espace ni accent');
      if (!TYPES.includes(p.type)) throw new Error(`${ou}.type : une de ${TYPES.join(', ')}`);
      if (p.id === 'peau' || p.id === 'i') throw new Error(ou + '.id : « peau » et « i » sont réservés');
      if (p.type === 'choix' && (!Array.isArray(p.options) || !p.options.length)) throw new Error(ou + '.options : la liste des choix');
      if (p.type === 'nombre' && !(typeof p.min === 'number' && typeof p.max === 'number' && p.min < p.max)) throw new Error(ou + ' : "min" et "max"');
      return { id: p.id, nom: String(p.nom ?? p.id), type: p.type, min: p.min, max: p.max, pas: p.pas ?? (p.type === 'nombre' ? (p.max - p.min) / 100 : undefined), options: p.options, defaut: p.defaut, groupe: p.groupe ? String(p.groupe) : '' };
    });
  }
  function valide(p, v) {
    if (p.type === 'nombre') return typeof v === 'number' && isFinite(v) ? cl(v, p.min, p.max) : undefined;
    if (p.type === 'couleur') return typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : undefined;
    if (p.type === 'choix') return p.options.includes(v) ? v : undefined;
    return typeof v === 'boolean' ? v : undefined;
  }
  // template + reglages (+ peau du visage relie) -> modele ordinaire, pour preparer(). Renvoie aussi les valeurs finales des parametres.
  function resoudre(T, reglages = {}, peau = null) {
    if (!T || typeof T !== 'object' || Array.isArray(T)) throw new Error('le template doit être un objet JSON { ... }');
    const P = lireParams(T), parId = Object.fromEntries(P.map(p => [p.id, p])), vals = {}, enCours = new Set();
    const val = (x, ou, sc) => {
      if (typeof x === 'string') { if (x[0] === '=') return calculer(x.slice(1), (n, o) => lire(n, o, sc), ou); if (/^\$[a-zA-Z_]\w*$/.test(x)) return lire(x.slice(1), ou, sc); return x; }
      if (Array.isArray(x)) {
        const r = [];
        x.forEach((o, k) => {
          const ok = `${ou}[${k}]`;
          if (o && typeof o === 'object' && !Array.isArray(o) && 'afficher' in o && !val(o.afficher, ok + '.afficher', sc)) return;
          if (o && typeof o === 'object' && !Array.isArray(o) && 'repeter' in o) {
            const n = val(o.repeter, ok + '.repeter', sc), nom = o.comme ?? 'i';
            if (typeof n !== 'number' || n < 0 || n > 32) throw new Error(ok + '.repeter : un nombre de 0 à 32');
            for (let j = 0; j < round(n); j++) { const v = val(o.faire, ok + '.faire', { ...sc, [nom]: j }); if (Array.isArray(v)) r.push(...v); else if (v !== undefined) r.push(v); }
            return;
          }
          r.push(val(o, ok, sc));
        });
        return r;
      }
      if (x && typeof x === 'object') { const r = {}; for (const [k, w] of Object.entries(x)) if (k !== 'afficher' && k !== 'params') r[k] = val(w, ou + '.' + k, sc); return r; }
      return x;
    };
    function lire(n, ou, sc = {}) {
      if (n in sc) return sc[n];
      if (n === 'peau') { if (peau) return peau; if (enCours.has(n)) throw new Error(ou + ' : « fond » ne peut pas utiliser $peau'); enCours.add(n); const v = val(T.fond ?? '#000000', 'fond'); enCours.delete(n); return v; }
      const p = parId[n]; if (!p) throw new Error(`${ou} : $${n} n'est pas un paramètre (${P.map(q => q.id).join(', ') || 'aucun'})`);
      if (n in vals) return vals[n];
      if (enCours.has(n)) throw new Error(`${ou} : $${n} dépend de lui-même`);
      enCours.add(n);
      let v = valide(p, reglages[n]);
      if (v === undefined) { v = valide(p, val(p.defaut, `params « ${n} ».defaut`)); if (v === undefined) throw new Error(`params « ${n} ».defaut : valeur par défaut manquante ou du mauvais type`); }
      enCours.delete(n); return vals[n] = v;
    }
    const { params, ...corps } = T, modele = val(corps, 'template');
    for (const p of P) lire(p.id, 'params');
    return { modele, params: P, valeurs: vals };
  }

  // ---- lecture d'un modele : renvoie un modele propre, ou leve une erreur lisible ----
  function couleur(v, ou) {
    if (typeof v !== 'string' || !/^#[0-9a-f]{6}$/i.test(v)) throw new Error(`${ou} : une couleur comme "#ff8800"`);
    const n = parseInt(v.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255];
  }
  function nombre(v, def, ou, a, b) {
    if (v === undefined) return def;
    if (typeof v !== 'number' || !isFinite(v) || v < a || v > b) throw new Error(`${ou} : un nombre entre ${a} et ${b}`);
    return v;
  }
  function preparer(m) {
    if (!m || typeof m !== 'object' || Array.isArray(m)) throw new Error('le modèle doit être un objet JSON { ... }');
    if (!Array.isArray(m.calques) || !m.calques.length) throw new Error('"calques" : une liste d\'au moins un calque');
    if (m.calques.length > 16) throw new Error('16 calques au maximum, après les « afficher » et les « repeter »');
    if (m.clin !== undefined && m.clin !== 'paupiere' && m.clin !== 'ecrase') throw new Error('"clin" : "paupiere" ou "ecrase"');
    const v = m.visage ?? {}, e = m.eyes ?? {}, b = m.boite ?? {}, p = m.paupieres ?? {};
    const r = {
      nom: String(m.nom ?? 'Sans nom').slice(0, 24), fond: couleur(m.fond ?? '#000000', 'fond'), clin: m.clin ?? 'paupiere',
      visage: { ecart: nombre(v.ecart, 50, 'visage.ecart', 0, 120), y: nombre(v.y, 105, 'visage.y', 0, 240), taille: nombre(v.taille, .42, 'visage.taille', .05, 2) },
      eyes: { taille: nombre(e.taille, .9, 'eyes.taille', .05, 3), fond: couleur(e.fond ?? m.fond ?? '#000000', 'eyes.fond') },
      boite: { rx: nombre(b.rx, 100, 'boite.rx', 1, 400), ry: nombre(b.ry, 100, 'boite.ry', 1, 400), suit: nombre(b.suit, 0, 'boite.suit', -200, 200) },
      paup: {
        couleur: p.couleur == null ? null : couleur(p.couleur, 'paupieres.couleur'), bord: p.bord == null ? null : couleur(p.bord, 'paupieres.bord'),
        ep: nombre(p.epaisseur, 4, 'paupieres.epaisseur', 0, 40), kh: nombre(p.haut, 1, 'paupieres.haut', 0, 5), kb: nombre(p.bas, 1, 'paupieres.bas', 0, 5),
        ki: nombre(p.incl, 1, 'paupieres.incl', -5, 5), courbe: nombre(p.courbe, .5, 'paupieres.courbe', -2, 2), max: nombre(p.max, 1, 'paupieres.max', 0, 1), pas: nombre(p.pas, 0, 'paupieres.pas', 0, 100)
      }
    };
    const noms = {};
    r.calques = m.calques.map((c, i) => {
      const ou = `calque ${i + 1}${c?.nom ? ' « ' + c.nom + ' »' : ''}`;
      if (!c || typeof c !== 'object' || Array.isArray(c)) throw new Error(ou + ' : un objet { ... }');
      const L = {
        nom: String(c.nom ?? 'calque' + (i + 1)), forme: c.forme, x: nombre(c.x, 0, ou + '.x', -400, 400), y: nombre(c.y, 0, ou + '.y', -400, 400),
        rot: nombre(c.rotation, 0, ou + '.rotation', -3600, 3600), op: nombre(c.opacite, 1, ou + '.opacite', 0, 1), suit: nombre(c.suit, 0, ou + '.suit', -200, 200),
        pas: nombre(c.pas, 0, ou + '.pas', 0, 200), paupiere: c.paupiere !== false, miroir: c.miroir !== false, lueur: !!c.lueur,
        couleur: couleur(c.couleur ?? '#ffffff', ou + '.couleur'), halo: nombre(c.halo, 0, ou + '.halo', 0, 60),
        contour: c.contour ? { c: couleur(c.contour.couleur ?? '#000000', ou + '.contour.couleur'), e: nombre(c.contour.epaisseur, 3, ou + '.contour.epaisseur', 0, 100) } : null,
        degrade: c.degrade ? { c: couleur(c.degrade.couleur, ou + '.degrade.couleur'), radial: c.degrade.sens === 'radial' } : null,
        etx: nombre(c.etirer?.[0], 1, ou + '.etirer[0]', .05, 10), ety: nombre(c.etirer?.[1], 1, ou + '.etirer[1]', .05, 10),
        dans: -1, liens: []
      };
      if (c.dans !== undefined) { if (!(c.dans in noms)) throw new Error(`${ou}.dans : "${c.dans}" doit être le nom d'un calque placé avant`); L.dans = noms[c.dans]; }
      for (const [k, l] of (Array.isArray(c.liens) ? c.liens : []).entries()) {
        if (!VARS.includes(l?.si)) throw new Error(`${ou}.liens[${k}].si : une de ${VARS.join(', ')}`);
        if (!PROPS.includes(l.alors)) throw new Error(`${ou}.liens[${k}].alors : une de ${PROPS.join(', ')}`);
        L.liens.push({ si: l.si, alors: l.alors, fois: nombre(l.fois, 1, `${ou}.liens[${k}].fois`, -1000, 1000), autour: nombre(l.autour, 0, `${ou}.liens[${k}].autour`, -1000, 1000) });
      }
      const n = (k, d, a, b) => nombre(c[k], d, ou + '.' + k, a, b);
      if (L.forme === 'rond') { L.rx = nombre(c.rx ?? c.r, 50, ou + '.r', .5, 400); L.ry = nombre(c.ry ?? c.r, 50, ou + '.r', .5, 400); L.ext = max(L.rx, L.ry); L.demi = L.ry; }
      else if (L.forme === 'rect') { L.w = n('w', 100, 1, 800); L.h = n('h', 100, 1, 800); L.a = min(n('arrondi', 0, 0, 400), L.w / 2, L.h / 2); L.ext = hypot(L.w, L.h) / 2; L.demi = L.h / 2; }
      else if (L.forme === 'anneau') { L.r = n('r', 50, .5, 400); L.e = n('e', 10, .5, 400); L.ext = L.demi = L.r + L.e / 2; }
      else if (L.forme === 'etoile' || L.forme === 'poly') {
        let pts;
        if (L.forme === 'etoile') { const k = round(n('branches', 5, 3, 24)), r1 = n('r1', 50, .5, 400), r2 = n('r2', 20, .5, 400); pts = Array.from({ length: k * 2 }, (_, j) => { const a = -PI / 2 + j * PI / k, q = j % 2 ? r2 : r1; return [q * cos(a), q * sin(a)]; }); }
        else { pts = c.points; if (!Array.isArray(pts) || pts.length < 3 || pts.length > 32 || pts.some(q => !Array.isArray(q) || q.length !== 2 || q.some(z => typeof z !== 'number' || abs(z) > 400))) throw new Error(ou + '.points : de 3 à 32 points [x, y]'); }
        L.px = pts.map(q => q[0]); L.py = pts.map(q => q[1]); L.ext = L.demi = max(...pts.map(q => hypot(q[0], q[1])));
      } else if (L.forme === 'pixels') {
        const g = c.grille; if (!Array.isArray(g) || !g.length || g.length > 256 || g.some(l => typeof l !== 'string' || l.length > 256)) throw new Error(ou + '.grille : jusqu\'à 256 lignes de 256 caractères');
        L.g = g; L.H = g.length; L.W = max(...g.map(l => l.length)); L.case = n('case', 10, .5, 100); L.pal = {};
        for (const [k, w] of Object.entries(c.couleurs ?? {})) { if (k.length !== 1 || k === '.' || k === ' ') throw new Error(ou + '.couleurs : une lettre par couleur, pas "." ni espace'); L.pal[k] = couleur(w, `${ou}.couleurs.${k}`); }
        for (const l of g) for (const ch of l) if (ch !== '.' && ch !== ' ' && !L.pal[ch]) throw new Error(`${ou}.grille : la lettre "${ch}" n'a pas de couleur dans "couleurs"`);
        L.ext = hypot(L.W, L.H) * L.case / 2; L.demi = L.H * L.case / 2;
      } else throw new Error(`${ou}.forme : une de ${FORMES.join(', ')}`);
      noms[L.nom] = i; return L;
    });
    r.base = r.calques.findIndex(L => L.paupiere); r.dernier = r.calques.findLastIndex(L => L.paupiere);
    return r;
  }

  // ---- distances signees, negatives a l'interieur, en unites du calque ----
  function poly(X, Y, x, y) {
    let d = (x - X[0]) ** 2 + (y - Y[0]) ** 2, s = 1;
    for (let i = 0, j = X.length - 1; i < X.length; j = i++) {
      const ex = X[j] - X[i], ey = Y[j] - Y[i], wx = x - X[i], wy = y - Y[i], t = cl((wx * ex + wy * ey) / (ex * ex + ey * ey || 1)), bx = wx - ex * t, by = wy - ey * t;
      d = min(d, bx * bx + by * by); const c1 = y >= Y[i], c2 = y < Y[j], c3 = ex * wy > ey * wx; if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s;
    }
    return s * sqrt(d);
  }
  function sdf(L, x, y) {
    switch (L.forme) {
      case 'rond': {
        if (L.rx === L.ry) return sqrt(x * x + y * y) - L.rx;
        const k0 = sqrt((x / L.rx) ** 2 + (y / L.ry) ** 2), k1 = sqrt((x / (L.rx * L.rx)) ** 2 + (y / (L.ry * L.ry)) ** 2);
        return k1 ? k0 * (k0 - 1) / k1 : -min(L.rx, L.ry);
      }
      case 'rect': { const qx = abs(x) - L.w / 2 + L.a, qy = abs(y) - L.h / 2 + L.a; return hypot(max(qx, 0), max(qy, 0)) + min(max(qx, qy), 0) - L.a; }
      case 'anneau': return abs(sqrt(x * x + y * y) - L.r) - L.e / 2;
      default: return poly(L.px, L.py, x, y);
    }
  }
  const melange = (a, c, t) => a + (c - a) * t;

  // ---- un ecran rond de 240 x 240 ----
  class Ecran {
    constructor(cv) { cv.width = cv.height = N; this.ctx = cv.getContext('2d'); this.im = this.ctx.createImageData(N, N); this.d = this.im.data; this.cov = new Float32Array(16); }
    // yeux : [{ cx, cy, s, cote }] ; s = pixels par unite, cote -1 a gauche, 1 a droite, 0 oeil unique
    // base : { px, masque } pour dessiner sur un visage : ses pixels, et ce qui passe devant les yeux
    dessiner(M, yeux, fond, e, base = null) { this.commencer(fond, base); for (const o of yeux) this.oeil(M, o, e); this.finir(); }
    // en trois temps, pour poser des yeux de plusieurs templates sur la meme image
    commencer(fond, base = null) {
      const d = this.d; this.masque = base?.masque ?? null;
      if (base) d.set(base.px); else for (let i = 0; i < d.length; i += 4) { d[i] = fond[0]; d[i + 1] = fond[1]; d[i + 2] = fond[2]; d[i + 3] = 255; }
    }
    finir() { this.ctx.putImageData(this.im, 0, 0); }
    oeil(M, o, e) {
      const d = this.d, cov = this.cov, P = M.paup, B = M.boite, s = o.s, mir = o.cote > 0 ? -1 : 1, t = e.t / 1000;
      const ferme = min(P.max, max(e.haut * P.kh + (e.oeil * o.cote > 0 ? abs(e.oeil) : 0), M.clin === 'paupiere' ? e.clin : 0));
      const k = M.clin === 'ecrase' ? max(.06, 1 - e.clin * .94) : 1, bas = min(1, e.bas * P.kb), gx = e.gx * mir, gy = e.gy;
      const vars = { haut: e.haut, bas: e.bas, incl: e.incl, sourire: e.sourire, ouvert: e.ouvert, large: e.large, pupille: e.pupille, oeil: e.oeil, gx, gy, clin: e.clin, ferme, temps: t, onde: sin(t * 3), cote: o.cote };
      let x0 = N, y0 = N, x1 = 0, y1 = 0;
      const C = M.calques.map(L => {
        const v = { dx: 0, dy: 0, rotation: L.rot, echelle: 1, sx: 0, sy: 0, opacite: L.op };
        for (const l of L.liens) v[l.alors] += l.fois * (vars[l.si] - l.autour);
        let ox = (L.miroir ? L.x : L.x * mir) + v.dx + L.suit * gx, oy = L.y + v.dy + L.suit * gy;
        if (L.pas) { ox = round(ox / L.pas) * L.pas; oy = round(oy / L.pas) * L.pas; }
        const sx = max(.01, v.echelle + v.sx) * L.etx, sy = max(.01, v.echelle + v.sy) * L.ety, a = v.rotation * PI / 180 * (L.miroir ? 1 : mir);
        const R = (L.ext * max(sx, sy) + L.halo) * s + 3, X = o.cx + ox * s * mir, Y = o.cy + oy * s * k;
        x0 = min(x0, X - R); x1 = max(x1, X + R); y0 = min(y0, Y - R * k); y1 = max(y1, Y + R * k);
        return { L, ox, oy, sx, sy, c: cos(a), s: sin(a), op: cl(v.opacite), px: s * min(sx, sy), halo: L.halo * s, lu: L.lueur ? .86 + .14 * sin(t * 4) : 1, X0: X - R, X1: X + R, Y0: Y - R * k, Y1: Y + R * k };   // sa boite, pour sauter les pixels qu'il ne touche pas
      });
      x0 = max(0, floor(x0)); y0 = max(0, floor(y0)); x1 = min(N, Math.ceil(x1)); y1 = min(N, Math.ceil(y1));
      const ech = B.ry * s * k, bord = P.ep * s / 2;
      for (let Y = y0; Y < y1; Y++) for (let X = x0; X < x1; X++) {
        if (this.masque && this.masque[Y * N + X]) continue;
        const ux = (X + .5 - o.cx) / s * mir, uy = (Y + .5 - o.cy) / s / k, i = (Y * N + X) * 4;
        // paupieres, dans la boite de l'oeil : v de -1 (haut) a 1 (bas)
        let lx = ux - B.suit * gx, ly = uy - B.suit * gy;
        if (P.pas) { lx = (floor(lx / P.pas) + .5) * P.pas; ly = (floor(ly / P.pas) + .5) * P.pas; }
        const nu = lx / B.rx, nv = ly / B.ry, iu = o.cote ? nu : .5 - abs(nu);
        let vh = -1.15 + 1.6 * ferme + P.ki * e.incl * .8 * iu + P.courbe * .3 * (1 - ferme) * nu * nu, vb = 1.15 - .7 * ferme - 2.3 * bas * (1 - .55 * nu * nu);   // fermees, elles se rejoignent un peu sous le milieu
        if (vb < vh) vh = vb = (vh + vb) / 2;
        const dH = (nv - vh) * ech, dB = (vb - nv) * ech, ouvert = P.pas ? (dH > 0 && dB > 0 ? 1 : 0) : cl(dH + .5) * cl(dB + .5);
        let r = d[i], g = d[i + 1], b = d[i + 2];
        for (let j = 0; j < C.length; j++) {
          const q = C[j], L = q.L;
          if (X < q.X0 || X > q.X1 || Y < q.Y0 || Y > q.Y1) cov[j] = 0; else {
          const ax = ux - q.ox, ay = uy - q.oy, rx = (ax * q.c + ay * q.s) / q.sx, ry = (-ax * q.s + ay * q.c) / q.sy;
          let col = L.couleur, dist, c;
          if (L.forme === 'pixels') {
            // le pixel d'ecran couvre un carre de cases : on prend la moyenne des cases qu'il touche, ponderee par la surface.
            // Les bords sont lisses comme ceux des autres formes, et une grille plus fine que l'ecran reste nette.
            const u = rx / L.case + L.W / 2, w = ry / L.case + L.H / 2, h = min(1, .5 / (q.px * L.case)), m = L.m ??= [0, 0, 0];
            let A = 0, R = 0, G = 0, Bl = 0; const fx = floor(u - h), fy = floor(w - h);
            if (fx === floor(u + h) && fy === floor(w + h)) {      // le pixel tient dans une seule case : la plupart du temps
              const k = fx >= 0 && fy >= 0 && fy < L.H && L.pal[L.g[fy][fx]]; c = k ? 1 : 0; if (k) col = k; dist = k ? -1e3 : 1e3;
            } else {
            for (let cy = floor(w - h); cy <= floor(w + h); cy++) {
              if (cy < 0 || cy >= L.H) continue; const wy = min(cy + 1, w + h) - max(cy, w - h); if (wy <= 0) continue; const l = L.g[cy];
              for (let cx = floor(u - h); cx <= floor(u + h); cx++) {
                const k = cx >= 0 && L.pal[l[cx]]; if (!k) continue; const wx = min(cx + 1, u + h) - max(cx, u - h); if (wx <= 0) continue;
                const p = wx * wy; A += p; R += k[0] * p; G += k[1] * p; Bl += k[2] * p;
              }
            }
            c = min(1, A / (4 * h * h)); if (A > 0) { m[0] = R / A; m[1] = G / A; m[2] = Bl / A; col = m; } dist = A > 0 ? -1e3 : 1e3;
            }
          } else { dist = sdf(L, rx, ry) * q.px; c = cl(.5 - dist); }
          if (L.dans >= 0) c *= cov[L.dans];
          cov[j] = c;
          const lid = L.paupiere ? ouvert : 1, coupe = L.dans >= 0 ? cov[L.dans] : 1;
          let a = c * lid;
          if (q.halo && dist > 0 && dist < q.halo) { const h = 1 - dist / q.halo; a = max(a, h * h * .5 * lid * coupe); }
          if (a > 0) {
            let cr = col[0], cg = col[1], cb = col[2];
            if (L.degrade) { const u = L.degrade.radial ? cl(sqrt(rx * rx + ry * ry) / L.demi) : cl((ry / L.demi + 1) / 2), w = L.degrade.c; cr = melange(cr, w[0], u); cg = melange(cg, w[1], u); cb = melange(cb, w[2], u); }
            if (L.contour && dist > -1e3) { const u = cl(-dist - L.contour.e * q.px + .5), w = L.contour.c; cr = melange(w[0], cr, u); cg = melange(w[1], cg, u); cb = melange(w[2], cb, u); }
            a *= q.op; r = melange(r, cr * q.lu, a); g = melange(g, cg * q.lu, a); b = melange(b, cb * q.lu, a);
          }
          }
          if (j === M.dernier && M.base >= 0 && cov[M.base] > 0) {           // les paupieres, peintes sur le premier calque coupe
            const cb0 = cov[M.base];
            if (P.couleur) { const a2 = (1 - ouvert) * cb0, w = P.couleur; r = melange(r, w[0], a2); g = melange(g, w[1], a2); b = melange(b, w[2], a2); }
            if (P.bord && bord > 0) {
              const a2 = (P.pas ? ((dH <= 0 && dH > -P.pas * s * k) || (dB <= 0 && dB > -P.pas * s * k) ? 1 : 0) : max(cl(bord + .5 - abs(dH)), cl(bord + .5 - abs(dB)))) * cb0, w = P.bord;
              r = melange(r, w[0], a2); g = melange(g, w[1], a2); b = melange(b, w[2], a2);
            }
          }
        }
        d[i] = r; d[i + 1] = g; d[i + 2] = b;
      }
    }
  }

  // ---- l'animation : humeur, regard, clignements. Les fiches d'humeur sont celles de moteur.js ----
  const norm = f => ({ haut: f.haut / 100, bas: f.bas / 100, incl: f.incl / 100, sourire: f.sourire / 100, ouvert: f.ouvert / 200, large: f.large / 100, pupille: f.pupille / 100, oeil: f.oeil / 100 });
  class Anim {
    constructor(fiche) { this.t = 0; this.humeur(fiche); this.p = { ...this.cible }; this.gx = this.gy = this.tx = this.ty = 0; this.saccade = 800; this.clinA = -1e9; this.clinProchain = 1500; this.souris = null; this.auto = null; this.finAuto = 0; }
    humeur(f) { this.fiche = f; this.cible = norm(f); }
    avancer(dt) {
      const f = this.fiche; this.t += dt;
      if (this.auto && this.t > this.finAuto) {
        const l = this.auto.filter(h => h.poids > 0); let x = random() * l.reduce((s, h) => s + h.poids, 0), h = l[0];
        for (const c of l) if ((x -= c.poids) < 0) { h = c; break; }
        this.humeur(h); this.finAuto = this.t + (h.duree + random() * h.alea) * 100;
      }
      const kh = 1 - .5 ** (dt / (1100 / f.vitesse)); for (const n in this.p) this.p[n] += (this.cible[n] - this.p[n]) * kh;
      if (this.souris) [this.tx, this.ty] = this.souris;
      else if (this.t > this.saccade) { const l = f.regard / 100; this.tx = cl(f.rx / 100 + (random() * 2 - 1) * l, -1, 1); this.ty = cl(f.ry / 100 + (random() * 2 - 1) * l * .7, -1, 1); this.saccade = this.t + 500 + random() * 2500; }
      const kg = 1 - .5 ** (dt / 45); this.gx += (this.tx - this.gx) * kg; this.gy += (this.ty - this.gy) * kg;
      if (f.clin > 0 && this.t > this.clinProchain) { this.clinA = this.t; this.clinProchain = this.t + (random() < .15 ? 320 : (1500 + random() * 4000) * 10 / f.clin); }
    }
    etat() { const ph = (this.t - this.clinA) / 180; return { ...this.p, gx: this.gx, gy: this.gy, clin: ph >= 0 && ph < 1 ? sin(PI * ph) : 0, t: this.t }; }
  }

  return { N, FORMES, PROPS, VARS, FONCTIONS, TYPES, calculer, resoudre, preparer, Ecran, Anim, norm };
})();

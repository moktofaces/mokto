// Des yeux dessines au crayon, en pieces : chaque piece devient un calque "pixels" d'un template, et reste animee.
// Un dessin : { taille, couleurs: { lettre: '#rrggbb' }, pieces: { dessous, oeil, iris, pupille, reflet, dessus }, droit? }, chaque piece = taille lignes de taille lettres, "." = vide.
// pieces = l'oeil GAUCHE de l'ecran, tel qu'on le voit. droit (memes pieces, aussi tel qu'on le voit) est facultatif : sans lui, le droit est le miroir du gauche. Site seulement.
const Dessin = (() => {
  const PIECES = [
    { id: 'dessous', nom: 'Derrière l\'œil', aide: 'Toujours visible, sous tout le reste : halo, engrenage, ombre.' },
    { id: 'oeil', nom: 'Fond de l\'œil', aide: 'Le blanc de l\'œil. Les paupières se ferment dessus, l\'iris et la pupille restent dedans.' },
    { id: 'iris', nom: 'Iris', aide: 'Suit le regard, sans sortir du fond de l\'œil.' },
    { id: 'pupille', nom: 'Pupille', aide: 'Suit le regard avec l\'iris.' },
    { id: 'reflet', nom: 'Reflet', aide: 'Bouge moins que la pupille, ça donne du relief.' },
    { id: 'dessus', nom: 'Contour et dessus', aide: 'Contour, cils, sourcils : toujours visibles, par-dessus les paupières.' }
  ];
  const LETTRES = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ', TAILLES = [16, 20, 24, 32, 48, 64, 96, 128, 256];
  const cas = n => Math.min(10, 480 / n), ZOOMS = [1, 2, 4, 8];     // une case, en unites du template : 10, et plus petite au-dela de 48 cases pour que la grille reste dans 480 unites
  const vide = n => Array.from({ length: n }, () => '.'.repeat(n));
  const grille = (n, f) => Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => f(x + .5 - n / 2, y + .5 - n / 2) || '.').join(''));

  const EXEMPLE = '*exemple';      // source de l'exemple : l'atelier sait le refaire a toutes les tailles
  function exemple(n = 24) {
    const k = n / 24, el = (x, y) => Math.hypot(x / (10 * k), y / (8.5 * k));
    return marquer({
      taille: n, couleurs: { a: '#1b1b2f', b: '#f4f4f4', c: '#3f8fd8', d: '#1f4f8a', e: '#101018', f: '#ffffff' },
      pieces: {
        oeil: grille(n, (x, y) => el(x, y) < 1 && 'b'),
        iris: grille(n, (x, y) => { const r = Math.hypot(x, y) / k; return r < 5 && (r > 4 ? 'd' : 'c'); }),
        pupille: grille(n, (x, y) => Math.hypot(x, y) / k < 2.4 && 'e'),
        reflet: grille(n, (x, y) => x > -3 * k && x < -1 * k && y > -3 * k && y < -1 * k && 'f'),
        dessus: grille(n, (x, y) => { const r = el(x, y); return r < 1.12 && r >= 1 && 'a'; })
      }
    }, EXEMPLE, {});
  }

  // verifie et nettoie un dessin, ou leve une erreur lisible
  function lire(D) {
    if (!D || typeof D !== 'object' || Array.isArray(D)) throw new Error('le dessin doit être un objet { taille, couleurs, pieces }');
    const n = D.taille; if (!TAILLES.includes(n)) throw new Error('taille : ' + TAILLES.join(', '));
    const couleurs = {};
    for (const [k, v] of Object.entries(D.couleurs ?? {})) {
      if (k.length !== 1 || !LETTRES.includes(k)) throw new Error('couleurs : des lettres, de a à z puis de A à Z');
      if (typeof v !== 'string' || !/^#[0-9a-f]{6}$/i.test(v)) throw new Error(`couleurs.${k} : une couleur comme "#ff8800"`);
      couleurs[k] = v.toLowerCase();
    }
    const permis = new RegExp('^[.' + Object.keys(couleurs).join('') + ']*$');      // une rangee : des lettres qui ont une couleur, ou "."
    const lirePieces = (P, ou) => {
      const pieces = {};
      for (const p of PIECES) {
        let g = P?.[p.id] ?? vide(n);
        if (typeof g === 'string') g = deplier(g, n, ou + 'pièce « ' + p.nom + ' »');
        if (!Array.isArray(g) || g.length !== n || g.some(l => typeof l !== 'string' || l.length !== n || !permis.test(l)))
          throw new Error(`${ou}pièce « ${p.nom} » : ${n} lignes de ${n} cases, des lettres qui ont une couleur, ou "."`);
        pieces[p.id] = g.slice();
      }
      return pieces;
    };
    const R = { taille: n, couleurs, pieces: lirePieces(D.pieces, '') };
    if (D.droit) R.droit = lirePieces(D.droit, 'œil droit, ');
    const S = D.source;      // le template dont vient le dessin, pour le refaire a une autre taille
    if (S && typeof S.tpl === 'string' && S.tpl.length <= 24 && S.reglages && typeof S.reglages === 'object')
      R.source = { tpl: S.tpl, reglages: Object.fromEntries(Object.entries(S.reglages).filter(([k, v]) => /^\w{1,24}$/.test(k) && ['number', 'boolean', 'string'].includes(typeof v)).slice(0, 40)), sig: typeof S.sig === 'number' ? S.sig : 0 };
    return R;
  }
  // pour garder un dessin : chaque piece en une ligne, "/" entre les rangees, les repetitions comptees ("12." = 12 cases vides), les vides de fin de rangee omis.
  // Un grand dessin passe ainsi d'environ 100 ko a quelques ko. lire() accepte les deux formes.
  const plier = g => g.map(l => l.replace(/\.+$/, '').replace(/(.)\1+/g, r => r.length + r[0])).join('/').replace(/\/+$/, '');
  function deplier(t, n, ou) {
    const faux = () => { throw new Error(ou + ' : dessin abîmé'); };
    if (t.length > n * n * 2 || !/^[0-9a-zA-Z./]*$/.test(t)) faux();
    const l = t.split('/'); if (l.length > n) faux();
    return Array.from({ length: n }, (_, y) => {
      let r = ''; for (const [, k, c] of (l[y] ?? '').matchAll(/(\d*)([a-zA-Z.])/g)) { const m = k ? +k : 1; if (m < 1 || r.length + m > n) faux(); r += c.repeat(m); }
      if ((l[y] ?? '').replace(/\d*[a-zA-Z.]/g, '')) faux();
      return r.padEnd(n, '.');
    });
  }
  function serrer(D0) {
    const D = lire(D0), P = Q => Object.fromEntries(PIECES.map(p => [p.id, plier(Q[p.id])]));
    return { taille: D.taille, couleurs: D.couleurs, pieces: P(D.pieces), ...(D.droit ? { droit: P(D.droit) } : {}), ...(D.source ? { source: D.source } : {}) };
  }

  // une empreinte des pieces : si elle n'a pas change, le dessin n'a pas ete retouche depuis le template
  function empreinte(D) {
    const ps = P => P ? PIECES.map(p => P[p.id] ?? vide(D.taille)) : 0;
    let h = 7; for (const c of JSON.stringify([ps(D.pieces), ps(D.droit), Object.entries(D.couleurs).sort()])) h = (h * 31 + c.charCodeAt(0)) | 0; return h;
  }
  function marquer(D, tpl, reglages) { D.source = { tpl, reglages: { ...reglages }, sig: 0 }; D.source.sig = empreinte(D); return D; }

  // change la taille de la grille en redessinant chaque piece a la nouvelle taille.
  // Agrandir : chaque couleur est interpolee entre les cases voisines, la plus forte gagne : les bords en escalier s'arrondissent.
  // Reduire : chaque case prend la couleur qui couvre le plus sa zone.
  function redimensionner(D, n) {
    const m = D.taille, f = m / n;
    const une = (g, x, y) => {
      const poids = {}, ajouter = (i, j, w) => { if (w <= 0) return; const c = i >= 0 && j >= 0 && i < m && j < m ? g[j][i] : '.'; poids[c] = (poids[c] ?? 0) + w; };
      if (f > 1) { for (let j = Math.floor(y * f); j < Math.ceil((y + 1) * f); j++) for (let i = Math.floor(x * f); i < Math.ceil((x + 1) * f); i++) ajouter(i, j, (Math.min(i + 1, (x + 1) * f) - Math.max(i, x * f)) * (Math.min(j + 1, (y + 1) * f) - Math.max(j, y * f))); }
      else { const u = (x + .5) * f - .5, v = (y + .5) * f - .5, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j; ajouter(i, j, (1 - a) * (1 - b)); ajouter(i + 1, j, a * (1 - b)); ajouter(i, j + 1, (1 - a) * b); ajouter(i + 1, j + 1, a * b); }
      let c = '.', w = -1; for (const k in poids) if (poids[k] > w + 1e-9) { w = poids[k]; c = k; }
      return c;
    };
    const change = P => Object.fromEntries(PIECES.map(p => { const g = P[p.id] ?? vide(m); return [p.id, Array.from({ length: n }, (_, y) => { let l = ''; for (let x = 0; x < n; x++) l += une(g, x, y); return l; })]; }));
    const R = { taille: n, couleurs: { ...D.couleurs }, pieces: change(D.pieces) }; if (D.droit) R.droit = change(D.droit);
    return R;
  }
  const retourner = P => Object.fromEntries(PIECES.map(p => [p.id, P[p.id].map(l => [...l].reverse().join(''))]));
  // le dessin d'un cote, ecrit comme un oeil gauche : le moteur retourne lui-meme l'oeil droit
  function cote(D, c) { return c === 'droit' && D.droit ? { taille: D.taille, couleurs: D.couleurs, pieces: retourner(D.droit) } : D; }

  // le dessin -> un template ordinaire, que Calques.resoudre et preparer savent lire
  // la boite d'une piece, en cases ; largeur et hauteur paires, pour que son centre tombe sur la grille
  function bornes(l, n) {
    let x0 = n, x1 = -1, y0 = n, y1 = -1;
    l.forEach((r, y) => { for (let x = 0; x < n; x++) if (r[x] !== '.') { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } });
    if (x1 < 0) return null;
    if ((x1 - x0) % 2 === 0) { if (x1 < n - 1) x1++; else x0--; }
    if ((y1 - y0) % 2 === 0) { if (y1 < n - 1) y1++; else y0--; }
    return { x0, x1, y0, y1 };
  }
  // le centre du fond de l'oeil, en cases depuis le coin : c'est le centre du template
  function centre(D) {
    const o = bornes(D.pieces.oeil, D.taille);
    if (!o) throw new Error('Dessine d\'abord le fond de l\'œil : c\'est lui que les paupières ferment.');
    return { o, cx: (o.x0 + o.x1 + 1) / 2, cy: (o.y0 + o.y1 + 1) / 2 };
  }

  function versTemplate(D0, c = 'gauche', nom = 'Dessiné') {
    const D = cote(lire(D0), c), n = D.taille, g = D.pieces, C = cas(n);
    // les paupieres se ferment dans la boite du fond de l'oeil
    const { o, cx, cy } = centre(D), rx = (o.x1 + 1 - o.x0) / 2 * C, ry = (o.y1 + 1 - o.y0) / 2 * C, R = Math.max(rx, ry);
    const pas = '= $pixels ? ' + C + ' : 0', bord = D.couleurs[[...g.dessus.join('')].find(c => c !== '.')] ?? '#1b1b2f';
    let loin = 0;     // jusqu'ou va le dessin, pour qu'il tienne sur un ecran
    const calque = (id, plus) => {
      const b = bornes(g[id], n); if (!b) return [];
      const couleurs = {}; for (const l of g[id]) for (const c of l) if (c !== '.') couleurs[c] = D.couleurs[c];
      const x = ((b.x0 + b.x1 + 1) / 2 - cx) * C, y = ((b.y0 + b.y1 + 1) / 2 - cy) * C;
      loin = Math.max(loin, Math.abs(x) + (b.x1 + 1 - b.x0) / 2 * C, Math.abs(y) + (b.y1 + 1 - b.y0) / 2 * C);
      return [{ nom: id, forme: 'pixels', case: C, x, y, grille: g[id].slice(b.y0, b.y1 + 1).map(l => l.slice(b.x0, b.x1 + 1)), couleurs, ...plus }];
    };
    const calques = [
      ...calque('dessous', { paupiere: false }),
      ...calque('oeil', {}),
      ...calque('iris', { suit: '= $regard * ' + n * C / 100, pas, dans: 'oeil' }),
      ...calque('pupille', { suit: '= $regard * ' + n * C / 100, pas, dans: 'oeil' }),
      ...calque('reflet', { suit: '= $regard * ' + n * C * .006, pas, dans: 'oeil' }),
      ...calque('dessus', { paupiere: false })
    ];
    return {
      nom, fond: '$fond',
      params: [
        { id: 'regard', nom: 'Le regard bouge de (% de la grille)', groupe: 'Animation', type: 'nombre', min: 0, max: 25, pas: .5, defaut: 8 },
        { id: 'pixels', nom: 'Mouvements en gros pixels', groupe: 'Animation', type: 'oui', defaut: n <= 32 },
        { id: 'paupiere', nom: 'Paupières', groupe: 'Couleurs', type: 'couleur', defaut: '$peau' },
        { id: 'bord', nom: 'Bord des paupières', groupe: 'Couleurs', type: 'couleur', defaut: bord },
        { id: 'fond', nom: 'Fond (sans visage)', groupe: 'Couleurs', type: 'couleur', defaut: '#2a2140' }
      ],
      visage: { ecart: 52, y: 104, taille: +Math.min(2, 40 / R, 58 / loin).toFixed(3) }, eyes: { taille: +Math.min(3, 100 / R, 108 / loin).toFixed(3) },
      boite: { rx, ry }, clin: 'paupiere',
      paupieres: { couleur: '$paupiere', bord: '$bord', epaisseur: Math.max(C, 7.5), courbe: 0, pas },
      calques
    };
  }

  // ---- partir d'un template : chaque calque du modele va dans une piece, rendu par le moteur puis ramene a la grille ----
  const role = (M, L, j) => !L.paupiere ? (M.base >= 0 && j < M.base ? 'dessous' : 'dessus') : /pupil/i.test(L.nom) ? 'pupille' : /reflet|eclat|brill/i.test(L.nom) ? 'reflet' : /iris/i.test(L.nom) ? 'iris' : j > M.base && L.suit ? 'iris' : 'oeil';
  const BUDGET = { dessous: 6, oeil: 10, iris: 14, pupille: 6, reflet: 4, dessus: 8 };      // couleurs par piece, 48 au plus sur 52 lettres : assez pour des degrades doux
  // quelques couleurs pour beaucoup : on part des plus differentes, puis on affine (k-moyennes)
  function reduire(cs, k) {
    const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2, uniq = [...new Map(cs.map(c => [c.join(), c])).values()];
    if (uniq.length <= k) return uniq;
    const cent = [cs[0]];
    while (cent.length < k) { let m = -1, q = null; for (const c of uniq) { const d = Math.min(...cent.map(z => d2(c, z))); if (d > m) { m = d; q = c; } } cent.push(q); }
    for (let it = 0; it < 8; it++) {
      const som = cent.map(() => [0, 0, 0, 0]);
      for (const c of cs) { let b = 0; cent.forEach((z, i) => { if (d2(c, z) < d2(c, cent[b])) b = i; }); const t = som[b]; t[0] += c[0]; t[1] += c[1]; t[2] += c[2]; t[3]++; }
      som.forEach((t, i) => { if (t[3]) cent[i] = [t[0] / t[3], t[1] / t[3], t[2] / t[3]]; });
    }
    return cent.map(c => c.map(Math.round));
  }
  // M : un modele prepare (Calques.preparer) ; e : l'etat de l'oeil (humeur neutre, regard au centre). Renvoie { dessin, regard }.
  function depuisModele(M, n = 48, e) {
    // au-dela de 128 cases, le modele est rendu deux fois plus grand (en 4 morceaux de l'ecran) : chaque case garde au moins un pixel a lire
    const roles = M.calques.map((L, j) => role(M, L, j)), N = Calques.N, F = n > 128 ? 2 : 1, NF = N * F, cel = NF / n;
    let loin = 0; for (const L of M.calques) loin = Math.max(loin, L.ext * Math.max(L.etx, L.ety) + Math.hypot(L.x, L.y) + L.halo);
    const s = Math.min(N * .36 / Math.max(M.boite.rx, M.boite.ry), N * .48 / loin);
    const ec = new Calques.Ecran(document.createElement('canvas'));
    // une piece seule, sans paupieres, sur fond noir puis blanc : la difference donne la transparence
    const rendre = (piece, fond) => {
      const M2 = { ...M, base: -1, dernier: -1, calques: M.calques.map((L, j) => roles[j] === piece ? { ...L, paupiere: false } : { ...L, paupiere: false, op: 0, liens: [], halo: 0 }) };
      const out = new Uint8ClampedArray(NF * NF * 4);
      for (let ty = 0; ty < F; ty++) for (let tx = 0; tx < F; tx++) {
        ec.dessiner(M2, [{ cx: NF / 2 - tx * N, cy: NF / 2 - ty * N, s: s * F, cote: -1 }], fond, e);
        for (let y = 0; y < N; y++) out.set(ec.d.subarray(y * N * 4, (y + 1) * N * 4), ((ty * N + y) * NF + tx * N) * 4);
      }
      return out;
    };
    const couleurs = {}, pieces = {}, hex = c => '#' + c.map(v => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('');
    let libre = 0;
    for (const p of PIECES) {
      if (!roles.includes(p.id)) { pieces[p.id] = vide(n); continue; }
      const A = rendre(p.id, [0, 0, 0]), B = rendre(p.id, [255, 255, 255]), cases = [];
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        let a = 0, r = 0, g = 0, b = 0, k = 0;
        for (let Y = Math.floor(y * cel); Y < Math.floor((y + 1) * cel); Y++) for (let X = Math.floor(x * cel); X < Math.floor((x + 1) * cel); X++) {
          const i = (Y * NF + X) * 4, al = 1 - (B[i] - A[i] + B[i + 1] - A[i + 1] + B[i + 2] - A[i + 2]) / 765; k++;
          if (al > .02) { a += al; r += A[i]; g += A[i + 1]; b += A[i + 2]; }
        }
        cases.push(a / k >= .5 ? [r / a, g / a, b / a].map(Math.round) : null);
      }
      const pal = reduire(cases.filter(Boolean), BUDGET[p.id]), lettres = pal.map(c => { const h = hex(c); let l = Object.keys(couleurs).find(k => couleurs[k] === h); if (!l) { l = LETTRES[libre++]; couleurs[l] = h; } return l; });
      const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
      pieces[p.id] = Array.from({ length: n }, (_, y) => cases.slice(y * n, y * n + n).map(c => { if (!c) return '.'; let b = 0; pal.forEach((z, i) => { if (d2(c, z) < d2(c, pal[b])) b = i; }); return lettres[b]; }).join(''));
    }
    if (!/[^.]/.test(pieces.oeil.join(''))) pieces.oeil = pieces.iris.map(l => l);      // un template sans fond : l'iris sert de fond
    const suit = M.calques.find((L, j) => roles[j] === 'iris' || roles[j] === 'pupille')?.suit ?? 0;
    return { dessin: { taille: n, couleurs, pieces }, regard: Math.min(25, Math.round(Math.abs(suit) * s / N * 200) / 2) };      // en % de la grille
  }

  // ---- l'atelier : une grille a crayon, une piece a la fois ----
  const CSS = `
    .at { display: flex; flex-direction: column; gap: 8px; }
    .at-ligne { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
    .at button.choisi { outline: 2px solid var(--accent, #ffcb2e); outline-offset: -2px; }
    .at-aide { margin: 0; font-size: 13px; color: var(--doux, #a89cba); min-height: 2.6em; }
    .at-cadre { width: 100%; max-width: 384px; aspect-ratio: 1; overflow: auto; align-self: center; border-radius: 8px; background: #100c16; }
    .at-toile { display: block; image-rendering: pixelated; touch-action: none; cursor: crosshair; }
    .at button.at-c { width: 30px; height: 30px; padding: 0; border-radius: 6px; border: 2px solid #0008; }
    .at button.at-c.choisi { outline: 3px solid var(--accent, #ffcb2e); outline-offset: 1px; }
    .at input[type=color] { width: 44px; height: 30px; padding: 0; border-radius: 6px; }
    .at label { display: flex; align-items: center; gap: 6px; }
    .at-titre { margin: 4px 0 0; font-size: 12px; color: var(--accent, #ffcb2e); font-weight: 600; text-transform: uppercase; letter-spacing: .05em; }
    .at-calques { display: flex; flex-direction: column; gap: 4px; }
    .at-calque { display: grid; grid-template-columns: 22px 40px 1fr auto; align-items: center; gap: 10px; padding: 4px 10px; border: 1px solid var(--trait, #3a3247); border-radius: 8px; background: #1b1624; cursor: pointer; }
    .at-calque:hover { border-color: var(--doux, #a89cba); }
    .at-calque.choisi { border-color: var(--accent, #ffcb2e); background: #2c2538; box-shadow: inset 4px 0 var(--accent, #ffcb2e); }
    .at-calque canvas { width: 40px; height: 40px; image-rendering: pixelated; border-radius: 4px; background: #100c16; }
    .at-calque b { display: block; font-weight: 600; font-size: 14px; }
    .at-calque small { display: block; color: var(--doux, #a89cba); font-size: 12px; }
    .at-calque.cache b, .at-calque.cache canvas { opacity: .35; }
    .at-points { display: flex; flex-wrap: wrap; gap: 3px; max-width: 110px; justify-content: flex-end; }
    .at-points i { width: 12px; height: 12px; border-radius: 50%; border: 1px solid #0009; }
    .at-choix { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; padding: 10px; border: 1px solid var(--accent, #ffcb2e); border-radius: 8px; font-size: 14px; }
    .at-choix[hidden] { display: none; }
    .at-groupe { font-size: 12px; color: var(--doux, #a89cba); width: 100%; margin-top: 2px; }`;
  const el = (tag, props = {}, ...enfants) => { const e = Object.assign(document.createElement(tag), props); e.append(...enfants); return e; };

  class Atelier {
    // racine : un element vide ; change(D) est appele a chaque modification
    // apercu(D) -> { M, fond, e } : le modele prepare, la couleur du fond et l'etat de l'oeil, pour montrer le vrai rendu sous la grille
    // refaire(source, n) -> un dessin : le template d'origine refait a n cases
    constructor(racine, D, change, apercu = null, refaire = null) {
      if (!document.getElementById('at-css')) document.head.append(el('style', { id: 'at-css', textContent: CSS }));
      this.change = change; this.apercu = apercu; this.refaire = refaire; this.seule = false; this.caches = new Set(); this.epais = 1; this.zoom = 1; this.att = 0; this.sale = false; this.muet = false; this.oeil = 'gauche'; this.piece = 'oeil'; this.outil = 'crayon'; this.sym = false; this.pile = []; this.trait = null;
      this.racine = racine; racine.classList.add('at'); racine.replaceChildren();
      const ligne = (...e) => el('div', { className: 'at-ligne' }, ...e);
      this.liste = el('div', { className: 'at-calques' });
      this.aide = el('p', { className: 'at-aide' });
      this.bYeux = ['gauche', 'droit'].map(c => el('button', { type: 'button', textContent: 'Œil ' + c, onclick: () => {
        // choisir l'oeil droit le detache du miroir : on part du gauche retourne
        if (c === 'droit' && !this.D.droit) { this.memo(); this.D.droit = retourner(this.D.pieces); this.oeil = c; this.voir(); return this.signaler(); }
        this.oeil = c; this.voir();
      } }));
      this.bMiroir = el('button', { type: 'button', textContent: 'Remettre le droit en miroir', onclick: () => { this.memo(); delete this.D.droit; this.oeil = 'gauche'; this.voir(); this.signaler(); } });
      this.bOutils = [['crayon', 'Crayon'], ['gomme', 'Gomme'], ['remplir', 'Remplir'], ['pipette', 'Pipette']].map(([o, t]) => el('button', { type: 'button', textContent: t, title: o === 'crayon' ? 'Clic droit : gomme' : '', onclick: () => { this.outil = o; this.voir(); } }));
      const sym = el('input', { type: 'checkbox', onchange: () => { this.sym = sym.checked; } }), seule = el('input', { type: 'checkbox', onchange: () => { this.seule = seule.checked; this.voir(); } });
      this.toile = el('canvas', { className: 'at-toile' }); this.ctx = this.toile.getContext('2d'); this.cadre = el('div', { className: 'at-cadre' }, this.toile);
      this.bZoom = el('select', { title: 'Zoom : aussi Ctrl + molette. Se déplacer : clic molette, ou Espace + glisser', onchange: () => this.zoomer(+this.bZoom.value) }, ...ZOOMS.map(z => new Option('Zoom ×' + z, z)));
      // Ctrl + molette : zoom vers la souris ; clic molette ou Espace + glisser : se deplacer
      this.cadre.addEventListener('wheel', e => { if (!e.ctrlKey) return; e.preventDefault(); const i = ZOOMS.indexOf(this.zoom), j = Math.max(0, Math.min(ZOOMS.length - 1, i + (e.deltaY < 0 ? 1 : -1))); if (j !== i) this.zoomer(ZOOMS[j], e); }, { passive: false });
      this.cadre.onpointerenter = () => { this.survol = true; }; this.cadre.onpointerleave = () => { this.survol = false; };
      document.addEventListener('keydown', e => { if (e.key === ' ' && this.survol && !/INPUT|TEXTAREA|SELECT|BUTTON/.test(document.activeElement?.tagName)) { e.preventDefault(); this.espace = true; this.toile.style.cursor = 'grab'; } });
      document.addEventListener('keyup', e => { if (e.key === ' ') { this.espace = false; this.toile.style.cursor = ''; } });
      this.palette = el('div', { className: 'at-ligne' });
      this.epaisseur = el('select', { title: 'Taille du crayon', onchange: () => { this.epais = +this.epaisseur.value; } }, ...[1, 2, 3, 4, 6, 10, 16].map(t => new Option('Crayon ' + t + (t > 1 ? ' cases' : ' case'), t)));
      this.couleur = el('input', { type: 'color', title: 'Changer cette couleur partout' });
      this.couleur.onfocus = () => { this.memo(); };
      this.couleur.oninput = () => { this.D.couleurs[this.lettre] = this.couleur.value; this.voir(); this.signaler(); };
      this.taille = el('select', { title: 'Taille de la grille', onchange: () => { const n = +this.taille.value; this.taille.value = this.D.taille; this.proposer(n); } }, ...TAILLES.map(t => new Option(t + ' × ' + t, t)));
      this.choix = el('div', { className: 'at-choix', hidden: true });
      racine.append(
        ligne(...this.bYeux, this.bMiroir),
        el('p', { className: 'at-titre', textContent: 'Calques, du dessus vers le fond' }), this.liste, this.aide,
        ligne(...this.bOutils, el('label', { title: 'Ce que tu dessines à gauche de l\'œil se fait aussi à droite' }, sym, 'Symétrie'), el('label', { title: 'Sans les autres pièces ni les paupières' }, seule, 'Pièce seule'), this.epaisseur, this.bZoom),
        this.cadre,
        el('p', { className: 'at-titre', textContent: 'Couleurs' }), this.palette, ligne(el('span', { className: 'at-groupe', style: 'width:auto', textContent: 'Changer la couleur choisie, partout :' }), this.couleur),
        ligne(el('button', { type: 'button', textContent: 'Annuler', title: 'Ctrl+Z', onclick: () => this.annuler() }),
          el('button', { type: 'button', textContent: 'Vider la pièce', onclick: () => { this.memo(); this.P[this.piece] = vide(this.D.taille); this.voir(); this.signaler(); } }),
          el('button', { type: 'button', textContent: 'Repartir de l\'exemple', onclick: () => { this.memo(); this.D = exemple(this.D.taille); this.choix.hidden = true; this.voir(); this.signaler(); } }),
          this.taille),
        this.choix
      );
      const t = this.toile;
      t.oncontextmenu = e => e.preventDefault();
      t.onpointerdown = e => {
        e.preventDefault(); t.setPointerCapture(e.pointerId);
        if (e.button === 1 || this.espace) { this.glisse = { x: e.clientX, y: e.clientY, l: this.cadre.scrollLeft, h: this.cadre.scrollTop }; return; }
        const [x, y] = this.caseDe(e), o = e.button === 2 ? 'gomme' : this.outil;
        if (x < 0) return;
        if (o === 'pipette') return this.pipette(x, y);
        this.memo();
        if (o === 'remplir') { this.remplir(x, y); this.voir(); return this.signaler(); }
        this.trait = { c: o === 'gomme' ? '.' : this.lettre, x, y }; this.poser(x, y, this.trait.c); this.signaler();
      };
      t.onpointermove = e => {
        if (this.glisse) { const G = this.glisse; this.cadre.scrollLeft = G.l - (e.clientX - G.x); this.cadre.scrollTop = G.h - (e.clientY - G.y); return; }
        if (!this.trait) return;
        const [x, y] = this.caseDe(e), T = this.trait; if (x < 0 || (x === T.x && y === T.y)) return;
        const n = Math.max(Math.abs(x - T.x), Math.abs(y - T.y));     // un trait continu, meme si la souris va vite
        for (let i = 1; i <= n; i++) this.poser(Math.round(T.x + (x - T.x) * i / n), Math.round(T.y + (y - T.y) * i / n), T.c);
        T.x = x; T.y = y; this.signaler();
      };
      t.onpointerup = t.onpointercancel = () => { const fin = this.trait; this.trait = null; this.glisse = null; if (fin) { this.sale = true; this.planifier(); } };
      document.addEventListener('keydown', e => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'z' && racine.offsetParent && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) { e.preventDefault(); this.annuler(); }
      });
      this.charger(D);
    }
    get P() { return this.oeil === 'droit' && this.D.droit ? this.D.droit : this.D.pieces; }
    // fixe = 'gauche' ou 'droit' : l'atelier ne montre que cet oeil (les deux yeux du visage sont dessines chacun de son cote)
    fixer(c) { this.fixe = c || null; if (c) this.oeil = c; if (c === 'droit' && !this.D.droit) this.D.droit = retourner(this.D.pieces); this.voir(); }
    charger(D) { this.D = lire(D); if (this.fixe) this.oeil = this.fixe; if (this.fixe === 'droit' && !this.D.droit) this.D.droit = retourner(this.D.pieces); if (!this.D.droit) this.oeil = 'gauche'; this.lettre = Object.keys(this.D.couleurs)[0] ?? 'a'; this.pile = []; this.voir(); }
    caseDe(e) {
      const r = this.toile.getBoundingClientRect(), n = this.D.taille, x = Math.floor((e.clientX - r.left) / r.width * n), y = Math.floor((e.clientY - r.top) / r.height * n);
      return x >= 0 && y >= 0 && x < n && y < n ? [x, y] : [-1, -1];
    }
    poser(x0, y0, c) {
      const g = this.P[this.piece], n = this.D.taille, t = this.epais, a = Math.floor((t - 1) / 2);
      const mettre = (X, y) => { if (X >= 0 && y >= 0 && X < n && y < n) g[y] = g[y].slice(0, X) + c + g[y].slice(X + 1); };
      for (let j = 0; j < t; j++) for (let i = 0; i < t; i++) {
        if (t > 2 && (i - (t - 1) / 2) ** 2 + (j - (t - 1) / 2) ** 2 > t * t / 4) continue;      // un crayon rond
        const x = x0 - a + i, y = y0 - a + j; mettre(x, y); if (this.sym) mettre(n - 1 - x, y);
      }
    }
    zoomer(z, e) {
      const c = this.cadre, r = c.getBoundingClientRect(), px = e ? e.clientX - r.left : c.clientWidth / 2, py = e ? e.clientY - r.top : c.clientHeight / 2;
      const fx = (c.scrollLeft + px) / c.scrollWidth, fy = (c.scrollTop + py) / c.scrollHeight;
      this.zoom = z; this.bZoom.value = z; this.voir();
      c.scrollLeft = fx * c.scrollWidth - px; c.scrollTop = fy * c.scrollHeight - py;
    }
    // une autre taille de grille : agrandir ou reduire le dessin, ou refaire le template d'origine, plus net
    proposer(n) {
      const D = this.D, m = D.taille, S = D.source, plus = n > m; if (n === m) return;
      const fini = nv => { this.memo(); this.D = lire(nv); if (this.fixe) this.fixer(this.fixe); if (!this.D.droit) this.oeil = 'gauche'; this.choix.hidden = true; this.voir(); this.signaler(); };
      const depuisTpl = () => { try { fini(S.tpl === EXEMPLE ? exemple(n) : this.refaire(S, n)); } catch (e) { this.choix.replaceChildren(el('span', { textContent: e.message })); } };
      const changer = () => fini({ ...redimensionner(D, n), ...(S ? { source: S } : {}) });
      const peut = S && (S.tpl === EXEMPLE || this.refaire), intact = peut && empreinte(D) === S.sig;
      if (intact) return depuisTpl();                        // rien de retouche : on refait le template, sans rien perdre
      if (plus && !peut) return changer();     // agrandir ne perd rien
      const b = (t, f) => el('button', { type: 'button', textContent: t, onclick: f });
      this.choix.replaceChildren(
        el('span', { textContent: plus ? `Passer en ${n} × ${n} :` : `Passer en ${n} × ${n} fait perdre des détails.` }),
        ...(peut ? [b(`Refaire ${S.tpl === EXEMPLE ? 'l\'exemple' : '« ' + S.tpl + ' »'} en ${n} × ${n}, bien net (tes retouches sont perdues)`, depuisTpl)] : []),
        b(plus ? 'Agrandir mon dessin, bords lissés (retouches gardées)' : 'Réduire mon dessin', changer),
        b('Annuler', () => { this.choix.hidden = true; }));
      this.choix.hidden = false;
    }
    // remplace tout le dessin (partir d'un template), en gardant de quoi annuler
    remplacer(D) { this.memo(); this.D = lire(D); this.oeil = 'gauche'; if (this.fixe) this.fixer(this.fixe); this.lettre = Object.keys(this.D.couleurs)[0] ?? 'a'; this.voir(); }
    remplir(x, y) {
      const g = this.P[this.piece].map(l => [...l]), n = this.D.taille, avant = g[y][x], c = this.outil === 'gomme' ? '.' : this.lettre;
      if (avant === c) return;
      const file = [[x, y]];
      while (file.length) { const [a, b] = file.pop(); if (a < 0 || b < 0 || a >= n || b >= n || g[b][a] !== avant) continue; g[b][a] = c; file.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]); }
      this.P[this.piece] = g.map(l => l.join(''));
    }
    pipette(x, y) {
      const ordre = [this.piece, ...PIECES.map(p => p.id).reverse()], c = ordre.map(id => this.P[id][y][x]).find(c => c !== '.');
      if (c) { this.lettre = c; this.outil = 'crayon'; this.voir(); }
    }
    memo() { this.pile.push(JSON.stringify(this.D)); if (this.pile.length > 60) this.pile.shift(); }
    annuler() { const s = this.pile.pop(); if (!s) return; this.D = JSON.parse(s); if (this.fixe) { this.oeil = this.fixe; if (this.fixe === 'droit' && !this.D.droit) this.D.droit = retourner(this.D.pieces); } if (!this.D.droit) this.oeil = 'gauche'; if (!this.D.couleurs[this.lettre]) this.lettre = Object.keys(this.D.couleurs)[0]; this.voir(); this.signaler(); }
    // au plus un rendu par image : les grandes grilles restent fluides sous le crayon
    signaler() { this.sale = true; this.planifier(); }
    planifier() {
      if (this.att) return;
      this.att = requestAnimationFrame(() => {
        this.att = 0;     // d'abord prevenir la page (elle recalcule le modele), puis montrer le rendu avec ce modele
        if (this.sale) { this.sale = false; this.muet = true; try { this.change(this.D); } finally { this.muet = false; } }
        this.voir();
      });
    }
    // les pieces d'un oeil, en une petite image d'une case par pixel
    image(ids, P = this.P) {
      const n = this.D.taille, c = (this.img?.width === n ? this.img : this.img = el('canvas', { width: n, height: n })), x = c.getContext('2d'), im = x.createImageData(n, n), d = new Uint32Array(im.data.buffer);
      const rgba = {}; for (const [k, v] of Object.entries(this.D.couleurs)) { const h = parseInt(v.slice(1), 16); rgba[k] = 0xff000000 | (h & 255) << 16 | (h >> 8 & 255) << 8 | h >> 16; }
      for (const id of ids) P[id].forEach((l, y) => { for (let i = 0; i < n; i++) { const k = l[i]; if (k !== '.') d[y * n + i] = rgba[k]; } });
      x.putImageData(im, 0, 0); return c;
    }
    voir() {
      if (this.muet) return;
      const D = this.D, n = D.taille, Z = Math.max(2, Math.floor(384 * this.zoom / n)), W = n * Z, ctx = this.ctx, P = this.P, g = P[this.piece], droit = this.oeil === 'droit';
      if (this.toile.width !== W) this.toile.width = this.toile.height = W;
      this.toile.style.width = this.toile.style.height = this.zoom === 1 ? '100%' : W + 'px';
      ctx.imageSmoothingEnabled = false;
      // dessous : le vrai rendu de l'oeil, par le meme moteur que l'ecran, a l'echelle de la grille
      let rendu = null;
      if (!this.seule && !this.trait && this.apercu && typeof Calques !== 'undefined') try {     // pendant un trait, les pieces seulement : plus rapide
        let { M, fond, e } = this.apercu(D, this.oeil); const { cx, cy } = centre(cote(D, this.oeil)), C = cas(n), s = Calques.N / (n * C);
        if (this.caches.size) M = { ...M, calques: M.calques.map(L => this.caches.has(L.nom) ? { ...L, op: 0, liens: [], halo: 0 } : L) };     // calques caches : invisibles, mais l'iris reste coupe par le fond
        this.ec ??= new Calques.Ecran(this.off = document.createElement('canvas'));
        this.ec.dessiner(M, [{ cx: (droit ? n - cx : cx) * C * s, cy: cy * C * s, s, cote: droit ? 1 : -1 }], fond, e);
        ctx.drawImage(this.off, 0, 0, W, W); rendu = true;
      } catch { rendu = null; }
      if (!rendu) {         // piece seule, ou pas de rendu possible : un damier et les pieces telles quelles
        ctx.fillStyle = '#100c16'; ctx.fillRect(0, 0, W, W); ctx.fillStyle = '#17121f';
        const q = Math.max(Z, 8); for (let y = 0; y < W; y += q) for (let x = (y / q % 2) * q; x < W; x += 2 * q) ctx.fillRect(x, y, q, q);
        ctx.drawImage(this.image(this.seule ? [this.piece] : PIECES.map(p => p.id).filter(id => !this.caches.has(id))), 0, 0, W, W);
      }
      if (Z >= 6) {
        ctx.fillStyle = 'rgba(255,255,255,.07)';
        for (let i = 1; i < n; i++) { ctx.fillRect(i * Z, 0, 1, W); ctx.fillRect(0, i * Z, W, 1); }
      }
      // le bord de la piece choisie, pour la voir meme cachee sous une autre
      const dans = (x, y) => x >= 0 && y >= 0 && x < n && y < n && g[y][x] !== '.';
      ctx.fillStyle = '#ffcb2e';
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (dans(x, y)) {
        const X = x * Z, Y = y * Z, X1 = X + Z, Y1 = Y + Z;
        if (!dans(x, y - 1)) ctx.fillRect(X, Y, X1 - X, 1); if (!dans(x, y + 1)) ctx.fillRect(X, Y1 - 1, X1 - X, 1);
        if (!dans(x - 1, y)) ctx.fillRect(X, Y, 1, Y1 - Y); if (!dans(x + 1, y)) ctx.fillRect(X1 - 1, Y, 1, Y1 - Y);
      }
      if (this.trait) return;      // pendant un trait : la grille seulement, le reste suit quand on lache
      this.bYeux.forEach(b => { b.classList.toggle('choisi', b.textContent.endsWith(this.oeil)); b.hidden = !!this.fixe; }); this.bMiroir.hidden = !D.droit || !!this.fixe;
      this.bOutils.forEach(b => b.classList.toggle('choisi', b.textContent.toLowerCase() === this.outil));
      this.aide.textContent = (D.droit || this.fixe ? '' : 'Le droit est le miroir du gauche : choisis « Œil droit » pour le dessiner à part. ') + PIECES.find(p => p.id === this.piece).aide;
      this.taille.value = n; this.epaisseur.value = this.epais;
      // les calques : vignette, nom, role, et les couleurs qu'il utilise
      const ROLES = { dessous: 'Sous tout, jamais couvert', oeil: 'Sous les paupières', iris: 'Suit le regard', pupille: 'Suit le regard', reflet: 'Suit un peu le regard', dessus: 'Par-dessus les paupières' };
      const lettres = id => [...new Set(P[id].join('').replace(/\./g, ''))];
      this.liste.replaceChildren(...[...PIECES].reverse().map(p => {
        const v = el('canvas', { width: n, height: n }); v.getContext('2d').drawImage(this.image([p.id]), 0, 0);
        const voir = el('input', { type: 'checkbox', checked: !this.caches.has(p.id), title: 'Voir ce calque sous la grille', onclick: e => e.stopPropagation(), onchange: e => { if (e.target.checked) this.caches.delete(p.id); else this.caches.add(p.id); this.voir(); } });
        const l = lettres(p.id);
        return el('div', { className: 'at-calque' + (p.id === this.piece ? ' choisi' : '') + (this.caches.has(p.id) ? ' cache' : ''), onclick: () => { this.piece = p.id; this.voir(); } },
          voir, v, el('span', {}, el('b', { textContent: p.nom }), el('small', { textContent: ROLES[p.id] + (l.length ? '' : ' · vide') })),
          el('span', { className: 'at-points' }, ...l.map(k => { const i = el('i', { title: 'Couleur ' + k }); i.style.background = D.couleurs[k]; return i; })));
      }));
      // la palette : d'abord les couleurs du calque choisi, puis les autres, puis + pour en ajouter
      const ici = lettres(this.piece), case_ = k => el('button', { type: 'button', className: 'at-c' + (k === this.lettre ? ' choisi' : ''), title: 'Couleur ' + k, style: 'background:' + D.couleurs[k], onclick: () => { this.lettre = k; if (this.outil === 'gomme' || this.outil === 'pipette') this.outil = 'crayon'; this.voir(); } });
      const autres = Object.keys(D.couleurs).filter(k => !ici.includes(k)), nom = PIECES.find(p => p.id === this.piece).nom;
      this.palette.replaceChildren(
        el('span', { className: 'at-groupe', textContent: ici.length ? 'Dans « ' + nom + ' »' : '« ' + nom + ' » est vide : choisis une couleur ci-dessous' }), ...ici.map(case_),
        el('span', { className: 'at-groupe', textContent: 'Autres couleurs' }), ...autres.map(case_));
      const libre = [...LETTRES].find(k => !D.couleurs[k]);
      if (libre) this.palette.append(el('button', { type: 'button', className: 'at-c', textContent: '+', title: 'Ajouter une couleur', onclick: () => { this.memo(); D.couleurs[libre] = '#888888'; this.lettre = libre; this.voir(); this.signaler(); } }));
      this.couleur.value = D.couleurs[this.lettre] ?? '#888888';
    }
  }

  return { PIECES, TAILLES, exemple, lire, serrer, empreinte, marquer, redimensionner, cote, centre, versTemplate, depuisModele, Atelier };
})();

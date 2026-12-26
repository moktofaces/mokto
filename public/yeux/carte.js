// Les yeux en calques, en binaire pour la carte : un modele prepare (Calques.preparer) <-> un bloc d'octets.
// Le site resout les templates et les dessins ; la carte ne recoit que le resultat. Meme format que YeuxC, CalqueC et LienC dans moteur.h.
// Entete de 60 octets, puis 88 par calque, puis les liens (12), les points (2 flottants) et les grilles (palette, puis cases). Positions depuis le debut du bloc.
const CarteYeux = (() => {
  const VERSION = 1, ENTETE = 60, CALQUE = 88, LIEN = 12, FORMES = { rond: 0, rect: 1, anneau: 2, etoile: 3, poly: 3, pixels: 4 };
  const FLOTTANTS = ['x', 'y', 'rot', 'op', 'suit', 'pas', 'halo', 'etx', 'ety'], MAXARETES = 256;
  const nombre = c => c[0] << 16 | c[1] << 8 | c[2], couleur = n => [n >> 16 & 255, n >> 8 & 255, n & 255], RIEN = 0xFFFFFFFF, al = n => n + 3 & ~3;

  function coder(M) {
    const n = M.calques.length, suite = []; let fin = ENTETE + n * CALQUE;
    const ajouter = u8 => { const o = fin; suite.push([o, u8]); fin += al(u8.length); return o; };
    const lignes = M.calques.map(L => {
      const li = new Uint8Array(L.liens.length * LIEN), dl = new DataView(li.buffer);
      L.liens.forEach((l, i) => { li[i * LIEN] = Calques.VARS.indexOf(l.si); li[i * LIEN + 1] = Calques.PROPS.indexOf(l.alors); dl.setFloat32(i * LIEN + 4, l.fois, true); dl.setFloat32(i * LIEN + 8, l.autour, true); });
      const r = { f: FORMES[L.forme], n: 0, h: 0, abc: [0, 0, 0], d: (L.paupiere ? 1 : 0) | (L.miroir ? 2 : 0) | (L.lueur ? 4 : 0) | (L.contour ? 8 : 0) | (L.degrade ? 16 : 0) | (L.degrade?.radial ? 32 : 0), liens: ajouter(li), donnees: 0 };
      if (r.f === 0) r.abc = [L.rx, L.ry, 0];
      else if (r.f === 1) r.abc = [L.w, L.h, L.a];
      else if (r.f === 2) r.abc = [L.r, L.e, 0];
      else if (r.f === 3) { r.n = L.px.length; r.donnees = ajouter(new Uint8Array(new Float32Array(L.px.flatMap((x, i) => [x, L.py[i]])).buffer)); }
      else {                                          // la palette (case vide = 0), puis les cases : 4 bits jusqu'a 15 couleurs, 8 au-dela
        const lettres = Object.keys(L.pal), large = lettres.length > 15, np = large ? 256 : 16, pas = large ? L.W : L.W + 1 >> 1, u = new Uint8Array(np * 4 + pas * L.H), dv = new DataView(u.buffer);
        if (large) r.d |= 64; r.abc = [L.case, 0, 0]; r.n = L.W; r.h = L.H;
        lettres.slice(0, 255).forEach((k, i) => dv.setUint32(i * 4 + 4, nombre(L.pal[k]), true));
        L.g.forEach((l, y) => { for (let x = 0; x < l.length; x++) { const v = lettres.indexOf(l[x]) + 1, p = np * 4 + y * pas; if (large) u[p + x] = v; else u[p + (x >> 1)] |= v << (x & 1) * 4; } });
        r.donnees = ajouter(u);
      }
      return r;
    });
    const a = new Uint8Array(fin), dv = new DataView(a.buffer), P = M.paup, B = M.boite;
    a.set([VERSION, n, M.base & 255, M.dernier & 255, M.clin === 'ecrase' ? 1 : 0]);
    [B.rx, B.ry, B.suit, P.ep, P.kh, P.kb, P.ki, P.courbe, P.max, P.pas].forEach((v, i) => dv.setFloat32(8 + i * 4, v, true));
    dv.setUint32(48, P.couleur ? nombre(P.couleur) : RIEN, true); dv.setUint32(52, P.bord ? nombre(P.bord) : RIEN, true); dv.setUint32(56, fin, true);
    M.calques.forEach((L, i) => {
      const r = lignes[i], o = ENTETE + i * CALQUE; a.set([r.f, r.d, L.dans & 255, L.liens.length], o); dv.setUint16(o + 4, r.n, true); dv.setUint16(o + 6, r.h, true);
      [...FLOTTANTS.map(k => L[k]), ...r.abc, L.ext, L.demi, L.contour?.e ?? 0].forEach((v, k) => dv.setFloat32(o + 8 + k * 4, v, true));
      [nombre(L.couleur), L.contour ? nombre(L.contour.c) : 0, L.degrade ? nombre(L.degrade.c) : 0, r.liens, r.donnees].forEach((v, k) => dv.setUint32(o + 68 + k * 4, v, true));
    });
    for (const [o, u] of suite) a.set(u, o);
    return a;
  }

  // l'inverse, pour la page de la carte ; null si le bloc n'est pas lisible
  function decoder(a) {
    try {
      const dv = new DataView(a.buffer, a.byteOffset, a.byteLength), f = p => dv.getFloat32(p, true), u = p => dv.getUint32(p, true), s = v => v << 24 >> 24, n = a[1]; if (a[0] !== VERSION || !n || n > 16) return null;
      const M = { base: s(a[2]), dernier: s(a[3]), clin: a[4] ? 'ecrase' : 'paupiere', boite: { rx: f(8), ry: f(12), suit: f(16) },
        paup: { ep: f(20), kh: f(24), kb: f(28), ki: f(32), courbe: f(36), max: f(40), pas: f(44), couleur: u(48) === RIEN ? null : couleur(u(48)), bord: u(52) === RIEN ? null : couleur(u(52)) } };
      M.calques = Array.from({ length: n }, (_, i) => {
        const o = ENTETE + i * CALQUE, d = a[o + 1], np = dv.getUint16(o + 4, true), L = { forme: ['rond', 'rect', 'anneau', 'poly', 'pixels'][a[o]], paupiere: !!(d & 1), miroir: !!(d & 2), lueur: !!(d & 4), dans: s(a[o + 2]) }, D = u(o + 84);
        FLOTTANTS.forEach((k, j) => { L[k] = f(o + 8 + j * 4); }); const [x, y, z, ext, demi, e] = [9, 10, 11, 12, 13, 14].map(j => f(o + 8 + j * 4)); L.ext = ext; L.demi = demi;
        L.couleur = couleur(u(o + 68)); L.contour = d & 8 ? { c: couleur(u(o + 72)), e } : null; L.degrade = d & 16 ? { c: couleur(u(o + 76)), radial: !!(d & 32) } : null;
        L.liens = Array.from({ length: a[o + 3] }, (_, j) => { const p = u(o + 80) + j * LIEN; return { si: Calques.VARS[a[p]], alors: Calques.PROPS[a[p + 1]], fois: f(p + 4), autour: f(p + 8) }; });
        if (a[o] === 0) { L.rx = x; L.ry = y; } else if (a[o] === 1) { L.w = x; L.h = y; L.a = z; } else if (a[o] === 2) { L.r = x; L.e = y; }
        else if (a[o] === 3) { L.px = []; L.py = []; for (let j = 0; j < np; j++) { L.px.push(f(D + j * 8)); L.py.push(f(D + j * 8 + 4)); } }
        else {                                        // une "lettre" par couleur, comme dans un modele
          const large = d & 64, nc = large ? 256 : 16, W = np, H = dv.getUint16(o + 6, true), pas = large ? W : W + 1 >> 1; L.case = x; L.W = W; L.H = H; L.pal = {};
          for (let j = 1; j < nc; j++) L.pal[String.fromCharCode(256 + j)] = couleur(u(D + j * 4));
          L.g = Array.from({ length: H }, (_, r) => { let t = ''; for (let c = 0; c < W; c++) { const p = D + nc * 4 + r * pas, v = large ? a[p + c] : a[p + (c >> 1)] >> (c & 1) * 4 & 15; t += v ? String.fromCharCode(256 + v) : '.'; } return t; });
        }
        return L;
      });
      return M;
    } catch { return null; }
  }

  // la carte garde au plus 256 aretes de polygone par visage : au-dela, elle dessine l'oeil classique
  const aretes = M => M.calques.reduce((s, L) => s + (L.px?.length ?? 0), 0);
  return { coder, decoder, aretes, MAXARETES };
})();

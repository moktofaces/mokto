// Moteur de visages : meme logique que firmware/mokto/moteur.h
const Mokto = (() => {
  const N = 240, U = 120;                            // pixels de l'ecran ; unites des yeux et de la bouche
  // ---- humeurs : des fiches de reglages, les memes que dans moteur.h. Un numero officiel ne change jamais. ----
  // [minimum, maximum, valeur par defaut] ; centiemes, sauf sourire, ouvert, duree et alea en dixiemes
  const REGLAGES = { haut: [0, 100, 10], bas: [0, 60, 0], incl: [-100, 100, 0], sourire: [-100, 100, 30], ouvert: [0, 200, 0], large: [20, 150, 100], pupille: [15, 90, 55], oeil: [-100, 100, 0], rx: [-100, 100, 0], ry: [-100, 100, 0], regard: [0, 100, 100], clin: [0, 50, 10], vitesse: [1, 30, 9], souffle: [0, 100, 0], souffleV: [0, 200, 0], duree: [5, 250, 50], alea: [0, 250, 50], poids: [0, 9, 1], forme: [0, 1, 0], drapeaux: [0, 7, 0] };
  // une humeur peut avoir de 2 a 6 etapes, jouees en boucle (ou une seule fois : drapeau 4) ; la premiere est aussi la pose de la fiche
  const POSE = ['haut', 'bas', 'incl', 'sourire', 'ouvert', 'large', 'pupille', 'oeil', 'rx', 'ry'], TEMPS = { tenue: [0, 100, 5], passage: [0, 100, 4], effet: [0, 3, 0], bx: [-100, 100, 0], coin: [-100, 100, 0], tire: [0, 100, 0] }, MAXE = 6;      // tenue et passage en dixiemes de seconde ; effet : 0 doux, 1 sec, 2 rebond, 3 tremblement ; la bouche : bx de cote, coin en coin, tire la langue
  const fiche = (num, code, nom, r) => ({ ...Object.fromEntries(Object.entries(REGLAGES).map(([k, v]) => [k, v[2]])), num, code, nom, base: num, ...r });
  const HUMEURS = [fiche(0, 'neutre', 'Neutre', { poids: 3 }), fiche(1, 'content', 'Content', { haut: 2, bas: 26, sourire: 100, ouvert: 90, large: 110, poids: 2 }), fiche(2, 'fache', 'Fâché', { haut: 20, bas: 6, incl: 55, sourire: -80, ouvert: 40 }),
    fiche(3, 'surpris', 'Surpris', { haut: 0, sourire: 0, ouvert: 140, large: 50, pupille: 40, duree: 25, alea: 0, drapeaux: 1 }), fiche(4, 'dodo', 'Dodo', { haut: 100, sourire: 20, ouvert: 30, large: 40, regard: 0, souffle: 20, souffleV: 18, drapeaux: 2 })];
  const ALIAS = {};                                  // ancien code d'une custom -> code officiel
  function verifierHumeur(h) {                       // fiche venue d'ailleurs : renvoie une fiche propre, ou null
    if (!h || typeof h !== 'object' || typeof h.code !== 'string' || !/^[a-z][a-z0-9]{2,14}$/.test(h.code) || h.code === 'auto') return null;
    const r = { num: Number.isInteger(h.num) && h.num >= 0 && h.num < 100 ? h.num : 255, code: h.code, nom: [...String(h.nom ?? '').replace(/[\u0000-\u001f<>]/g, '').trim()].slice(0, 20).join('') || h.code, auteur: String(h.auteur ?? '').slice(0, 24), base: Number.isInteger(h.base) && h.base >= 0 && h.base < 100 ? h.base : 0 };
    if (r.num < 100 && !/^[a-z]+$/.test(r.code)) return null;
    for (const k in REGLAGES) { const [a, b, d] = REGLAGES[k], v = h[k] ?? d; if (typeof v !== 'number' || !(v >= a && v <= b)) return null; r[k] = Math.round(v); }
    r.etapes = []; if (h.etapes !== undefined) { if (!Array.isArray(h.etapes) || h.etapes.length > MAXE) return null; if (h.etapes.length > 1) for (const e of h.etapes) { const o = {}; for (const k of [...POSE, ...Object.keys(TEMPS)]) { const [a, b, d] = REGLAGES[k] ?? TEMPS[k], v = e?.[k] ?? d; if (typeof v !== 'number' || !(v >= a && v <= b)) return null; o[k] = Math.round(v); } r.etapes.push(o); } }
    if (r.etapes.length) for (const k of POSE) r[k] = r.etapes[0][k]; return r;
  }
  function chargerHumeurs(officielles, alias) {      // celles ajoutees depuis, donnees par le serveur
    for (const o of Array.isArray(officielles) ? officielles : []) { const h = verifierHumeur(o); if (!h || h.num < 5 || h.num > 99) continue; const i = HUMEURS.findIndex(x => x.num === h.num); if (i >= 0) HUMEURS[i] = h; else if (!HUMEURS.some(x => x.code === h.code)) HUMEURS.push(h); }
    HUMEURS.sort((a, b) => a.num - b.num);
    for (const [de, vers] of Object.entries(alias ?? {})) if (/^[a-z][a-z0-9]{2,14}$/.test(de) && HUMEURS.some(h => h.code === vers)) ALIAS[de] = vers;
  }
  const trouver = (c, plus = []) => { const s = String(c).toLowerCase(); return (/^\d+$/.test(s) ? HUMEURS.find(h => h.num === +s) : [...HUMEURS, ...plus].find(h => h.code === s) ?? HUMEURS.find(h => h.code === ALIAS[s])) ?? null; };
  // des yeux propres a une humeur : la cle qui convient a cette fiche, parmi les codes prevus par le visage, ou '' pour ceux de tous les jours.
  // Une humeur sans yeux a elle prend ceux de son officielle de secours (base) : « Etourdi », bati sur surpris, a les yeux de surpris.
  const cleYeux = (cles, f) => { if (!cles.length) return ''; const c = x => cles.includes(x) ? x : cles.find(k => ALIAS[k] === x); return c(f.code) ?? c(HUMEURS.find(h => h.num === f.base)?.code) ?? ''; };
  const cible = f => [f.haut / 100, f.bas / 100, f.incl / 100, f.sourire / 10, f.ouvert / 10, f.large / 100, f.pupille / 100, f.oeil / 100, f.rx / 100, f.ry / 100, (f.bx ?? 0) / 100, (f.coin ?? 0) / 100, (f.tire ?? 0) / 100], MINI = [0, 0, -1, -10, 0, .2, .15, -1, -1, -1, -1, -1, 0], MAXI = [1, .6, 1, 10, 20, 1.5, .9, 1, 1, 1, 1, 1, 1];
  function jouer(f, ms) {                            // la pose d'une humeur animee, ms apres son debut
    const l = f.etapes, n = l.length; let total = 0; for (const e of l) total += (e.tenue + e.passage) * 100; const bout = total - l[0].passage * 100; let u, i = 0, x = 1;
    if (f.drapeaux & 4 && ms >= bout) { i = n - 1; u = 0; } else { u = total ? ms % total : 0; while (u >= l[i].tenue * 100) { u -= l[i].tenue * 100; i = (i + 1) % n; const q = l[i].passage * 100; if (u < q) { x = u / q; break; } u -= q; if (!i) break; } }
    const e = l[i], c = cible(e); if (x < 1) { const a = cible(l[(i + n - 1) % n]), m = e.effet === 1 ? 1 : e.effet === 2 ? 1 - Math.exp(-5 * x) * Math.cos(11 * x) : x * x * (3 - 2 * x); for (let j = 0; j < 13; j++) c[j] = a[j] + (c[j] - a[j]) * m; }
    if (e.effet === 3) { c[8] += .12 * sin(ms * .047); c[3] += .9 * sin(ms * .061); c[2] += .06 * sin(ms * .053); }
    for (let j = 0; j < 13; j++) c[j] = max(MINI[j], min(MAXI[j], c[j])); return c;
  }
  // lumiere pleine (lueur 2) : l'oeil est une lampe, sans pupille ni paupiere ; sa couleur suit l'humeur (numero de base), au neutre c'est le blanc de l'oeil
  const TEINTES = [0, 0x4CF08C, 0xFF2814, 0x28D2FF, 0x1E3C96], FONDU = 500;
  const ent = v => Math.floor(v + .5), tr = Math.trunc, { abs, sqrt, sin, min, max } = Math;
  const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const coul = h => parseInt(h.slice(1), 16);
  const mix = (a, b, t) => ((((a & 0xFF00FF) * (256 - t) + (b & 0xFF00FF) * t) / 256) & 0xFF00FF) | ((((a >> 8 & 255) * (256 - t) + (b >> 8 & 255) * t) >> 8) << 8);
  const borne = v => v < 0 ? 0 : v > 256 ? 256 : v, couv = d => borne(d * 16 + 128);
  const sh = (a, n) => Math.floor(a / 2 ** n);       // decalage sur de grands entiers
  const vers = k => (0xFF000000 | (k & 255) << 16 | k & 0xFF00 | k >> 16) >>> 0;

  // calques : 1 octet = 3 bits de longueur + 5 bits de couleur, en base64 ; les anciens dessins en 120 x 120 sont agrandis
  function decoder(s) {
    const o = atob(s), a = new Uint8Array(N * N); let i = 0;
    for (let j = 0; j < o.length && i < a.length; j++) { const c = o.charCodeAt(j), n = (c >> 5) + 1; a.fill(c & 31, i, i + n); i += n; }
    if (i > U * U + 24) return a;
    const g = new Uint8Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) g[y * N + x] = a[(y >> 1) * U + (x >> 1)]; return g;
  }
  function encoder(a) {
    const s = [];
    for (let i = 0; i < a.length;) { let n = 1; while (n < 8 && i + n < a.length && a[i + n] === a[i]) n++; s.push(String.fromCharCode((n - 1) << 5 | a[i])); i += n; }
    return btoa(s.join(''));
  }

  function coeur(rp, x, y) {                         // distance au bord : un carre sur la pointe et deux ronds
    const a = tr(rp * 80 / 100), r = a * 181 >> 8; x = abs(x); y -= tr(a / 10);
    const u = x - tr(a / 2), w = y + tr(a / 2); return max((a - x - abs(y)) * 181 >> 8, tr((r * r - u * u - w * w) / (2 * r + 1)));
  }

  // styles de bouche : leur nombre, et ceux ou quelque chose se dessine par-dessus (moustache, dents de lapin, canines, bulle...)
  const STYLES = 30, POIL = [8, 16, 21, 22, 24, 26, 28, 29];

  class Acteur {
    constructor(canvas) {
      canvas.width = canvas.height = N; this.cv = canvas; this.x = canvas.getContext('2d');
      this.im = this.x.createImageData(N, N); this.px = new Uint32Array(this.im.data.buffer); this.fd = new Uint32Array(N * N);
      this.humeur = 0; this.t = 0; this.fin = 0; this.pc = 500 + Math.random() * 3000; this.pr = 800;
      this.gx = this.gy = this.cgx = this.cgy = this.clin = 0; this.p = cible(HUMEURS[0]); this.v = null; this.hp = this.hc = 0;
    }
    get fiche() { return typeof this.humeur === 'object' ? this.humeur : HUMEURS[this.humeur] ?? HUMEURS[0]; }      // humeur : une position, ou directement une fiche
    charger(v) {                                     // v : visage decode (fond/devant en Uint8Array)
      this.v = v; const pal = v.pal.map(coul);
      const c = o => Object.fromEntries(Object.entries(o).map(([k, w]) => [k, typeof w === 'string' && w[0] === '#' ? coul(w) : w]));
      this.yeux = v.yeux.map(c); this.bo = v.bouche && c(v.bouche);
      for (let i = 0; i < N * N; i++) this.fd[i] = pal[v.devant[i] || v.fond[i]] ?? pal[0];
      const g = this.g = [2, 4, 8].includes(v.grain) ? v.grain : 1; this.cx = Int16Array.from({ length: N }, (_, i) => (i - i % g) * 16 + g * 8); this.bord = max(v.zoom ? min(56, tr(2228224 / v.zoom)) : 34, g * 8); this.trait = max(v.zoom ? min(140, tr(2359296 / v.zoom)) : 36, g * 12);      // taille des pixels : yeux et bouche sont calcules au centre de chaque pixel
      this.tout = true;
    }
    lampe(blanc) {                                   // couleur d'une lumiere pleine : fondu entre deux humeurs, baisse au clignement
      const age = this.t - this.debut, th = this.jouee && age < FONDU ? tr(age * 256 / FONDU) : 256, c = h => TEINTES[h] || blanc;
      return mix(mix(c(this.hp), c(this.hc), th), 0, ent(this.clin * 200));
    }
    lueur(k, oui) { return oui ? mix(0, k, ent((.94 + .06 * sin(this.t * .004)) * 256)) : k; }
    zone(a, b, c, d) { const g = this.g; a &= -g; b &= -g; c = c + g - 1 & -g; d = d + g - 1 & -g; this.X0 = max(0, min(this.X0, a)); this.Y0 = max(0, min(this.Y0, b)); this.X1 = min(N, max(this.X1, c)); this.Y1 = min(N, max(this.Y1, d)); }
    preparer() {
      const p = this.p, fi = this.fiche, dort = fi.drapeaux & 2; this.X0 = this.Y0 = N; this.X1 = this.Y1 = 0;
      this.o = this.yeux.map(e => {
        const nu = e.ri <= 1, p0 = nu ? min(1, p[0] * 2.2) : p[0], p1 = nu ? min(.6, p[1] * 1.5) : p[1];      // sans iris, le blanc seul porte l'expression : paupieres amplifiees
        const RX = e.rx * 32, RY = e.ry * 32, ri = e.ri * 32, rp = max(16, ent(ri * p[6])), f = min(1, max(p0 + (p[7] * e.cote > 0 ? abs(p[7]) : 0), this.clin)); let s = f < .6 ? 0 : (f - .6) / .4; s = s * s * (3 - 2 * s);
        const h0 = ent(RY * (-1.12 + f * 1.5)), hk = ent(RY * (.22 - .5 * f)), bas = RY * (1.12 - p1 * 1.7), bk = p1 * RY * .9; let sl = ent(p[2] * 256); if (e.cote) sl *= -e.cote;
        this.zone(e.x * 2 - e.rx * 2 - 4, e.y * 2 - e.ry * 2 - 4, e.x * 2 + e.rx * 2 + 4, e.y * 2 + e.ry * 2 + 4);
        return { x: e.x * 32, y: e.y * 32, rx: RX, ry: RY, ax: tr(268435456 / (RX * RX)), ay: tr(268435456 / (RY * RY)), rm: min(RX, RY), ri, inv: tr(32768 / ri), rp: tr(rp), invp: tr(32768 / rp), fente: e.fente && !(fi.drapeaux & 1) && !fi.forme, coeur: fi.forme === 1,
          ix: ent(this.gx * (RX - ri * .6)), iy: ent(this.gy * (RY - ri * .6)), h0, hk, sl, b0: ent(bas + (h0 - bas) * s), bk: ent(bk + (-hk - bk) * s), seul: !e.cote, plein: e.lueur === 2, nu, blanc: this.lueur(e.lueur === 2 ? this.lampe(e.blanc) : e.blanc, e.lueur), iris: e.iris, sombre: mix(e.iris, 0x08060C, 130), paup: e.paup, trt: e.trt };
      });
      const m = this.bo; this.b = null; if (!m) return; const E = (m.ep ?? 100) / 100, HT = (m.haut ?? 100) / 100, D = (m.dents ?? 100) / 100;      // reglages de forme : epaisseur, hauteur, taille des dents
      const bx = p[10], b = this.b = { style: m.style, x: m.x * 2 + bx * m.w, trt: m.style === 4 || m.style === 5 || m.style === 10 || m.style === 17 ? this.lueur(m.trt, m.lueur) : m.trt, dedans: this.lueur(m.dedans, m.lueur), dent: m.dent, langue: m.langue, tire: 0, rose: m.langue !== m.dedans ? m.langue : 0xFF7088 }, bi = ent(b.x), db1 = bx ? 1 : 0, Y = m.y * 2, cour = p[3] * 2 * HT; let op = p[4] * 2 * HT;
      if (m.style === 4 || m.style === 5) {
        const pas = m.w * .5 * p[5]; let mx = 0; b.hx = []; b.hy = []; b.hh = [];
        for (let i = -4; i <= 4; i++) { const q = i * i / 16, h = m.style === 5 ? (p[4] > 2 ? abs(sin(this.t * .006 + i * 1.7)) * op * .45 : 0) + 2 : op * .5 * (1 - q); b.hx.push(ent((b.x + i * pas) * 16)); b.hy.push(ent((Y + cour * .8 * (.5 - q) + p[11] * .35 * pas * i) * 16)); b.hh.push(ent(h * 16)); mx = max(mx, ent(h * 16)); }
        b.pas = max(1, ent(pas * 16)); b.r = max(this.g > 1 ? this.g * 8 : 0, ent((m.style === 5 ? min(44, tr(b.pas * 2 / 5) + 1) : 74) * E)); const e = 28 + tr(mx / 16) + (E > 1 || HT > 1 ? 16 : 0) + ent(abs(p[11]) * 1.4 * pas); b.y0 = Y - e & -this.g; b.y1 = Y + e + this.g - 1 & -this.g; const ex = (E > 1 ? 12 : 8) + db1; this.zone(bi - ent(4 * pas) - ex, b.y0, bi + ent(4 * pas) + ex, b.y1); return;
      }
      const w = max(8, m.w * 2 * p[5]), ep = max(3.2, this.g * .6) * E, ex = (E > 1 ? ent(ep / 2) : 0) + db1, pen = p[11] * .35 * w; if (m.lueur && op < 12 && !dort) op = 12;
      const rond = op > 8 ? max(0, 1 - abs(p[3]) / 4) : 0; let lo = N * 16, hi = 0;
      b.tire = m.style === 9 || p[12] > .02;
      for (const k of ['haut', 'bas', 'dh', 'db', 'lg', 'oh', 'ob', 'lh', 'lb', 'lc']) b[k] = new Int16Array(N);
      if (m.style > 5 && m.style !== 9) {                // les formes a part, meme calcul dans moteur.h
        const abso = m.style < 14 || POIL.includes(m.style);       // dh et db : des hauteurs sur l'ecran, ou des tailles de dents
        for (let x = 0; x < N; x++) { b.oh[x] = 1; b.dh[x] = 32; b.db[x] = -32; if (this[m.style > 20 ? 'forme3' : m.style > 11 ? 'forme2' : 'forme'](m.style, b, x, w, ep, op, cour, Y, HT, D, m.langue !== m.dedans, pen)) { if (b.tire) hi = max(hi, this.tirer(m.style, b, x, w, ep, op, HT, p[12], Y + cour * .25, pen)); lo = min(lo, b.oh[x] < b.ob[x] ? b.oh[x] : lo, abso && b.dh[x] < b.db[x] ? b.dh[x] : lo); hi = max(hi, b.oh[x] < b.ob[x] ? b.ob[x] : 0, abso && b.dh[x] < b.db[x] ? b.db[x] : 0); } }
        b.y0 = tr(lo / 16) - 2 & -this.g; b.y1 = tr(hi / 16) + 1 + this.g & -this.g; this.zone(bi - ent(w) - 6 - ex, b.y0, bi + ent(w) + 6 + ex, b.y1); return;
      }
      for (let x = 0; x < N; x++) {
        const d = this.cx[x] / 16 - b.x, a = abs(d); b.oh[x] = 1; if (a > w + ep) continue;
        const c = min(a, w), q = c * c / (w * w), arc = sqrt(1 - q) * .5 * rond, s = cour * (.5 - q), pente = abs(cour * 2 * c / (w * w)), y = Y + pen * max(-1, min(1, d / w)), H = y - op * .3 + s * (op > 8 ? .6 : 1) - op * arc, B = y - op * .3 + s + op * ((1 - q) * (1 - rond) + arc);
        const e = a > w + .001 ? sqrt(ep * ep - (a - w) * (a - w)) : ep * sqrt(1 + pente * pente);
        b.haut[x] = ent(H * 16); b.bas[x] = ent(B * 16); b.oh[x] = ent((H - e) * 16); b.ob[x] = ent((B + e) * 16);
        let dh = 0, db = 0, lg = 0;
        if (m.style === 1) dh = 9 * D;
        if (m.style === 2) db = max(0, (1 - abs(a - w * .55) / (9 * D)) * 18 * D);
        if (m.style === 3) { const mi = 20 * D, z = (d + mi * 24) % (mi * 2), l = z < mi ? z : z - mi, g = l < 3 * D || l > 17 * D ? 0 : 11 * D; if (z < mi) dh = g; else db = g; }
        if (m.langue !== m.dedans && c < w * .62) lg = op * .45 * sqrt(1 - c * c / (w * w * .3844));
        b.dh[x] = ent(dh * 16); b.db[x] = ent(db * 16); b.lg[x] = ent(lg * 16);
        lo = min(lo, b.oh[x] - (m.style === 2 ? b.db[x] : 0)); hi = max(hi, b.ob[x]); if (b.tire) hi = max(hi, this.tirer(m.style, b, x, w, ep, op, HT, p[12], Y + cour * .25, pen));
      }
      b.y0 = tr(lo / 16) - 2 & -this.g; b.y1 = tr(hi / 16) + 1 + this.g & -this.g; this.zone(bi - ent(w) - 6 - ex, b.y0, bi + ent(w) + 6 + ex, b.y1);
    }
    // une colonne de la langue tiree : lh son haut, lb son bas, lc le bas de son contour ; toujours sortie pour le style 9, ailleurs c'est l'humeur qui la sort
    tirer(st, b, x, w, ep, op, HT, tire, Y, pen) {
      const a = abs(this.cx[x] - ent(b.x * 16)), tw = w * (st === 8 || st === 11 || st === 12 ? .3 : .4), r = st === 9 ? 1 : min(1, tire * 4), tl = tw * (.7 + min(op, 20) * .02) * HT * 1.1 * (st === 9 ? 1 + .6 * tire : 1.3 * tire), v = a / ent(tw * 16), z = a / ent((tw + ep * r) * 16), h = b.haut[x], s = b.bas[x], j = st === 6 || st === 10 || st === 14 || st === 15 || st === 17 ? ent((Y + pen * max(-1, min(1, (this.cx[x] / 16 - b.x) / w))) * 16) : s;      // j : d'ou pend la langue ; une ligne droite sous les levres en vagues
      b.lh[x] = s - ent((s - h) * .5 * r); b.lb[x] = v < 1 ? max(s, j + ent(tl * 16 * sqrt(1 - v * v))) : -32; return b.lc[x] = z < 1 ? max(s, j + ent((tl + ep * r) * 16 * sqrt(1 - z * z))) : -32;
    }
    // une colonne des bouches a part : 6 chat, 7 bec, 8 moustache, 10 zigzag, 11 ronde ; faux si elle est vide
    forme(st, b, x, w, ep, op, cour, Y, HT, D, lang, pen) {
      const d = this.cx[x] / 16 - b.x, a = abs(d); Y += pen * max(-1, min(1, d / w)); let H, B, eh, eb, lg = 0;
      if (st === 11) {
        const rw = max(5, w * .45), rh = max(3, w * .3 * HT + op * .35); if (a > rw + ep) return false;
        const c = min(a, rw), q = c * c / (rw * rw), z = a / (rw + ep), s = Y + cour * .3 * (.5 - q), i = rh * sqrt(1 - q), o = (rh + ep) * sqrt(1 - z * z); H = s - i; B = s + i; eh = eb = o - i;
        if (lang && a < rw * .7) lg = rh * .8 * sqrt(1 - a * a / (rw * rw * .49));
      } else if (st === 8) {                             // la moustache (dh, db) cache le haut d'une petite bouche
        const th = w * .2 * HT, w2 = w * .5; if (a > w && a > w2 + ep) return false;
        if (a <= w) { const u = a / w, q = u * u, l = Y + th * 2.2 * u * (1 - u) - th * 1.6 * q * u - cour * .35 * q, h = th * (1 - q) * (.55 + 1.3 * u); b.dh[x] = ent((l - h) * 16); b.db[x] = ent((l + h) * 16); }
        if (a > w2 + ep) return true;
        const c = min(a, w2), q = c * c / (w2 * w2), pente = abs(cour * c / (w2 * w2)); H = Y + th * 1.5 + 3 + cour * .5 * (.5 - q); B = H + op * .6 * (1 - q); eh = eb = a > w2 + .001 ? sqrt(ep * ep - (a - w2) * (a - w2)) : ep * sqrt(1 + pente * pente);
      } else {
        if (a > w + ep) return false;
        const c = min(a, w), u = c / w, q = c * c / (w * w); let pente;
        if (st === 6) {
          const v = 2 * u - 1, lob = w * .32 * HT; H = Y + cour * .5 * (.5 - q) + lob * (.5 - v * v); B = H; pente = abs(4 * v * lob / w + cour * c / (w * w));
          if (c < w * .62) { const z = 1 - c * c / (w * w * .3844); B = H + op * z; if (lang) lg = op * .5 * z; }
        } else if (st === 7) {                           // le bec (dh, db), fendu de haut en bas
          const k = (1 - u) * (1 + .6 * u); H = Y + cour * .6 * (.5 - q); B = H + op * .8 * (1 - q); b.dh[x] = ent((H - w * .55 * HT * k) * 16); b.db[x] = ent((B + w * .3 * HT * k) * 16); pente = .55 * HT * (.4 + 1.2 * u);
        } else {
          const per = max(8, 28 * D), z = (d + per * 60) % per / per, l = Y + cour * (.5 - q) + 7 * HT * (z < .5 ? 4 * z - 1 : 3 - 4 * z), o = op * .4 * (1 - q); H = l - o; B = l + o; pente = 28 * HT / per;
        }
        eh = eb = a > w + .001 ? sqrt(ep * ep - (a - w) * (a - w)) : ep * sqrt(1 + pente * pente);
      }
      b.haut[x] = ent(H * 16); b.bas[x] = ent(B * 16); b.lg[x] = ent(lg * 16);
      if (st === 7) { b.oh[x] = min(b.haut[x], b.dh[x]) - ent(eh * 16); b.ob[x] = max(b.bas[x], b.db[x]) + ent(eb * 16); } else { b.oh[x] = ent((H - eh) * 16); b.ob[x] = ent((B + eb) * 16); }
      return true;
    }
    // les bouches 12 a 20 : 12 coeur, 13 levres, 14 cousue, 15 dents serrees, 16 lapin, 17 vague, 18 requin, 19 grand rire, 20 en coin
    forme2(st, b, x, w, ep, op, cour, Y, HT, D, lang, pen) {
      const d = this.cx[x] / 16 - b.x, a = abs(d), w1 = w + ep, c = min(a, w), u = c / w, q = u * u, t = max(-1, min(1, d / w)); Y += pen * t;
      let H = Y, B = Y, eh = 0, eb = 0, lg = 0, pente = 0; if (a > w1) return false;
      const bout = a > w + .001 ? sqrt(ep * ep - (a - w) * (a - w)) : 0, s = cour * (.5 - q), rd = sqrt(max(0, 1 - q)), z1 = a / w1, rd1 = sqrt(max(0, 1 - z1 * z1));
      if (st === 12) {                          // coeur
        const RW = max(6, w * .5), rh = max(5, w * .42 * HT + op * .35), r1 = RW + ep; if (a > r1) return false;
        const k = min(a, RW) / RW, k1 = a / r1, v = 2 * k - 1, v1 = 2 * k1 - 1, y = Y - rh * .15 + cour * .2 * (.5 - k * k);      // le contour est le meme coeur, plus grand
        H = y - rh * .55 * sqrt(1 - v * v); B = y + rh * (1 - k) * (1 + .55 * k);
        eh = max(ep * (1 - k), H - y + (rh * .55 + ep) * sqrt(max(0, 1 - v1 * v1))); eb = max(0, y + (rh + ep * 1.5) * (1 - k1) * (1 + .55 * k1) - B);
        if (lang && k < .6) lg = rh * .45 * sqrt(1 - k * k / .36);
      } else if (st === 13) {                   // levres (dh, db), fendues comme le bec
        const k = min(1, u * 3.5), arc = .7 + .3 * k * k * (3 - 2 * k); H = Y + cour * .5 * (.5 - q); B = H + op * .7 * (1 - q);
        b.dh[x] = ent((H - w * .27 * HT * (1 - q) * arc) * 16); b.db[x] = ent((B + w * .34 * HT * (1 - q)) * 16); pente = .6 * HT * u;
        eh = eb = bout > 0 ? bout : ep * sqrt(1 + pente * pente);
      } else if (st === 14) {                   // cousue : une ligne et des points de couture
        const per = max(9, 20 * D), z = ((d + per * 60.5) % per) - per * .5, l = Y + s, o = op * .35 * (1 - q), e1 = max(ep * .7037, this.g * .5337); pente = abs(cour * 2 * u / w); eh = eb = bout > 0 ? bout : ep * sqrt(1 + pente * pente);
        if (abs(z) <= e1 && a < w) { H = B = l; eh = eb = o + ep * .5 + 7 * HT * (.6 + .4 * sqrt(1 - z * z / (e1 * e1 + .001))); } else { H = l - o; B = l + o; }
      } else if (st === 15) {                   // dents serrees : un rectangle arrondi, dents du haut et du bas
        const q4 = q * q * q * q, z2 = z1 * z1, z4 = z2 * z2 * z2 * z2, h0 = 8 * HT, rh = h0 + op * .3, k = sqrt(max(0, 1 - q4)), i = a < w ? rh * k : 0, o = (rh + ep) * sqrt(max(0, 1 - z4)), l = Y + s * .7, per = max(8, 14 * D), z = ((d + per * 60.5) % per) - per * .5;
        if (abs(z) <= max(1.0337, this.g * .5337)) { H = B = l; eh = eb = o; } else { H = l - i; B = l + i; eh = eb = o - i; }
        b.dh[x] = b.db[x] = ent(max(0, h0 * k - 1) * 16);
      } else if (st === 16) {                   // lapin : deux grandes dents (dh, db) sous la levre
        const l = Y + s, tw = max(5, w * .26 * D), th = max(6, w * .34 * HT); pente = abs(cour * 2 * u / w); H = l - op * .15 * (1 - q); B = l + op * .65 * (1 - q); eh = eb = bout > 0 ? bout : ep * sqrt(1 + pente * pente);
        if (lang && u < .62) lg = op * .35 * sqrt(1 - q / .3844);
        if (a < tw + ep) { const v = min(1, a / tw), y = H + eh * .6, f = y + th * (1 - .22 * v * v * v * v), k = a > tw ? sqrt(max(0, ep * ep - (a - tw) * (a - tw))) - th * .12 * (a - tw) / ep : ep; eb = max(eb, f + k - B); if (a < tw && a > (this.g > 2 ? 0 : this.g * .7)) { b.dh[x] = ent(y * 16); b.db[x] = ent(f * 16); } }
      } else if (st === 17) {                   // vague
        const n = 6.2832 / (44 * D), l = Y + s * .6 + 6 * HT * sin(d * n), o = op * .35 * (1 - q); H = l - o; B = l + o; pente = 6 * HT * n * abs(Math.cos(d * n)); eh = eb = bout > 0 ? bout : ep * sqrt(1 + pente * pente);
      } else if (st === 18) {                   // requin : des dents pointues qui s'emboitent
        const rh = 8 * HT + op * .4, i = rh * rd, l = Y + s * .8, per = max(8, 17 * D), z = ((d + per * 60) % per) / per, k = z < .5 ? 2 * z : 2 - 2 * z, m = min(i * 1.5, 13 * D); H = l - i; B = l + i; eh = eb = (rh + ep) * rd1 - i;
        b.dh[x] = ent(m * k * 16); b.db[x] = ent(m * (1 - k) * 16);
      } else if (st === 19) {                   // grand rire : plat en haut ; plat en bas quand il est triste ou fache
        const rh = w * .24 * HT + op * .55, f = max(0, min(1, (cour + 6) / 12)), i = rh * rd, y = Y - (2 * f - 1) * rh * .4, plat = bout > 0 ? bout : a > w ? 0 : ep, e = max(plat, (rh + ep) * rd1 - i);
        H = y - i * (1 - f); B = y + i * f; eh = plat + (e - plat) * (1 - f); eb = plat + (e - plat) * f; b.dh[x] = ent(rh * .3 * D * 16);
        if (lang && u < .62) lg = rh * .42 * sqrt(1 - q / .3844);
      } else {                                 // en coin : un seul cote remonte, avec sa fossette
        const k = (t + 1) * .5, l = Y + s * .5 + w * HT * (.1 - .3 * k * k), o = op * .55 * (1 - q), v = (d - w) / ep; H = l - o * .3; B = l + o; pente = .3 * HT * k + abs(cour * u / w);
        eh = eb = bout > 0 ? bout : ep * sqrt(1 + pente * pente); if (abs(v) < 1) { const f = 6 * HT * sqrt(1 - v * v); eh += f; eb += f; }
        if (lang && u < .62) lg = o * .5 * sqrt(1 - q / .3844);
      }
      b.haut[x] = ent(H * 16); b.bas[x] = ent(B * 16); b.lg[x] = ent(lg * 16); b.oh[x] = ent((H - eh) * 16); b.ob[x] = ent((B + eb) * 16);
      if (st === 13) { b.oh[x] = min(b.haut[x], b.dh[x]) - ent(eh * 16); b.ob[x] = max(b.bas[x], b.db[x]) + ent(eb * 16); }
      return true;
    }
    // les bouches 21 a 29 : 21 vampire, 22 defenses, 23 pixels, 24 chewing-gum, 25 triangle, 26 barbichette, 27 edentee, 28 tetine, 29 bave.
    // poil (dh, db) : ce qui se dessine par-dessus, dans la couleur « dent » : canines, defenses, bulle, barbe, bouton de la tetine, goutte
    forme3(st, b, x, w, ep, op, cour, Y0, HT, D, lang, pen) {
      const d = this.cx[x] / 16 - b.x, a = abs(d), c = min(a, w), u = c / w, q = u * u, Y = Y0 + pen * max(-1, min(1, d / w)), s = cour * (.5 - q);
      let H = Y, B = Y, eh = 0, eb = 0, lg = 0; if (a > w + ep) return false;
      const bout = a > w + .001 ? sqrt(ep * ep - (a - w) * (a - w)) : 0, pente = abs(cour * 2 * u / w), bord = bout > 0 ? bout : ep * sqrt(1 + pente * pente);
      const poil = (h, l) => { b.dh[x] = ent(h * 16); b.db[x] = ent(l * 16); };
      if (st === 21) {                          // vampire : deux canines qui depassent, meme bouche fermee
        H = Y + s - op * .2 * (1 - q); B = Y + s + op * .6 * (1 - q); eh = eb = bord; if (lang && u < .62) lg = op * .35 * sqrt(1 - q / .3844);
        const fw = max(4, w * .15 * D), fh = max(9, w * .42 * HT), z = abs(a - w * .5), y = H + eh * .5, fo = fw + ep;
        if (z < fo) eb = max(eb, y + (fh + ep * 2) * (1 - z / fo) - B); if (z < fw) poil(y, y + fh * (1 - z / fw));
      } else if (st === 22) {                   // defenses : deux dents du bas remontent, un peu ecartees
        H = Y + s - op * .4 * (1 - q); B = Y + s + op * .4 * (1 - q); eh = eb = bord; if (lang && u < .5) lg = op * .3 * sqrt(1 - q / .25);
        const fw = max(4, w * .17 * D), fh = max(9, w * .46 * HT), z = a - w * .62, k = z < 0 ? -z / (fw * 1.3) : z / (fw * .8), k1 = z < 0 ? -z / (fw * 1.3 + ep) : z / (fw * .8 + ep), y = B + eb * .4;
        if (k1 < 1) eh = max(eh, H - y + (fh + ep * 2) * (1 - k1 * k1)); if (k < 1) poil(y - fh * (1 - k * k), y);
      } else if (st === 23) {                   // pixels : un trait et une ouverture en escalier
        const per = max(4, 7 * D), m = (Math.floor((a + .0137) / per) + .5) * per, r = v => Math.floor(v / per + .5037) * per; if (m > w) return false;
        const v = m * m / (w * w), dernier = m + per > w, l = Y0 + r(pen * m / w * (d < 0 ? -1 : 1) + cour * (.5 - v)), o = r(op * .5 * sqrt(1 - v));
        if (dernier) { H = B = l; eh = eb = max(per * .5, o - per * .5); } else if (m + per * 2 > w) { H = B = l; eh = eb = o + per * .5; } else { H = l - o; B = l + o; eh = eb = per * .5; }
        if (lang && H < B && m < w * .55) lg = r(o * .7);
      } else if (st === 24) {                   // chewing-gum : la bulle gonfle quand la bouche s'ouvre
        const r = min(w * .92, w * .24 * HT + op * .8), r1 = r + ep, y = Y + cour * .25 + r * .3; H = B = Y + s; eh = eb = bord;
        if (a < r1) { const k = sqrt(r1 * r1 - a * a); eh = max(eh, H - y + k); eb = max(eb, y + k - B); } if (a < r) { const k = sqrt(r * r - a * a); poil(y - k, y + k); }
      } else if (st === 25) {                   // triangle : pointe en bas quand il sourit, en haut quand il est triste
        const W = w * .72, v = min(1, a / W), rh = w * .3 * HT + op * .6, f = max(0, min(1, (cour + 6) / 12)), i = rh * (1 - v), y = Y - (2 * f - 1) * rh * .4, p2 = rh / W, e = ep * sqrt(1 + p2 * p2);
        if (a > W + ep) return false; const plat = a > W ? sqrt(max(0, ep * ep - (a - W) * (a - W))) : ep, o = a > W ? plat : e; H = y - i * (1 - f); B = y + i * f; eh = plat + (o - plat) * (1 - f); eb = plat + (o - plat) * f;
        if (lang && v < .5) lg = i * .55 * sqrt(1 - v * v * 4);
      } else if (st === 26) {                   // barbichette : une bouche simple, la barbe dessous suit la levre
        H = Y + s - op * .3 * (1 - q); B = Y + s + op * .6 * (1 - q); eh = eb = bord; if (lang && u < .62) lg = op * .4 * sqrt(1 - q / .3844);
        const bw = w * .5, v = a / bw; if (v < 1) { const y = B + eb + 3; poil(y, max(y, Y + abs(cour) * .5 + op * .6 + ep + 5 + w * .62 * HT * (1 - v * v) * D)); }
      } else if (st === 27) {                   // edentee : des dents separees, il en manque une ; une seule en bas
        const per = max(7, w * .38), z = d + per * 2.5, i = Math.floor(z / per), v = z - i * per, trou = v < 1.7337 || v > per - 1.7337; H = Y + s * (op > 8 ? .6 : 1) - op * .35 * sqrt(1 - q); B = Y + s + op * .65 * sqrt(1 - q); eh = eb = bord;
        if (!trou && i !== 3) b.dh[x] = ent(max(0, min(12 * D, (B - H) * .45)) * 16); else b.dh[x] = 0; b.db[x] = !trou && i === 1 ? ent(max(0, min(10 * D, (B - H) * .4)) * 16) : 0;
        if (lang && u < .62) lg = op * .3 * sqrt(1 - q / .3844);
      } else if (st === 28) {                   // tetine : la collerette (interieur), le bouton (dent) ; elle bouge quand il tete
        const W = w * .72, R = w * .5 * HT * (1 + op * .008), y = Y + op * .15, W1 = W + ep, z = a / W1; if (z >= 1) return false;
        const i = a < W ? R * sqrt(1 - a * a / (W * W)) : 0, o = (R + ep) * sqrt(1 - z * z), r = min(W, R) * .5 * D; H = y - i; B = y + i; eh = eb = o - i;
        const k = min(r, R * .8); if (a < k) { const h = sqrt(k * k - a * a); poil(y - h, y + h); }
      } else {                                 // bave : une goutte pend d'un cote de la levre
        H = Y + s - op * .3 * (1 - q); B = Y + s + op * .7 * (1 - q); eh = eb = bord; if (lang && u < .62) lg = op * .4 * sqrt(1 - q / .3844);
        const r = max(4, w * .15 * D), z = abs(d - w * .5), l = max(4, w * .34 * HT) + op * .35, r1 = r + ep * .7, y = B - eb * .3;
        if (z < r1) eb = max(eb, y + l + sqrt(r1 * r1 - z * z) - B); if (z < r) poil(y, y + l + sqrt(r * r - z * z));
      }
      b.haut[x] = ent(H * 16); b.bas[x] = ent(B * 16); b.lg[x] = ent(lg * 16); b.oh[x] = ent((H - eh) * 16); b.ob[x] = ent((B + eb) * 16);
      return true;
    }
    pxOeil(q, x, y, fond) {
      const dx = this.cx[x] - q.x, dy = this.cx[y] - q.y; if (abs(dx) > q.rx + 64 || abs(dy) > q.ry + 64) return fond;
      const ux = sh(dx * dx * q.ax, 12), F = ux + sh(dy * dy * q.ay, 12), e = sh((65536 - F) * q.rm, 17), co = couv(e + this.bord); if (!co) return fond; if (q.plein) return mix(fond, q.blanc, co);
      const ci = couv(e); let k = q.trt;
      if (ci) {
        const H = q.h0 + (q.sl * (q.seul ? tr(q.rx / 2) - abs(dx) : dx) >> 8) + sh(ux * q.hk, 16), B = max(H, q.b0 - sh(ux * q.bk, 16));
        const om = e < 112 ? tr((112 - e) * 90 / 112) : 0, oh = dy - H < 128 ? tr((128 - (dy - H)) * 100 / 128) : 0; k = mix(q.blanc, 0x201428, borne(max(om, oh)));
        const ax = dx - q.ix, ay = dy - q.iy, d2 = ax * ax + ay * ay, ei = sh((q.ri * q.ri - d2) * q.inv, 16), c = couv(ei);
        if (c && !q.nu) {                            // centre a 1 : pas d'iris du tout
          const br = ei < tr(q.ri / 3) ? 256 - tr(ei * 768 / q.ri) : 0, cl = ay > 0 ? tr(ay * 110 / q.ri) : 0; let i = mix(mix(q.iris, 0xFFFFFF, borne(cl)), q.sombre, borne(br));
          const fx = ax * 3, fr = tr(q.ri * 9 / 10); i = q.coeur ? mix(i, 0xE8234F, couv(coeur(q.rp, ax, ay))) : mix(i, 0x0A080E, couv(q.fente ? sh((fr * fr - fx * fx - ay * ay) * q.inv, 16) : sh((q.rp * q.rp - d2) * q.invp, 16))); k = mix(k, i, c);
          const r1 = tr(q.ri * 30 / 100), r2 = tr(q.ri * 14 / 100); let u = ax + tr(q.ri * 34 / 100), w = ay + tr(q.ri * 38 / 100); k = mix(k, 0xFFFFFF, couv(tr((r1 * r1 - u * u - w * w) / (2 * r1 + 1))));
          u = ax - tr(q.ri * 36 / 100); w = ay - tr(q.ri * 40 / 100); k = mix(k, 0xFFFFFF, couv(tr((r2 * r2 - u * u - w * w) / (2 * r2 + 1))) * 170 >> 8);
        }
        const pa = mix(q.paup, q.trt, e < 80 ? tr((80 - e) * 70 / 80) : 0); k = mix(k, q.trt, couv(H + this.trait - dy)); k = mix(k, pa, couv(H - dy)); k = mix(k, pa, couv(dy - B - (B - H < 32 ? 36 : 0))); k = mix(q.trt, k, ci);
      }
      return mix(fond, k, co);
    }
    pxBouche(b, x, y, k) {
      const Y = this.cx[y];
      if (b.style === 4 || b.style === 5) {
        const X = this.cx[x], i = max(0, min(8, tr((X - b.hx[0] + (b.pas >> 1)) / b.pas))), dx = X - b.hx[i]; let dy = abs(Y - b.hy[i]) - b.hh[i];
        const r = b.r; if (b.style === 5) dy = max(0, dy); return mix(k, b.trt, couv(tr((r * r - dx * dx - dy * dy) / (2 * r))));
      }
      const poil = POIL.includes(b.style) ? min(couv(Y - b.dh[x]), couv(b.db[x] - Y)) : 0;
      if (b.ob[x] < b.oh[x]) return mix(k, b.dent, poil);
      k = mix(k, b.trt, min(couv(Y - b.oh[x]), couv(b.ob[x] - Y))); const h = b.haut[x], s = b.bas[x], n = s - h < 24 ? 0 : min(couv(Y - h), couv(s - Y));
      if (b.style === 7 || b.style === 13) { k = mix(k, b.dent, min(couv(Y - b.dh[x]), couv(b.db[x] - Y))); k = mix(k, b.trt, min(couv(Y - h + 24), couv(s + 24 - Y))); }
      if (n) {
        let q = mix(b.dedans, 0x100810, borne(Y - h < 96 ? 96 - (Y - h) : 0));
        if (b.lg[x]) q = mix(q, b.langue, couv(Y - (s - b.lg[x]))); const st = b.style; if (b.dh[x] && (st < 4 || st === 15 || st === 18 || st === 19 || st === 27)) q = mix(q, b.dent, couv(h + b.dh[x] - Y)); if (b.db[x] && (st === 3 || st === 15 || st === 18 || st === 27)) q = mix(q, b.dent, couv(Y - (s - b.db[x]))); k = mix(k, q, n);
      }
      if (b.style === 2 && b.db[x]) k = mix(k, b.dent, min(couv(Y - (s - b.db[x])), couv(s - Y)));
      if (b.tire && b.lc[x] > 0) {                       // la langue passe par-dessus la levre
        const t = couv(Y - b.lh[x]); k = mix(k, b.trt, min(t, couv(b.lc[x] - Y)));
        k = mix(k, b.rose, min(t, couv(b.lb[x] - Y))); k = mix(k, mix(b.rose, 0x201428, 90), min(min(t, couv(b.lb[x] - 96 - Y)), couv(20 - abs(this.cx[x] - ent(b.x * 16)))));
      }
      return mix(k, b.dent, poil);
    }
    dessiner() {
      const { v, px, fd } = this; if (!v) return; const anc = [this.X0, this.Y0, this.X1, this.Y1]; this.preparer();
      let a = this.X0, b = this.Y0, c = this.X1, d = this.Y1;
      if (this.tout) { for (let i = 0; i < px.length; i++) px[i] = vers(fd[i]); } else { a = min(a, anc[0]); b = min(b, anc[1]); c = max(c, anc[2]); d = max(d, anc[3]); }
      for (let y = b; y < d; y++) { const bo = this.b && y >= this.b.y0 && y < this.b.y1; for (let x = a; x < c; x++) { const i = y * N + x; let k = fd[i]; if (!v.devant[i]) { for (const q of this.o) k = this.pxOeil(q, x, y, k); if (bo) k = this.pxBouche(this.b, x, y, k); } px[i] = vers(k); } }
      if (this.tout) this.x.putImageData(this.im, 0, 0); else if (c > a && d > b) this.x.putImageData(this.im, 0, 0, a, b, c - a, d - b);
      this.tout = false;
    }
    // maitre : un autre Acteur a suivre, pour que deux ecrans regardent et clignent ensemble
    animer(ms) {
      if (this.maitre) { for (const k of ['t', 'p', 'gx', 'gy', 'clin', 'humeur', 'jouee', 'debut', 'hp', 'hc']) this[k] = this.maitre[k]; this.dessiner(); return; }
      const p = this.p, f = this.fiche; if (f !== this.jouee) { this.jouee = f; this.debut = ms; this.hp = this.hc; this.hc = f.base < 5 ? f.base : 0; } const anime = f.etapes?.length > 1, c = anime ? jouer(f, ms - this.debut) : cible(f), dt = Math.min(.1, (ms - this.t) / 1000); this.t = ms;
      const s = anime ? min(1, (ms - this.debut) * .002) : 0, k = 1 - Math.exp(-dt * (f.vitesse + 60 * s * s)), kr = Math.min(1, k * 1.4);      // l'arrivee se fait en douceur, puis l'animation est suivie de pres
      for (let i = 0; i < 13; i++) if (i < 8 || i > 9) p[i] += (c[i] - p[i]) * k;
      if (f.souffle) p[4] = max(0, c[4] + f.souffle * .1 * Math.sin(ms * f.souffleV * .0001));
      if (ms > this.pr) {
        const a = Math.random() < .33 ? 0 : f.regard / 100; this.cgx = (Math.random() * 2 - 1) * a; this.cgy = (Math.random() * 1.6 - .8) * a; this.pr = ms + 600 + Math.random() * 2200;
      }
      const l = v => max(-1, min(1, v)); this.gx += (l(c[8] + this.cgx) - this.gx) * kr; this.gy += (l(c[9] + this.cgy) - this.gy) * kr;
      if (ms > this.pc) { this.fin = f.clin ? ms + 220 : ms; this.pc = ms + (1800 + Math.random() * 3800) * 10 / (f.clin || 10); }
      const r = this.fin - ms; this.clin = r > 0 && r <= 220 ? 1 - Math.abs(r - 110) / 110 : 0;
      this.dessiner();
    }
    figer(h) { this.humeur = h; this.p = cible(this.fiche); this.gx = this.p[8]; this.gy = this.p[9]; this.clin = 0; this.jouee = null; this.hp = this.hc = this.fiche.base < 5 ? this.fiche.base : 0; this.dessiner(); }
  }

  // ---- deux ecrans, un oeil sur chacun : le visage agrandi autour d'un oeil. Meme calcul que faireVue dans moteur.h ----
  // v : visage decode ; cote : -1 l'ecran de gauche, 1 celui de droite. Sans oeil de ce cote, tous les yeux ; sans oeil du tout, le visage entier.
  // fond : la couleur derriere l'oeil, noir si rien n'est dit ; '' : le visage agrandi.
  function vue(v, cote, fond = '#000000') {
    let l = v.yeux.filter(e => e.cote === cote); if (!l.length) l = v.yeux; if (!l.length) return v;
    const x0 = min(...l.map(e => e.x - e.rx)), x1 = max(...l.map(e => e.x + e.rx)), y0 = min(...l.map(e => e.y - e.ry)), y1 = max(...l.map(e => e.y + e.ry)), cx = x0 + x1, cy = y0 + y1;      // en pixels
    const pas = max(16384, min(65536, tr(max(x1 - x0, y1 - y0) * 65536 / (l.some(e => e.modele || e.calques || e.humeurs || e.calquesH) ? 76 : 84)))), d = n => tr((n * 65536 + (pas >> 1)) / pas);      // pas : pixels du visage par pixel d'ecran, en 1/65536
    const src = c => Uint8Array.from({ length: N }, (_, i) => max(0, min(N - 1, cx0(c, i)))), cx0 = (c, i) => c * 65536 + (2 * i + 1 - N) * (pas >> 1) >> 16, X = src(cx), Y = src(cy);
    const plan = a => { const r = new Uint8Array(N * N); for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++) r[i++] = a[Y[y] * N + X[x]]; return r; };
    return { ...v, zoom: pas, bouche: null, grain: v.grain > 1 ? min(8, v.grain * (pas <= 21845 ? 4 : pas <= 43690 ? 2 : 1)) : 1, ...(fond ? { pal: [...v.pal, fond], fond: new Uint8Array(N * N).fill(v.pal.length), devant: new Uint8Array(N * N) } : { fond: plan(v.fond), devant: plan(v.devant) }),
      yeux: l.map(e => ({ ...e, x: 60 + tr((e.x * 2 - cx) * 32768 / pas), y: 60 + tr((e.y * 2 - cy) * 32768 / pas), rx: d(e.rx), ry: d(e.ry), ri: e.ri <= 1 ? e.ri : d(e.ri) })) };
  }

  // ---- controle d'un visage venu d'ailleurs : renvoie un visage propre, ou null ----
  const COQUES = ['Ronde', 'Monstre à cornes', 'Chat', 'Robot', 'Citrouille', 'Bonnet', 'Rocher', 'Bonnet et barbe', 'Ourson', 'Chien', 'Grenouille', 'Hibou', 'Fantôme', 'Fraise', 'Planète', 'Borne d\'arcade', 'Vampire', 'Momie', 'Chevalier', 'Pirate', 'Sorcière', 'Dragon', 'Lapin', 'Renard', 'Lion', 'Pingouin', 'Requin', 'Abeille', 'Araignée', 'Licorne', 'Dinosaure', 'Extraterrestre', 'Astronaute', 'Champignon', 'Cactus', 'Ananas', 'Couronne', 'Cupcake', 'Poulpe', 'Créature à boulons'];
  const SITES = ['makerworld.com', 'printables.com', 'thingiverse.com', 'cults3d.com', 'thangs.com', 'github.com'];
  // lien vers un modele 3D : https, et seulement vers un site de modeles connu
  function lien(u) { try { const l = new URL(u), h = l.hostname.replace(/^www\./, ''); return l.protocol === 'https:' && !l.username && SITES.includes(h) && l.href.length <= 200 ? l.href : ''; } catch { return ''; } }
  const COUL = /^#[0-9a-f]{6}$/i, B64 = /^[A-Za-z0-9+/]*={0,2}$/;
  function verifier(d) {
    try {
      const n = (v, a, b) => { v = Math.round(+v); if (!(v >= a && v <= b)) throw 0; return v; };
      const c = v => { if (!COUL.test(v)) throw 0; return v.toLowerCase(); };
      const l = s => { if (typeof s !== 'string' || s.length > 80000 || !B64.test(s)) throw 0; return s; };
      if (!Array.isArray(d.pal) || !d.pal.length || d.pal.length > 32 || !Array.isArray(d.yeux) || d.yeux.length > 4) throw 0;
      const t = (s, m) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, m);
      return {
        nom: t(d.nom, 24) || 'Sans nom', auteur: t(d.auteur, 24) || 'Anonyme', pal: d.pal.map(c), fond: l(d.fond), devant: l(d.devant), grain: [2, 4, 8].includes(d.grain) ? d.grain : 1,
        yeux: d.yeux.map(o => ({ x: n(o.x, 0, 119), y: n(o.y, 0, 119), rx: n(o.rx, 2, 40), ry: n(o.ry, 2, 40), cote: n(o.cote, -1, 1), ri: n(o.ri, 1, 38), fente: +!!o.fente, lueur: o.lueur === 2 ? 2 : +!!o.lueur, blanc: c(o.blanc), iris: c(o.iris), paup: c(o.paup), trt: c(o.trt) })),
        coque: (q => ({ type: n(q.type ?? 0, 0, COQUES.length - 1), couleur: c(q.couleur ?? d.pal[0]), accent: c(q.accent ?? '#ffcb2e'), modele: lien(q.modele) }))(d.coque && typeof d.coque === 'object' ? d.coque : {}),
        bouche: d.bouche ? (m => ({ x: n(m.x, 0, 119), y: n(m.y, 0, 119), w: n(m.w, 3, 50), style: n(m.style, 0, STYLES - 1), lueur: +!!m.lueur, trt: c(m.trt), dedans: c(m.dedans), dent: c(m.dent), langue: c(m.langue), ...Object.fromEntries(['ep', 'haut', 'dents'].map(k => [k, n(m[k] ?? 100, 50, 200)]).filter(([, v]) => v !== 100)) }))(d.bouche) : null
      };
    } catch { return null; }
  }
  const ouvrir = d => ({ ...structuredClone(d), fond: decoder(d.fond), devant: decoder(d.devant) });
  const fermer = v => ({ ...structuredClone(v), fond: encoder(v.fond), devant: encoder(v.devant) });

  // ---- paquet ecrit dans la partition "visages" de l'ESP32 ----
  const PLACE = 0xF0000;
  function calque(a) {                               // positions des 240 lignes, puis les lignes compressees
    const o = [], pos = new Uint16Array(N);
    for (let y = 0; y < N; y++) { pos[y] = o.length; for (let x = y * N, f = x + N; x < f;) { let n = 1; while (n < 8 && x + n < f && a[x + n] === a[x]) n++; o.push((n - 1) << 5 | a[x]); x += n; } }
    const r = new Uint8Array(N * 2 + o.length); pos.forEach((p, y) => { r[y * 2] = p & 255; r[y * 2 + 1] = p >> 8; }); r.set(o, N * 2); return r;
  }
  function deballer(buf) {                           // l'inverse : un visage lu dans la carte, adresse /dessin
    const a = new Uint8Array(buf), d = new DataView(a.buffer, a.byteOffset, a.byteLength), h = p => '#' + (d.getUint32(p, true) & 0xFFFFFF).toString(16).padStart(6, '0');
    const calque = o => { const r = new Uint8Array(N * N), debut = d.getUint32(o, true); for (let y = 0; y < N; y++) { let p = debut + N * 2 + d.getUint16(debut + y * 2, true); for (let x = 0; x < N;) { const c = a[p++]; for (let n = (c >> 5) + 1; n-- && x < N;) r[y * N + x++] = c & 31; } } return r; };
    const yeux = []; for (let i = 0; i < Math.min(4, a[160]); i++) { const p = 164 + i * 24; yeux.push({ x: a[p], y: a[p + 1], rx: a[p + 2], ry: a[p + 3], cote: d.getInt8(p + 4), ri: a[p + 5], fente: a[p + 6], lueur: a[p + 7], blanc: h(p + 8), iris: h(p + 12), paup: h(p + 16), trt: h(p + 20) }); }
    yeux.forEach((e, i) => { const p = d.getUint32(292 + i * 4, true); if (p >= 320 && p + 60 <= a.length) e.calques = a.subarray(p, p + d.getUint32(p + 56, true)); });      // les yeux en calques, lus par yeux/carte.js
    const bloc = p => p >= 320 && p + 60 <= a.length ? a.subarray(p, p + d.getUint32(p + 56, true)) : null, j = d.getUint32(316, true);      // ceux qui changent avec l'humeur
    if (j >= 320 && j + 4 <= a.length) for (let i = 0; i < d.getUint32(j, true) && j + 36 + i * 32 <= a.length; i++) { const p = j + 4 + i * 32, code = new TextDecoder().decode(a.slice(p, p + 16)).replace(/\0.*$/s, ''); yeux.forEach((e, k) => { (e.calquesH ??= {})[code] = bloc(d.getUint32(p + 16 + k * 4, true)); }); }
    return { nom: new TextDecoder().decode(a.slice(0, 32)).replace(/\0.*$/s, ''), pal: Array.from({ length: 32 }, (_, i) => h(32 + i * 4)), grain: a[161], yeux, cercles: [308, 312].filter(p => a[p + 3]).map(h), fond: calque(284), devant: calque(288),
      bouche: a[264] ? { x: a[260], y: a[261], w: a[262], style: a[263], lueur: a[265], trt: h(268), dedans: h(272), dent: h(276), langue: h(280), ...(a[264] > 1 ? { dents: a[264] } : {}), ...(a[266] ? { ep: a[266] } : {}), ...(a[267] ? { haut: a[267] } : {}) } : null };
  }
  function deballerHumeurs(buf, n) {                 // les fiches lues dans la carte, adresse /humeurs : n fiches, puis les etapes
    const a = new Uint8Array(buf), s = v => v << 24 >> 24, t = (p, m) => new TextDecoder().decode(a.slice(p, p + m)).replace(/\0.*$/s, ''), K = ['num', 'base', 'drapeaux', 'forme', 'haut', 'bas', 'incl', 'sourire', 'ouvert', 'large', 'pupille', 'oeil', 'rx', 'ry', 'regard', 'clin', 'vitesse', 'souffle', 'souffleV', 'duree', 'alea', 'poids'], signe = ['incl', 'sourire', 'oeil', 'rx', 'ry', 'bx', 'coin'];
    const lis = (l, p) => Object.fromEntries(l.map((k, i) => [k, signe.includes(k) ? s(a[p + i]) : a[p + i]]));
    return Array.from({ length: n }, (_, i) => { const p = i * 64, f = { code: t(p, 16), nom: t(p + 16, 24), ...lis(K, p + 40) }, ne = a[p + 62], de = a[p + 63]; f.etapes = n * 64 + (de + ne) * 16 <= a.length ? Array.from({ length: ne }, (_, j) => lis([...POSE, ...Object.keys(TEMPS)], n * 64 + (de + j) * 16)) : []; return f; });
  }
  const nomCarte = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/^mokto-/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 20).replace(/-+$/, '');
  // le cerclage de l'ecran, choisi sur la page de la carte : la couleur de la coque, ou son accent si elle se confond avec la peau ; puis l'autre
  function cercles(d) {
    const c = [d.coque?.couleur, d.coque?.accent].filter(h => /^#[0-9a-f]{6}$/i.test(h)), loin = h => [16, 8, 0].reduce((s, b) => s + abs((coul(h) >> b & 255) - (coul(d.pal[0]) >> b & 255)), 0);
    return c.length > 1 && loin(c[0]) < 90 && loin(c[1]) > loin(c[0]) ? c.reverse() : c;
  }
  const pareil = (a, b) => a === b || a.length === b.length && a.every((v, i) => v === b[i]);
  function paquet(liste, cfg, customs = []) {
    const hs = [...HUMEURS, ...customs.filter(h => !trouver(h.code))].slice(0, 60);
    const enc = new TextEncoder(), blocs = liste.map(d => {
      const v = ouvrir(d), c = [], garde = b => { if (!b) return null; const m = c.find(x => pareil(x, b)); if (!m) c.push(b); return m ?? b; }, cles = [...new Set(v.yeux.flatMap(e => Object.keys(e.calquesH ?? {})))];
      v.yeux.forEach(e => { e.calques = garde(e.calques); });
      const jeux = hs.map(h => ({ code: h.code, k: cleYeux(cles, h) })).filter(x => x.k).map(x => ({ code: x.code, yeux: v.yeux.map(e => e.calquesH && x.k in e.calquesH ? garde(e.calquesH[x.k]) : e.calques) }));      // une ligne par humeur du paquet qui a ses yeux
      return { v, c, jeux, f: calque(v.fond), d: calque(v.devant) };
    }), al = n => n + 3 & ~3;
    const debuts = []; let fin = 384; for (const b of blocs) { debuts.push(fin); fin += al(320 + b.f.length) + al(b.d.length) + b.c.reduce((s, c) => s + al(c.length), 0) + (b.jeux.length ? 4 + b.jeux.length * 32 : 0); }
    if (fin > PLACE - 12000) throw new Error('ces visages prennent trop de place : ' + Math.ceil(fin / 1024) + ' Ko sur ' + PLACE / 1024 + '. Retires-en un ou deux');
    const al2 = Object.entries(ALIAS).slice(-200), oh = fin, oa = oh + hs.length * 64, oe = oa + al2.length * 32, ets = hs.flatMap(h => h.etapes ?? []); if (ets.length > 250) throw new Error('trop d\'humeurs animées. Retires-en quelques-unes'); fin = oe + ets.length * 16;
    const a = new Uint8Array(fin), dv = new DataView(a.buffer);
    const texte = (s, o, m) => { const b = enc.encode(s); let n = min(b.length, m); if (n < b.length) while (n && (b[n] & 0xC0) === 0x80) n--; a.set(b.slice(0, n), o); };
    texte('MKT2', 0, 4); a.set([liste.length, cfg.sclk, cfg.mosi, cfg.dc, cfg.cs, cfg.rst, cfg.bl, cfg.inverse ? 1 : 0], 4);
    texte(cfg.ssid || '', 12, 32); texte(cfg.mdp || '', 45, 64); a[110] = cfg.rotation || 0; a[111] = cfg.cs2 >= 0 && cfg.cs2 <= 48 ? cfg.cs2 + 1 : 0; dv.setUint32(188, cfg.fondYeux === '' ? 0x2000000 : cfg.fondYeux && cfg.fondYeux !== '#000000' ? 0x1000000 | parseInt(cfg.fondYeux.slice(1), 16) : 0, true);      // derriere un oeil seul : 0 noir, une couleur, ou le personnage
    texte(nomCarte(cfg.nom), 112, 20);
    a[136] = hs.length; a[137] = al2.length; dv.setUint32(140, oh, true); dv.setUint32(144, oa, true); a[138] = ets.length; dv.setUint32(148, oe, true); let ne = 0;
    dv.setUint32(152, fin, true); texte(cfg.code || '', 156, 15); dv.setUint32(172, crypto.getRandomValues(new Uint32Array(1))[0], true);      // taille, code de l'envoi par wifi, nombre au hasard qui distingue chaque envoi
    hs.forEach((h, i) => { const o = oh + i * 64; texte(h.code, o, 15); texte(h.nom, o + 16, 23); a.set([h.num, h.base, h.drapeaux, h.forme, h.haut, h.bas, h.incl & 255, h.sourire & 255, h.ouvert, h.large, h.pupille, h.oeil & 255, h.rx & 255, h.ry & 255, h.regard, h.clin, h.vitesse, h.souffle, h.souffleV, h.duree, h.alea, h.poids, h.etapes?.length ?? 0, ne], o + 40); ne += h.etapes?.length ?? 0; });
    ets.forEach((e, i) => a.set([...POSE, ...Object.keys(TEMPS)].map(k => e[k] & 255), oe + i * 16));
    al2.forEach(([de, vers], i) => { texte(de, oa + i * 32, 15); texte(vers, oa + i * 32 + 16, 15); });
    blocs.forEach(({ v, c, jeux, f, d }, i) => {
      const o = debuts[i], w = (p, h) => dv.setUint32(p, coul(h), true); dv.setUint32(256 + i * 4, o, true);
      texte(v.nom, o, 31); v.pal.forEach((c, j) => w(o + 32 + j * 4, c)); a[o + 160] = v.yeux.length; a[o + 161] = v.grain ?? 1;
      v.yeux.forEach((e, j) => { const p = o + 164 + j * 24; a.set([e.x, e.y, e.rx, e.ry, e.cote & 255, e.ri, e.fente, e.lueur], p); ['blanc', 'iris', 'paup', 'trt'].forEach((c, q) => w(p + 8 + q * 4, e[c])); });
      const m = v.bouche, p = o + 260; if (m) { a.set([m.x, m.y, m.w, m.style, m.dents ?? 1, m.lueur, m.ep ?? 0, m.haut ?? 0], p); ['trt', 'dedans', 'dent', 'langue'].forEach((c, q) => w(p + 8 + q * 4, m[c])); }
      const df = 320, dd = al(320 + f.length); dv.setUint32(o + 284, df, true); dv.setUint32(o + 288, dd, true); a.set(f, o + df); a.set(d, o + dd);
      cercles(v).forEach((h, j) => dv.setUint32(o + 308 + j * 4, coul(h) + 0x1000000, true));
      let q = dd + al(d.length); const ou = new Map(); for (const b of c) { a.set(b, o + q); ou.set(b, q); q += al(b.length); }      // un bloc par oeil en calques ; deux yeux pareils le partagent
      v.yeux.forEach((e, j) => { if (e.calques) dv.setUint32(o + 292 + j * 4, ou.get(e.calques), true); });
      if (jeux.length) { dv.setUint32(o + 316, q, true); dv.setUint32(o + q, jeux.length, true); jeux.forEach((x, k) => { const p = o + q + 4 + k * 32; texte(x.code, p, 15); x.yeux.forEach((b, j) => { if (b) dv.setUint32(p + 16 + j * 4, ou.get(b), true); }); }); }
    });
    return a;
  }

  // ---- un visage seul, en C, pour la bibliotheque MoktoFaces ----
  function entete(d) {
    let a = paquet([d], { sclk: 0, mosi: 0, dc: 0, cs: 0, rst: 0, bl: 0 }), l = [];
    a = a.slice(384, new DataView(a.buffer).getUint32(140, true));      // sans l'en-tete ni les humeurs
    for (let i = 0; i < a.length; i += 24) l.push('  ' + [...a.slice(i, i + 24)].join(','));
    return '// ' + d.nom + ', par ' + d.auteur + '. Fichier genere par Mokto.\n#pragma once\n#include <stdint.h>\nalignas(4) const uint8_t visage[] = {\n' + l.join(',\n') + '\n};\n';
  }

  // ---- apercu de la coque imprimee ; le rond de l'ecran est centre en (100,115), rayon 56, dans un cadre 200 x 210 ----
  const teinte = (h, f) => '#' + rgb(h).map(v => Math.round(Math.max(0, Math.min(255, f < 0 ? v * (1 + f) : v + (255 - v) * f))).toString(16).padStart(2, '0')).join('');
  function coque({ type, couleur: c, accent: a }) {
    const o = teinte(c, -.28), cl = teinte(c, .25), ao = teinte(a, -.28), p = (d, f) => `<path d="${d}" fill="${f}"/>`;
    const pieds = p('M58 182h30v22h-36q0-14 6-22ZM142 182h-30v22h36q0-14-6-22Z', o), rond = `<circle cx="100" cy="115" r="76" fill="${c}"/>` + p('M100 191a76 76 0 0 0 62-120a76 76 0 0 1-110 104a76 76 0 0 0 48 16Z', o);
    const carre = r => `<rect x="26" y="41" width="148" height="148" rx="${r}" fill="${c}"/>` + p(`M174 ${41 + r}V${189 - r}a${r} ${r} 0 0 1-${r} ${r}H${26 + r}q-14 0-22-10H${150 - r / 2}q14-2 14-18V60q10 4 10 ${r - 19 > 0 ? r - 19 : 1}Z`, o);
    return [
      () => pieds + rond,
      () => pieds + p('M30 92Q12 50 24 14Q40 44 70 52ZM170 92Q188 50 176 14Q160 44 130 52Z', a) + p('M176 14Q188 50 170 92L160 78Q176 50 176 14ZM24 14Q40 44 70 52L60 60Q34 44 24 14Z', ao) + carre(52),
      () => pieds + p('M30 100 26 18Q60 28 84 48ZM170 100l4-82q-34 10-58 30Z', c) + p('M42 74 38 36Q56 42 68 54ZM158 74l4-38q-18 6-30 18Z', a) + rond,
      () => pieds + p('M96 14h8v34h-8Z', o) + `<circle cx="100" cy="13" r="9" fill="${a}"/><rect x="8" y="92" width="26" height="46" rx="8" fill="${a}"/><rect x="166" y="92" width="26" height="46" rx="8" fill="${ao}"/>` + carre(26),
      () => p('M90 48Q90 24 76 12l18-6q16 14 18 42Z', a) + `<ellipse cx="48" cy="120" rx="38" ry="68" fill="${o}"/><ellipse cx="152" cy="120" rx="38" ry="68" fill="${o}"/><ellipse cx="72" cy="119" rx="42" ry="74" fill="${c}"/><ellipse cx="128" cy="119" rx="42" ry="74" fill="${c}"/><ellipse cx="100" cy="118" rx="40" ry="77" fill="${cl}"/>`,
      () => pieds + rond + p('M28 84Q26 18 100 18t72 66Q100 44 28 84Z', a) + p('M172 84Q174 18 100 18q52 8 54 54Z', ao) + `<circle cx="100" cy="15" r="13" fill="${teinte(a, .75)}"/>`,
      () => p('M52 182h38v24H46ZM148 182h-38v24h44Z', o) + p('M30 62 58 40l40 4 44-6 30 26 6 54-10 46-34 24-66 2-36-18-10-56Z', c) + p('M172 64l6 54-10 46-34 24-66 2 70-16 22-30Z', o) + p('M40 54 58 40l40 4 20-3-8 12-22 2-12 10-12-8Z', a),
      () => p('M26 96Q8 206 100 208T174 96Z', '#f4f7fc') + p('M174 96q18 108-74 112q60-20 60-90Z', '#c8d2e4') + rond + p('M28 82Q40 4 118 8q58 6 72 74l-16 6Q150 60 150 60Q80 44 28 82Z', a) + p('M118 8q58 6 72 74l-16 6Q160 40 118 8Z', ao) + p('M24 88Q100 30 176 88l-6 12Q100 48 30 100Z', '#f4f7fc') + '<circle cx="184" cy="92" r="13" fill="#f4f7fc"/>',
      () => pieds + `<circle cx="42" cy="50" r="24" fill="${a}"/><circle cx="158" cy="50" r="24" fill="${a}"/><circle cx="42" cy="52" r="12" fill="${ao}"/><circle cx="158" cy="52" r="12" fill="${ao}"/><ellipse cx="22" cy="146" rx="16" ry="26" fill="${a}"/><ellipse cx="178" cy="146" rx="16" ry="26" fill="${ao}"/>` + rond,
      () => p('M160 172Q202 168 194 126Q192 114 184 122Q184 154 154 158Z', ao) + pieds + rond + p('M52 44Q18 46 10 100Q4 142 20 150Q38 152 42 104Q44 70 62 52Z', a) + p('M148 44Q182 46 190 100Q196 142 180 150Q162 152 158 104Q156 70 138 52Z', a) + p('M190 100Q196 142 180 150Q172 151 167 140Q184 126 178 66Q187 80 190 100Z', ao),
      () => pieds + p('M40 206l-14-2 8-14h48l10 14-14 2-10-6-8 6-8-6ZM160 206l14-2-8-14h-48l-10 14 14 2 10-6 8 6 8-6Z', a) + `<circle cx="60" cy="52" r="28" fill="${c}"/><circle cx="140" cy="52" r="28" fill="${c}"/><ellipse cx="100" cy="118" rx="86" ry="73" fill="${c}"/>` + p('M186 118Q184 186 100 191Q150 172 164 74Q186 92 186 118Z', o),
      () => p('M32 64Q26 34 36 14Q58 30 88 42ZM168 64Q174 34 164 14Q142 30 112 42Z', c) + p('M168 64Q174 34 164 14Q158 40 150 54Z', o) + pieds + rond + p('M34 84Q8 110 14 172Q34 160 42 130ZM166 84Q192 110 186 172Q166 160 158 130Z', a) + p('M166 84Q192 110 186 172L177 164Q182 122 166 84Z', ao),
      () => p('M30 116Q8 116 6 92Q6 80 16 84Q24 98 36 98ZM170 116Q192 116 194 92Q194 80 184 84Q176 98 164 98Z', a) + p('M24 115a76 76 0 0 1 152 0L186 198Q174 210 162 200Q150 190 138 200Q126 210 112 200Q100 192 88 200Q74 210 62 200Q50 190 38 200Q26 210 14 198Z', c) + p('M162 71a76 76 0 0 1 14 44L186 198Q174 210 162 200Q156 195 150 195Q168 140 162 71Z', o),
      () => pieds + rond + [[36, 92], [32, 124], [42, 156], [164, 92], [168, 124], [158, 156], [66, 178], [134, 178]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="2.6" ry="4" fill="${cl}"/>`).join('') + p('M96 40Q94 20 108 6l10 5Q106 24 106 40Z', ao) + p('M100 34Q134 34 158 62L146 66 150 84 128 62 118 76 100 54 82 76 72 62 50 84 54 66 42 62Q66 34 100 34Z', a),
      () => pieds + p('M4 146Q-4 130 32 122L36 134Q20 140 24 146Q60 152 168 106Q178 98 164 98L160 86Q198 82 194 98Q184 126 84 150Q14 164 4 146Z', a) + rond + `<circle cx="66" cy="58" r="9" fill="${o}"/><circle cx="142" cy="66" r="6" fill="${o}"/><circle cx="36" cy="100" r="6" fill="${o}"/>`,
      () => `<rect x="24" y="22" width="152" height="182" rx="8" fill="${c}"/>` + p('M34 30h132v18H34Z', cl) + p('M10 16h18v60l6 8v78l8 10v32H10ZM190 16h-18v60l-6 8v78l-8 10v32h32Z', a) + p('M190 16h-9v188h9Z', ao) + p('M22 178h156l8 20H14Z', a) + p('M14 198h172v8H14Z', ao) + p('M50 164h5v20h-5Z', o) + `<circle cx="52.5" cy="162" r="8" fill="${cl}"/><circle cx="128" cy="188" r="6" fill="${c}"/><circle cx="148" cy="188" r="6" fill="${c}"/>`,
      () => p('M22 206Q12 120 34 74L166 74Q188 120 178 206L160 192 142 206 122 194 100 206 78 194 58 206 40 192Z', a) + pieds + p('M34 86L4 36Q34 44 62 62L46 160Q24 130 34 86ZM166 86L196 36Q166 44 138 62L154 160Q176 130 166 86Z', a) + p('M166 86L196 36Q180 62 176 110L162 140Q176 118 166 86Z', ao) + rond + p('M27 94Q34 30 100 30T173 94Q152 62 128 60L100 72 72 60Q48 62 27 94Z', a) + p('M150 50Q170 66 173 94Q164 78 146 68Z', ao),
      () => pieds + rond + [['M30 86Q70 60 118 41L132 46Q76 66 25 102Z', a], ['M60 50Q110 62 164 74L170 86Q110 70 48 62Z', cl], ['M24 124Q34 150 58 178L72 186Q40 152 27 110Z', a], ['M176 116Q160 156 122 188L104 191Q150 160 171 98Z', cl], ['M36 156Q80 186 142 178L154 168Q92 176 30 142Z', a]].map(x => p(...x)).join('') + p('M168 88Q196 90 192 112L184 106 180 114Q180 100 172 100Z', cl),
      () => p('M100 34Q96 8 124 4Q168 0 178 46Q160 30 142 30Q120 28 112 44Z', a) + p('M178 46Q176 12 146 6Q160 18 178 46Z', ao) + p('M24 206V112a76 76 0 0 1 152 0V206Z', c) + p('M176 206V112a76 76 0 0 0-14-44V206Z', o) + p('M14 192H186V208H14Z', o) + p('M95 34h10V60H95Z', cl) + p('M22 116a78 78 0 0 1 156 0H164a64 64 0 0 0-128 0Z', a) + p('M178 116a78 78 0 0 0-20-52L148 74a64 64 0 0 1 16 42Z', ao) + `<circle cx="22" cy="118" r="10" fill="${ao}"/><circle cx="178" cy="118" r="10" fill="${ao}"/>` + [70, 85, 100, 115, 130].map(x => p(`M${x - 2} 178h4v12h-4Z`, o)).join(''),
      () => pieds + rond + p('M6 62Q2 46 10 36Q56 44 72 14Q100-6 128 14Q144 44 190 36Q198 46 194 62Q148 50 100 50T6 62Z', a) + p('M194 62Q198 46 190 36Q166 40 150 32Q162 46 160 54Z', ao) + p('M88 26a12 12 0 0 1 24 0Q112 33 107 35V42H93V35Q88 33 88 26Z', '#f4f1ea') + `<circle cx="95" cy="27" r="3" fill="${ao}"/><circle cx="105" cy="27" r="3" fill="${ao}"/>`,
      () => pieds + rond + p('M54 52Q74 22 92 12Q118-4 158 6Q134 16 134 30Q138 44 148 56Z', a) + p('M158 6Q134 16 134 30Q138 44 148 56L124 52Q116 20 158 6Z', ao) + `<ellipse cx="100" cy="58" rx="96" ry="13" fill="${ao}"/><ellipse cx="100" cy="54" rx="96" ry="12" fill="${a}"/>` + p('M58 44Q100 56 145 46L149 56Q100 68 53 54Z', '#f4f1ea') + p('M92 47h16v15H92Z', '#f2c230') + p('M96 51h8v7h-8Z', a),
      () => p('M38 96Q8 84 2 50Q20 58 34 54Q46 62 56 78ZM162 96Q192 84 198 50Q180 58 166 54Q154 62 144 78Z', a) + p('M162 96Q192 84 198 50Q186 78 154 86Z', ao) + p('M158 176Q196 192 196 160L186 164Q190 150 194 146Q204 180 184 196Q164 202 146 190Z', o) + pieds + p('M66 52Q44 34 48 6Q62 14 84 44ZM134 52Q156 34 152 6Q138 14 116 44Z', a) + p('M134 52Q156 34 152 6Q148 32 126 46Z', ao) + p('M88 44L100 16 112 44Z', a) + rond,
      () => p('M58 60Q34 6 58 0Q84 2 90 46ZM142 60Q166 6 142 0Q116 2 110 46Z', c) + p('M142 60Q166 6 142 0Q152 20 130 54Z', o) + p('M66 44Q48 12 60 9Q74 12 80 42ZM134 44Q152 12 140 9Q126 12 120 42Z', a) + pieds + rond,
      () => p('M150 182Q206 176 196 120Q192 104 182 98Q180 130 148 150Z', a) + p('M196 120Q192 104 182 98Q181 112 175 124Q184 130 197 130Z', '#f8f4ec') + p('M28 98L22 8Q60 22 88 46ZM172 98l6-90q-38 14-66 38Z', c) + p('M38 64L33 27Q56 36 70 50ZM162 64l5-37q-23 9-37 23Z', '#f8f4ec') + pieds + rond,
      () => p('M172 176Q202 178 190 146L184 150Q190 168 168 166Z', o) + `<circle cx="190" cy="142" r="9" fill="${a}"/>` + p(Array.from({ length: 28 }, (_, i) => { const t = i / 28 * 2 * Math.PI, r = i % 2 ? 78 : 99; return (i ? 'L' : 'M') + Math.round(100 + r * Math.sin(t)) + ' ' + Math.round(108 - r * Math.cos(t)); }).join('') + 'Z', a) + pieds + `<circle cx="46" cy="52" r="17" fill="${c}"/><circle cx="154" cy="52" r="17" fill="${c}"/><circle cx="46" cy="54" r="9" fill="${ao}"/><circle cx="154" cy="54" r="9" fill="${ao}"/>` + rond,
      () => p('M100 40Q84 26 82 12Q94 16 98 26Q98 12 104 2Q110 14 106 26Q112 16 122 14Q118 30 106 40Z', a) + p('M34 78Q2 116 8 172Q34 160 42 128ZM166 78Q198 116 192 172Q166 160 158 128Z', o) + p('M100 36Q178 36 178 118T100 196 22 118 100 36Z', c) + p('M160 66Q178 86 178 118Q178 196 100 196Q160 176 160 66Z', o) + p('M52 206Q42 200 54 192L84 188Q96 200 86 206L78 201 70 207 62 201ZM148 206Q158 200 146 192L116 188Q104 200 114 206L122 201 130 207 138 201Z', a),
      () => p('M78 44Q96 30 104 2Q130 20 128 46Z', a) + p('M104 2Q130 20 128 46L116 44Q122 20 104 2Z', ao) + p('M34 128Q8 142 2 178Q30 172 50 158ZM166 128Q192 142 198 178Q170 172 150 158Z', a) + p('M166 128Q192 142 198 178Q186 156 154 150Z', ao) + pieds + rond + Array.from({ length: 16 }, (_, i) => i).filter(i => i % 8 !== 3 && i % 8 !== 4).map(i => { const q = (i + .5) / 16 * 2 * Math.PI, f = (t, r) => (100 + r * Math.sin(t)).toFixed(1) + ' ' + (115 - r * Math.cos(t)).toFixed(1); return p(`M${f(q - .15, 74)}L${f(q + .15, 74)} ${f(q, 60)}Z`, '#f8f4ec'); }).join(''),
      () => `<ellipse cx="34" cy="60" rx="24" ry="30" fill="#f4f7fc"/><ellipse cx="166" cy="60" rx="24" ry="30" fill="#dfe6f2"/>` + p('M76 46Q74 20 58 14L61 9Q80 14 83 44ZM124 46Q126 20 142 14L139 9Q120 14 117 44Z', a) + `<circle cx="58" cy="12" r="7" fill="${a}"/><circle cx="142" cy="12" r="7" fill="${a}"/>` + pieds + rond + p('M48 60Q60 48 74 44L78 192 62 181Q30 150 28 92Q34 74 48 60ZM152 60Q140 48 126 44L122 192 138 181Q170 150 172 92Q166 74 152 60Z', a) + p('M30 86L24 118Q24 126 26 132L36 100ZM170 86L176 118Q176 126 174 132L164 100Z', c),
      () => [0, 1, 2, 3].map(i => p(`M44 ${106 + i * 14}Q${22 - i * 2} ${62 + i * 22} ${10 - i} ${84 + i * 26}L${4 + i * 4} ${132 + i * 22}L${9 + i * 4} ${133 + i * 22}L${16 - i} ${88 + i * 26}Q${26 - i * 2} ${76 + i * 22} 44 ${116 + i * 14}ZM156 ${106 + i * 14}Q${178 + i * 2} ${62 + i * 22} ${190 + i} ${84 + i * 26}L${196 - i * 4} ${132 + i * 22}L${191 - i * 4} ${133 + i * 22}L${184 + i} ${88 + i * 26}Q${174 + i * 2} ${76 + i * 22} 156 ${116 + i * 14}Z`, i % 2 ? ao : a)).join('') + pieds + rond,
      () => p('M44 68L42 26Q62 34 76 48ZM156 68l2-42q-20 8-34 22Z', c) + p('M50 54L49 38 64 48ZM150 54l1-16-15 10Z', a) + p('M118 42Q136 24 156 40Q176 42 176 62Q194 74 186 94Q198 112 184 128Q190 150 170 158L150 80Z', a) + p('M176 62Q194 74 186 94Q198 112 184 128Q190 150 170 158Q182 110 176 62Z', ao) + pieds + rond + p('M88 48L100 0 112 48Q100 54 88 48Z', '#fdf3d0') + p('M91 36L110 28 111 34 90 43ZM95 21L106 15 108 20 93 28Z', '#e6c66a'),
      () => p('M152 188Q196 196 199 150Q180 172 150 160Z', o) + p('M46 62L38 38 62 44 70 22 88 36 100 10 112 36 130 22 138 44 162 38 154 62Z', a) + p('M112 36L130 22 138 44 162 38 154 62 128 50Z', ao) + p('M30 138Q8 138 8 154Q14 162 20 154Q26 156 38 152ZM170 138Q192 138 192 154Q186 162 180 154Q174 156 162 152Z', o) + pieds + rond,
      () => p('M72 46Q70 22 48 16L50 10Q76 16 80 44ZM128 46Q130 22 152 16L150 10Q124 16 120 44Z', a) + `<circle cx="46" cy="13" r="10" fill="${a}"/><circle cx="154" cy="13" r="10" fill="${ao}"/><ellipse cx="14" cy="106" rx="14" ry="9" fill="${a}"/><ellipse cx="186" cy="106" rx="14" ry="9" fill="${ao}"/>` + pieds + p('M100 34Q190 34 182 104Q174 190 100 194Q26 190 18 104Q10 34 100 34Z', c) + p('M160 54Q186 72 182 104Q174 190 100 194Q168 160 160 54Z', o),
      () => p('M30 76h140v86H30Z', '#dfe6f2') + p('M140 60L156 18 161 20 147 64Z', a) + `<circle cx="160" cy="14" r="7" fill="${a}"/><rect x="10" y="94" width="22" height="42" rx="8" fill="${a}"/><rect x="168" y="94" width="22" height="42" rx="8" fill="${ao}"/>` + pieds + rond + `<circle cx="100" cy="115" r="70" fill="${a}"/><circle cx="100" cy="115" r="64" fill="${ao}"/>`,
      () => pieds + rond + p('M4 72Q10 2 100 2T196 72Q150 60 100 60T4 72Z', a) + p('M196 72Q192 16 140 6Q176 30 172 66Z', ao) + `<circle cx="100" cy="24" r="13" fill="#fbf6ea"/><circle cx="52" cy="34" r="10" fill="#fbf6ea"/><circle cx="148" cy="34" r="10" fill="#fbf6ea"/><circle cx="24" cy="56" r="7" fill="#fbf6ea"/><circle cx="176" cy="56" r="7" fill="#fbf6ea"/><circle cx="76" cy="49" r="6" fill="#fbf6ea"/><circle cx="126" cy="49" r="6" fill="#fbf6ea"/>`,
      () => p('M36 126H16Q4 126 4 112V84Q4 74 13 74T22 84V106H36ZM164 118H184Q196 118 196 104V72Q196 62 187 62T178 72V98H164Z', c) + p('M184 118Q196 118 196 104V72Q196 62 187 62Q190 90 186 104Z', o) + p('M24 190V112a76 76 0 0 1 152 0V190Z', c) + p('M176 190V112a76 76 0 0 0-16-46V190Z', o) + p('M52 54h4V178h-4ZM74 42h4V60h-4ZM122 42h4V60h-4ZM34 92h4V176h-4ZM162 92h4V176h-4Z', cl) + p('M100 40Q82 36 80 24Q90 24 92 28Q90 14 100 8Q110 14 108 28Q110 24 120 24Q118 36 100 40Z', a) + `<circle cx="100" cy="30" r="5" fill="#fbf6ea"/>` + p('M22 178H178L168 208H32Z', a) + p('M14 166H186V182H14Z', a) + p('M168 166H186V182H178L168 208H152L162 182Z', ao),
      () => p('M100 48Q58 40 46 12Q66 14 78 26Q74 10 82 0Q92 8 96 20Q96 6 104 0Q112 8 110 22Q116 8 126 4Q130 16 124 28Q138 14 156 16Q142 42 100 48Z', a) + p('M126 4Q130 16 124 28Q138 14 156 16Q142 42 100 48Q124 34 126 4Z', ao) + pieds + p('M100 38Q176 38 176 116T100 194 24 116 100 38Z', c) + p('M164 72Q176 92 176 116Q176 194 100 194Q166 172 164 72Z', o) + [[34, 92], [31, 116], [36, 142], [50, 164], [72, 180], [100, 186], [128, 180], [150, 164], [164, 142], [169, 116], [166, 92], [52, 66], [72, 50], [100, 45], [128, 50], [148, 66]].map(([x, y]) => p(`M${x} ${y - 6}l5 6-5 6-5-6Z`, cl)).join(''),
      () => pieds + rond + p('M40 66L30 12 60 36 78 6 100 32 122 6 140 36 170 12 160 66Q100 44 40 66Z', a) + p('M122 6L140 36 170 12 160 66Q146 60 130 57Z', ao) + p('M40 66Q100 44 160 66L161 57Q100 34 39 57Z', cl) + `<circle cx="30" cy="12" r="7" fill="#fbf6ea"/><circle cx="78" cy="7" r="7" fill="#fbf6ea"/><circle cx="122" cy="7" r="7" fill="#fbf6ea"/><circle cx="170" cy="12" r="7" fill="#fbf6ea"/>`,
      () => p('M18 96H182L164 208H36Z', c) + p('M182 96L164 208H146L160 96Z', o) + p('M32 104h6l12 100h-6ZM168 104h-6l-12 100h6ZM76 176h4v28h-4ZM98 178h4v26h-4ZM120 176h4v28h-4Z', o) + `<circle cx="100" cy="112" r="74" fill="${c}"/>` + p('M8 84Q4 64 26 60Q28 42 50 42Q54 26 76 26Q84 12 100 12T124 26Q146 26 150 42Q172 42 174 60Q196 64 192 84Q184 98 168 90Q150 58 100 56T32 90Q16 98 8 84Z', '#fdf6f0') + p('M150 42Q172 42 174 60Q196 64 192 84Q184 98 168 90Q176 72 150 42Z', '#e8dcd8') + `<circle cx="100" cy="10" r="10" fill="${a}"/>`,
      () => p('M44 160Q20 166 14 188Q4 190 4 178L0 184Q2 204 20 202Q40 200 52 184ZM156 160Q180 166 186 188Q196 190 196 178L200 184Q198 204 180 202Q160 200 148 184Z', o) + p('M62 176Q48 186 46 200Q36 198 32 208H58Q70 200 78 186ZM138 176Q152 186 154 200Q164 198 168 208H142Q130 200 122 186ZM88 184Q84 196 74 208H96L100 190 104 208H126Q116 196 112 184Z', c) + rond + `<circle cx="48" cy="70" r="9" fill="${a}"/><circle cx="66" cy="54" r="5" fill="${a}"/><circle cx="148" cy="64" r="7" fill="${a}"/><circle cx="33" cy="106" r="5" fill="${a}"/><circle cx="166" cy="90" r="5" fill="${a}"/><circle cx="102" cy="46" r="6" fill="${a}"/>`,
      () => p('M8 150h20v16H8ZM172 150h20v16H172Z', '#c9ced6') + p('M2 144h9v28H2ZM189 144h9v28h-9Z', '#eef1f5') + pieds + carre(20) + p('M20 66V34Q20 22 34 22H166Q180 22 180 34V66L166 58 152 70 136 54 120 60 100 50 82 60 64 54 48 70 34 58Z', a) + p('M180 66V34Q180 22 166 22H154Q164 26 164 38V60L166 58Z', ao),
    ][type]() + '<circle cx="100" cy="115" r="60" fill="#0b0812"/>';
  }
  return { N, U, COQUES, SITES, lien, coque, HUMEURS, ALIAS, REGLAGES, POSE, TEMPS, MAXE, jouer, deballerHumeurs, verifierHumeur, chargerHumeurs, trouver, cleYeux, Acteur, vue, verifier, ouvrir, fermer, paquet, deballer, entete, nomCarte };
})();
if (typeof module !== 'undefined') module.exports = Mokto;

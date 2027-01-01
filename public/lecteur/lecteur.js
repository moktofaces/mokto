// This Source Code Form is subject to the terms of the Mozilla Public License, v. 2.0. If a copy of the MPL was not distributed with this file, You can obtain one at https://mozilla.org/MPL/2.0/.
// Le lecteur Mokto : un visage a poser dans n'importe quelle page ou appli, qui ecoute, reflechit et parle.
//   <script src="mokto-lecteur.js"></script>  <mokto-visage nom="igloo" coque></mokto-visage>
// Le mode d'emploi est dans docs/lecteur.md. Ce fichier est la source ; outils/apercu.mjs le rassemble avec le moteur dans mokto-lecteur.js.
(() => {
  const F = Mokto, N = F.N, borne = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, VISAGES = {};
  const fiche = (code, r) => F.verifierHumeur({ code, nom: code, ...r }), etapes = (c, ...l) => l.map(e => ({ ...c, ...e }));
  // ---- les etats d'un assistant : des humeurs comme les autres. base : quels yeux prendre quand le visage en change selon l'humeur
  const ETATS = {
    repos: null,
    ecoute: fiche('ecoute', { haut: 0, pupille: 68, sourire: 25, large: 80, regard: 0, ry: -4, clin: 7, vitesse: 10 }),
    reflechit: fiche('reflechit', { haut: 18, vitesse: 7, regard: 0, clin: 6, etapes: etapes({ haut: 18, bas: 6, sourire: 0, large: 55, pupille: 45, ry: -65, passage: 6, tenue: 9 }, { rx: 45, coin: 30, bx: 15 }, { rx: -40, coin: -25, bx: -10, ry: -55 }, { rx: 10, ry: -75, haut: 34, large: 45 }) }),
    parle: null,
    fini: fiche('fini', { base: 1, haut: 2, bas: 26, sourire: 100, ouvert: 70, large: 110, vitesse: 14, drapeaux: 4, etapes: etapes({ bas: 26, sourire: 100, passage: 3, tenue: 7 }, { haut: 60, ouvert: 0, large: 90 }, { haut: 2, ouvert: 90, large: 112, effet: 2, tenue: 12 }) }),
    erreur: fiche('erreur', { haut: 12, incl: -55, sourire: -55, large: 70, pupille: 38, regard: 15, vitesse: 10, etapes: etapes({ haut: 12, incl: -55, sourire: -55, large: 70, pupille: 38, passage: 3, tenue: 10 }, { rx: 0 }, { rx: -45, ry: 25 }, { rx: 45, ry: 25 }) }),
    dort: 'dodo'
  };

  // ---- l'oreille : du son vers { niveau, ouvert, large, dents, hauteur, attaque, voix }. Tout se calcule ici, rien n'est enregistre ni envoye.
  // niveau 0..1, regle tout seul entre le bruit de fond et la voix la plus forte. ouvert 0..1, large 0..1 (0 : « ou », 1 : « i »), dents 0..1 (« s », « ch »).
  // les frequences se calculent ici, a partir du son brut (Fourier, fenetre de Blackman, comme AnalyserNode) : celles du navigateur ne sont pas fiables partout
  const TF = 2048, REV = new Uint16Array(TF), COS = new Float64Array(TF / 2), SIN = new Float64Array(TF / 2), FEN = new Float64Array(TF), RE = new Float64Array(TF), IM = new Float64Array(TF);
  for (let i = 0; i < TF; i++) { REV[i] = REV[i >> 1] >> 1 | (i & 1 ? TF >> 1 : 0); const a = 2 * Math.PI * i / TF; FEN[i] = (.42 - .5 * Math.cos(a) + .08 * Math.cos(2 * a)) / TF; if (i < TF / 2) { COS[i] = Math.cos(a); SIN[i] = -Math.sin(a); } }
  function frequences(t, f) {
    for (let i = 0; i < TF; i++) { RE[REV[i]] = t[i] * FEN[i]; IM[i] = 0; }
    for (let l = 2; l <= TF; l *= 2) for (let h = l / 2, pas = TF / l, i = 0; i < TF; i += l) for (let k = 0; k < h; k++) {
      const c = COS[k * pas], s = SIN[k * pas], p = i + k, q = p + h, x = RE[q] * c - IM[q] * s, y = RE[q] * s + IM[q] * c; RE[q] = RE[p] - x; IM[q] = IM[p] - y; RE[p] += x; IM[p] += y;
    }
    for (let i = 0; i < TF / 2; i++) f[i] = 10 * Math.log10(RE[i] * RE[i] + IM[i] * IM[i] + 1e-20);
  }

  class Oreille {
    constructor(ctx) { this.an = ctx.createAnalyser(); this.an.fftSize = 2048; this.pas = ctx.sampleRate / 2048; this.t = new Float32Array(2048); this.f = new Float32Array(1024); this.raz(); }
    raz() { this.bas = -62; this.haut = -26; this.sif = .25; this.m = -100; this.f0 = 0; this.avant = 0; this.r = { niveau: 0, ouvert: 0, large: .5, dents: 0, hauteur: 0, attaque: 0, voix: false, db: -100 }; }
    force(a, b) { let s = 0; for (let i = Math.max(1, Math.round(a / this.pas)), z = Math.min(1023, Math.round(b / this.pas)); i <= z; i++) s += 10 ** (this.f[i] / 10); return s; }
    lire(dt) {
      this.an.getFloatTimeDomainData(this.t); frequences(this.t, this.f); return this.mesurer(dt);
    }
    mesurer(dt) {
      const t = this.t, r = this.r; let s = 0; for (let i = 1024; i < 2048; i++) s += t[i] * t[i]; const db = 10 * Math.log10(s / 1024 + 1e-10); r.db = db;
      // le bruit de fond descend vite et remonte lentement ; la voix la plus forte, l'inverse
      this.bas += (db - this.bas) * borne(dt * (db < this.bas ? 6 : db < this.bas + 9 ? .5 : .02)); this.bas = borne(this.bas, -85, -35);
      this.haut += (db - this.haut) * borne(dt * (db > this.haut ? 8 : db > this.bas + 14 ? .25 : .01)); this.haut = borne(this.haut, Math.max(this.bas + 18, -50), 0);
      const n = borne((db - this.bas - 7) / (this.haut - this.bas - 7)); r.voix = n > .06; r.attaque = borne((n - this.avant) * 3); this.avant += (n - this.avant) * borne(dt * 9); r.niveau = n;
      if (!r.voix) { r.ouvert = 0; r.dents = 0; r.hauteur += (0 - r.hauteur) * borne(dt * 3); return r; }
      // les voyelles se distinguent par leurs bosses : « a » vers 800 Hz, « i » et « e » au-dessus de 1800 Hz, « ou » seulement en bas. Seuils en decibels, regles sur des voix de synthese.
      const grave = this.force(180, 520), a = this.force(560, 1250), i = this.force(1750, 3600), sif = this.force(4200, 9500), db2 = (x, y) => 10 * Math.log10((x + 1e-14) / (y + 1e-14));
      r.dents = Math.max(borne((db2(sif, grave + a + i) + 7) / 7), borne((db2(i, grave + a) - 6) / 8)); const pa = borne((db2(a, grave) + 12) / 20), pi = borne((db2(i, grave + a) + 21) / 14);
      r.ouvert = borne((n * .55 + .45) * (.3 + .7 * pa) * (1 - .8 * r.dents) * (n < .2 ? n * 5 : 1)); r.large = borne(.12 + .85 * pi + .25 * pa * (1 - pi));
      // une vraie voix n'est pas faite que de « s » : si tout y ressemble, le micro deforme le son, et la bouche suit alors le volume
      this.sif += (r.dents - this.sif) * borne(dt * .8); if (this.sif > .65) { r.ouvert = Math.max(r.ouvert, n * .85); r.dents = 0; }
      const h = r.dents < .4 ? this.note() : 0; if (h) { const l = Math.log2(h); this.f0 = this.f0 ? this.f0 + (l - this.f0) * borne(dt * .7) : l; r.hauteur += (borne((l - this.f0) * 3, -1, 1) - r.hauteur) * borne(dt * 8); }
      return r;
    }
    note() {                                         // la hauteur de la voix, 75 a 420 Hz : le decalage ou le son se ressemble le plus
      const t = this.t, fe = this.pas * 2048, q = 4, n = 1024 / q | 0, d0 = Math.floor(fe / 420 / q), d1 = Math.min(n - 1, Math.ceil(fe / 75 / q)); let m = 0, k = 0, e = 0; for (let i = 0; i < n; i++) e += t[i * q] ** 2; if (e < 1e-6) return 0;
      for (let d = d0; d <= d1; d++) { let s = 0, e2 = 0; for (let i = 0; i < n; i++) { const b = t[(i + d) * q]; s += t[i * q] * b; e2 += b * b; } s /= Math.sqrt(e * e2) + 1e-9; if (s > m + .02) { m = s; k = d; } } return m > .55 ? fe / (k * q) : 0;
    }
  }

  // ---- du texte vers des formes de bouche, pour une voix de synthese dont on n'a pas le son : [ouvert, large, dents, duree]
  const FORMES = { a: [.85, .55, 0, 1.1], e: [.45, .6, 0, .8], i: [.25, 1, 0, .9], o: [.6, .2, 0, 1], u: [.25, .08, 0, .9], y: [.25, .95, 0, .8], m: [0, .5, 0, .8], b: [0, .5, 0, .6], p: [0, .5, 0, .6], f: [.1, .6, .5, .7], v: [.1, .6, .4, .6], s: [.12, .85, 1, .8], z: [.12, .85, .8, .7], c: [.18, .7, .5, .6], j: [.2, .3, .7, .7], g: [.25, .5, .2, .6], l: [.35, .6, 0, .5], r: [.3, .5, 0, .5], n: [.18, .6, 0, .5], t: [.15, .65, .4, .45], d: [.18, .6, .2, .45], k: [.25, .5, 0, .5], q: [.25, .3, 0, .5], x: [.15, .8, .8, .8], w: [.2, .05, 0, .6], ' ': [0, .5, 0, .5], ',': [0, .5, 0, 3], '.': [0, .5, 0, 5] };
  function formes(texte) {
    const s = String(texte).toLowerCase().replace(/eau|au/g, 'o').replace(/ou|où/g, 'w').replace(/oi/g, 'wa').replace(/ch/g, 'j').replace(/ph/g, 'f').replace(/qu/g, 'k').replace(/(ai|ei|é|è|ê|ë|œu|eu|er\b|ez\b)/g, 'e').replace(/gn/g, 'n').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/(?<=[a-z]{2})(e|es|ent|s|t|d|x)(?=[\s,.!?;:]|$)/g, '').replace(/[!?;:\n]/g, '.').replace(/(.)\1+/g, '$1');
    return [...s].filter(c => FORMES[c]).slice(0, 4000).map(c => FORMES[c]);
  }

  // l'intonation d'un texte, faute d'entendre la voix : chaque mot fait une petite bosse, la phrase descend, sauf la fin d'une question ; une exclamation part plus haut
  function melodie(mots, texte) {
    const r = []; let deb = 0; mots.forEach((m, i) => {
      if (!/[.!?;:\n]/.test(texte.slice(m.i, m.i + 40).match(/^\S+\s*/)?.[0] ?? '') && i < mots.length - 1) return;
      const p = mots.slice(deb, i + 1), n = p.reduce((s, x) => s + x.l.length, 0) || 1, fin = texte.slice(m.i).match(/^\S+/)?.[0] ?? '', q = fin.includes('?'), ex = fin.includes('!'); let k = 0; deb = i + 1;
      p.forEach((x, w) => x.l.forEach((_, c) => { const u = k++ / n; r.push(borne((ex ? .75 : .4) - (ex ? 1.1 : .9) * u + (w % 2 ? .1 : .4) * Math.sin(Math.PI * (c + .5) / x.l.length) + (q && u > .6 ? (u - .6) * 4 : 0), -1, 1)); }));
    }); return r;
  }

  // les yeux seuls, en grand sur fond noir : meme regle que yeuxSeuls dans app.js
  const sombre = c => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c) && [1, 3, 5].reduce((s, i, k) => s + parseInt(c.slice(i, i + 2), 16) * [.3, .59, .11][k], 0) < 50;
  function seuls(v) {
    const noir = '#10101a', o = v.yeux[0], l = v.yeux.length > 1 ? [-1, 1] : [0];
    return { ...v, pal: [noir, ...v.pal.slice(1)], fond: new Uint8Array(N * N), devant: new Uint8Array(N * N), bouche: null, yeux: l.map((c, i) => {
      const e = v.yeux[i] ?? o, k = Math.min(1.6, 23 / Math.max(e.rx, e.ry)), g = m => m && sombre(m.reglages?.blanc) ? { ...m, reglages: { ...m.reglages, blanc: '#ffffff' } } : m;
      return { ...e, x: 60 + c * 31, y: 60, rx: Math.round(e.rx * k), ry: Math.round(e.ry * k), paup: noir, blanc: sombre(e.blanc) ? '#ffffff' : e.blanc, ...(e.modele ? { modele: g(e.modele) } : {}) }; }) };
  }

  // l'intonation (h, de -1 a 1) sur les yeux : la voix monte, ils s'ouvrent et se levent ; elle descend, ils se baissent et se plissent
  function intonation(f, b, h, k) {
    const p = Math.max(0, h) * k, d = Math.max(0, -h) * k; f.haut = borne(b.haut - 26 * p + 22 * d, 0, 100); f.bas = borne(b.bas - 10 * p + 8 * d, 0, 60); f.pupille = borne(b.pupille + 16 * p - 8 * d, 20, 88);
    f.incl = borne(b.incl - 22 * p + 6 * d, -100, 100); f.ry = borne((b.ry ?? 0) - 45 * p + 35 * d, -100, 100);
  }

  const DOUX = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  class MoktoVisage extends HTMLElement {
    static observedAttributes = ['nom', 'src', 'humeur', 'etat', 'coque', 'yeux'];
    #cv; #a; #cadre; #etat = 'repos'; #humeur = F.HUMEURS[0]; #vif = {}; #oreille; #son; #role = 'parle'; #src; #voix = { niveau: 0, ouvert: 0, large: .5, dents: 0, hauteur: 0, attaque: 0, voix: false }; #m = { o: 0, l: .5, d: 0, haut: 0, bx: 0, by: 0 }; #dernier = -1e9; #main = null; #but = null; #texte = null; #raf = 0; #vu = true; #t = 0; #obs; #data; #tour = 0; #depuis = 0;
    constructor() {
      super(); const o = this.attachShadow({ mode: 'open' }); o.innerHTML = '<style>:host{display:inline-block;width:240px;max-width:100%}:host([hidden]){display:none}div{position:relative;width:100%}canvas{display:block;width:100%;aspect-ratio:1;border-radius:50%}.k canvas{position:absolute;left:22%;top:28%;width:56%}svg{display:block;width:100%;height:auto}</style><div part="cadre"><span></span><canvas part="ecran" role="img"></canvas></div>';
      this.#cadre = o.querySelector('div'); this.#cv = o.querySelector('canvas'); this.#a = new F.Acteur(this.#cv);
    }
    connectedCallback() {
      if (!this.#data && !this.hasAttribute('src') && this.hasAttribute('nom')) this.#charger();
      this.#obs ??= typeof IntersectionObserver === 'function' ? new IntersectionObserver(l => { this.#vu = l.at(-1).isIntersecting; this.#lancer(); }) : null; this.#obs?.observe(this); this.#lancer();
    }
    disconnectedCallback() { this.#obs?.disconnect(); cancelAnimationFrame(this.#raf); this.#raf = 0; queueMicrotask(() => { if (!this.isConnected) this.taire(); }); }
    attributeChangedCallback(k, _, v) { if (k === 'nom' || k === 'src') this.#charger(); else if (k === 'humeur') this.humeur = v ?? 'neutre'; else if (k === 'etat') this.etat = v ?? 'repos'; else if (this.#data) this.visage = this.#data; }
    async #charger() {
      const src = this.getAttribute('src'), n = ++this.#tour; if (!src) { const d = VISAGES[this.getAttribute('nom')]; if (d) this.visage = d; return; }
      try { const r = await fetch(src); if (!r.ok) throw Error(r.status); const d = await r.json(); if (n === this.#tour) this.visage = d; } catch (e) { if (n === this.#tour) this.dispatchEvent(new CustomEvent('erreur', { detail: 'visage illisible : ' + src + ' (' + e.message + ')' })); }
    }
    /** le visage, tel que l'editeur Mokto l'exporte */
    get visage() { return this.#data; }
    set visage(d) {
      const v = F.verifier(d); if (!v) throw Error('Ce visage n\'est pas un visage Mokto.'); this.#data = v; let o = F.ouvrir(v);
      if (this.hasAttribute('yeux')) o = seuls(o);
      const k = this.hasAttribute('coque'); this.#cadre.className = k ? 'k' : ''; this.#cadre.firstChild.innerHTML = k ? '<svg viewBox="0 0 200 210" aria-hidden="true">' + F.coque(v.coque) + '</svg>' : '';      // couleurs et type verifies juste au-dessus
      this.#cv.setAttribute('aria-label', v.nom); this.#a.charger(o); this.#a.figer(this.#humeur); this.#lancer(); this.dispatchEvent(new CustomEvent('pret'));
    }
    /** l'humeur de fond : 'content', 'fache'... ou une humeur entiere, exportee de l'editeur */
    get humeur() { return this.#humeur.code; }
    set humeur(h) { const f = typeof h === 'object' && h ? F.verifierHumeur(h) : F.trouver(h ?? 'neutre'); if (f) this.#humeur = f; this.#lancer(); }
    /** 'repos', 'ecoute', 'reflechit', 'parle', 'fini', 'erreur' ou 'dort' */
    get etat() { return this.#etat; }
    set etat(e) { if (!(e in ETATS) || e === this.#etat) return; this.#etat = e; this.#depuis = performance.now(); this.#lancer(); this.dispatchEvent(new CustomEvent('etat', { detail: e })); }
    /** ou il regarde, de -1 a 1 ; sans argument, il redevient libre */
    regarder(x, y) { this.#but = x === undefined || x === null ? null : [borne(+x || 0, -1, 1), borne(+y || 0, -1, 1)]; this.#lancer(); }
    /** le volume de la voix, de 0 a 1, si l'appli le mesure deja ; a rappeler souvent. large : 0 « ou », 1 « i » */
    parler(ouvert, large = .55) { this.#main = { o: borne(+ouvert || 0), l: borne(+large || 0), t: performance.now() }; this.#lancer(); }
    /** branche un son : 'micro', un MediaStream, un <audio>, un <video> ou un AudioNode. role 'parle' : sa bouche suit ; 'ecoute' : il ecoute quelqu'un. A lancer depuis un clic. */
    async ecouter(source = 'micro', { role = 'parle', contexte } = {}) {
      this.couper(); const n = this.#src = { n: Symbol() }; let flux = source, aMoi = false;
      if (source === 'micro') { if (!navigator.mediaDevices?.getUserMedia) throw Error('Le micro demande une page en https.');
        // les memes reglages pour les deux roles : ceux qui marchent aussi sur iPhone
        flux = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false } }); aMoi = true; }
      if (this.#src !== n) { if (aMoi) flux.getTracks().forEach(t => t.stop()); return; }
      const media = typeof HTMLMediaElement !== 'undefined' && flux instanceof HTMLMediaElement, noeud = !media && !(flux instanceof MediaStream), ctx = noeud ? flux.context : contexte ?? (aMoi ? n.ctx = new AudioContext() : MoktoVisage.contexte ??= new AudioContext());      // un contexte neuf par prise de micro : sur iPhone, la frequence du son change avec le micro, et un ancien contexte n'entend plus rien
      if (ctx.state !== 'running') await Promise.race([ctx.resume().catch(() => {}), new Promise(f => setTimeout(f, 2000))]);      // sans clic, certains navigateurs ne repondent jamais
      if (this.#src !== n) { if (aMoi) flux.getTracks().forEach(t => t.stop()); return; }
      if (aMoi && ctx.state !== 'running') { flux.getTracks().forEach(t => t.stop()); this.#src = null; n.ctx?.close().catch(() => {}); throw Error('le navigateur bloque le son, touche encore le bouton.'); }
      const s = noeud ? flux : media ? (flux.moktoSource ??= ctx.createMediaElementSource(flux)) : ctx.createMediaStreamSource(flux); this.#oreille = new Oreille(ctx); s.connect(this.#oreille.an);
      const muet = ctx.createGain(); muet.gain.value = 0; this.#oreille.an.connect(muet).connect(ctx.destination);      // une analyse reliee a rien peut rester arretee selon le navigateur ; volume zero : on n'entend rien
      if (media && !flux.moktoSorti) { s.connect(ctx.destination); flux.moktoSorti = true; }
      Object.assign(n, { s, muet, flux: aMoi ? flux : null }); if (n.ctx) ctx.onstatechange = () => { if (this.#src === n && ctx.state !== 'running' && ctx.state !== 'closed') ctx.resume().catch(() => {}); };      // un appel ou une autre appli l'a coupe
      this.#role = role; this.etat = role === 'ecoute' ? 'ecoute' : 'repos'; this.#lancer();
    }
    /** debranche le son, et rend le micro */
    couper() { const s = this.#src; this.#src = null; if (s?.s) try { s.s.disconnect(this.#oreille.an); s.muet.disconnect(); } catch { /* deja debranche */ } s?.flux?.getTracks().forEach(t => t.stop()); if (s?.ctx) { s.ctx.onstatechange = null; if (s.ctx.state !== 'closed') s.ctx.close().catch(() => {}); } this.#oreille = null; if (s && ['ecoute', 'parle'].includes(this.#etat)) this.etat = 'repos'; }
    /** dit un texte avec la voix du navigateur ; voix: false ne fait que bouger la bouche. Rend une promesse, tenue a la fin. */
    dire(texte, { voix = true, langue = 'fr-FR', vitesse = 1, ton = 1 } = {}) {
      this.#texte?.fin(); const mots = [...(texte = String(texte)).matchAll(/\S+\s*/g)].map(m => ({ i: m.index, l: formes(m[0]) })), l = mots.flatMap(m => m.l); if (!l.length) return Promise.resolve();
      return new Promise(ok => {
        const T = this.#texte = { l, h: melodie(mots, texte), k: 0, t: performance.now(), pas: 78 / vitesse, attend: false, fin: () => { if (this.#texte !== T) return; this.#texte = null; clearTimeout(T.garde); if (T.dit) speechSynthesis.cancel(); this.#lancer(); ok(); } };
        const S = typeof speechSynthesis === 'undefined' ? null : speechSynthesis; if (voix && S) {
          const u = T.dit = new SpeechSynthesisUtterance(String(texte)); u.lang = langue; u.rate = vitesse; u.pitch = ton; T.attend = true; T.garde = setTimeout(() => { T.attend = false; T.t = performance.now(); T.dit = null; }, 1500);      // pas de voix sur cet appareil : la bouche seule
          u.onstart = () => { clearTimeout(T.garde); T.attend = false; T.parle = true; T.t = performance.now(); }; u.onend = () => { T.dit = null; T.fin(); }; u.onerror = () => { if (T.dit) { T.dit = null; T.parle = false; T.attend = false; T.t = performance.now(); } };
          u.onboundary = e => { let k = 0; for (const m of mots) { if (m.i >= e.charIndex) break; k += m.l.length; } if (e.name !== 'sentence' && k < l.length) { T.k = k; T.t = performance.now(); } }; S.cancel(); S.speak(u);
        }
        this.#lancer();
      });
    }
    /** arrete tout : la voix et l'ecoute */
    taire() { this.#texte?.fin(); this.couper(); this.#main = null; }
    /** ce que l'oreille entend en ce moment, pour afficher un niveau */
    get son() { return { ...this.#voix }; }
    /** le nom du micro utilise, ou null */
    get micro() { return this.#src?.flux?.getAudioTracks()[0]?.label ?? null; }
    /** pour comprendre un micro qui ne marche pas : l'etat du son, en une ligne */
    get diagnostic() {
      const s = this.#src, p = s?.flux?.getAudioTracks()[0], c = s?.s?.context, v = this.#voix, x = n => Number(n ?? NaN).toFixed(2);
      return `role ${this.#role} | etat ${this.#etat} | son ${c ? c.state + ' ' + c.sampleRate : 'aucun'} | piste ${p ? p.readyState + (p.muted ? ' muette ' : ' ') + (p.getSettings?.().sampleRate ?? '?') : 'aucune'} | db ${x(v.db)} niveau ${x(v.niveau)} ouvert ${x(v.ouvert)} dents ${x(v.dents)} large ${x(v.large)} | bouche ${x(this.#m.o)} | texte ${this.#texte ? 'oui' : 'non'}`;
    }

    #lancer() { if (!this.#raf && this.isConnected && this.#data && this.#vu) this.#raf = requestAnimationFrame(t => { this.#t = t; this.#image(t); }); }
    #entendre(t, dt) {                               // la voix du moment, d'ou qu'elle vienne : le son, un volume donne par l'appli, ou un texte
      const T = this.#texte; if (T) {
        if (T.attend) return null; let f = T.l[T.k]; while (f && t - T.t >= f[3] * T.pas) { T.t += f[3] * T.pas; f = T.l[++T.k]; } if (!f) { if (!T.parle) T.fin(); return null; }
        return { niveau: f[0] ? .5 + f[0] * .3 : f[2] ? .3 : 0, ouvert: f[0], large: f[1], dents: f[2], hauteur: T.h[T.k] ?? 0, attaque: 0, voix: f[0] > 0 || f[2] > 0 };
      }
      if (this.#main) { if (t - this.#main.t < 250) { const { o, l } = this.#main; return { niveau: o, ouvert: o, large: l, dents: 0, hauteur: 0, attaque: 0, voix: o > .04 }; } this.#main = null; }
      return this.#oreille ? this.#oreille.lire(dt) : null;
    }
    #image(t) {
      const a = this.#a, m = this.#m, dt = Math.min(.1, (t - this.#t) / 1000) || .016; this.#t = t;
      const r = this.#entendre(t, dt), ecoute = !!this.#oreille && this.#role === 'ecoute' && !this.#texte && !this.#main; this.#voix = r ?? { niveau: 0, ouvert: 0, large: .5, dents: 0, hauteur: 0, attaque: 0, voix: false };
      if (r?.voix) { this.#dernier = t; if (!ecoute && ['repos', 'reflechit'].includes(this.#etat)) this.etat = 'parle'; }
      const silence = t - this.#dernier, parle = !ecoute && silence < 700, v = this.#voix; if (this.#etat === 'parle' && silence > 700 && !this.#texte) this.etat = 'repos';
      // la bouche s'ouvre vite et se ferme un peu moins vite, comme une vraie
      const vers = (k, c, h, b) => { m[k] = (m[k] + (c - m[k]) * (1 - Math.exp(-dt * (c > m[k] ? h : b)))) || 0; }; vers('o', ecoute ? 0 : v.ouvert, 38, 24); vers('l', v.voix ? v.large : .5, 20, 20); vers('d', v.dents, 30, 20); vers('haut', v.hauteur, 9, 9);
      const e = ETATS[this.#etat], fond = e === 'dodo' ? F.trouver('dodo') : e ?? this.#humeur, bouge = parle || ecoute || this.#but || m.o > .02;
      if (!bouge) a.humeur = fond; else {
        const f = this.#vif, b = fond.etapes?.length ? { ...fond, ...fond.etapes[0] } : fond; Object.assign(f, b, { etapes: [], souffle: 0 });
        if (parle || m.o > .02) {                    // il parle : la bouche fait les sons, les yeux ne suivent que l'intonation
          f.vitesse = 45; f.ouvert = borne(m.o * 150, 0, 170); f.large = borne(58 + 62 * m.l, 40, 125); f.sourire = b.sourire * (1 - .55 * m.o) + 22 * (m.d ?? 0); f.coin = 0; f.drapeaux = (b.drapeaux ?? 0) & ~2;
          intonation(f, b, m.haut, 1); f.regard = this.#main ? Math.min(b.regard, 28) : 0;      // un volume seul ne dit rien de l'intonation : le regard reste vivant
        } else if (ecoute) {                         // il ecoute : ses yeux suivent l'intonation de l'autre, la bouche reste discrete
          f.vitesse = 18; intonation(f, b, m.haut, .7); f.sourire = b.sourire + 25 * Math.max(0, m.haut);
        }
        if (this.#but) { f.rx = this.#but[0] * 100; f.ry = borne(this.#but[1] * 100 + (parle ? -12 * m.haut : 0), -100, 100); f.regard = 0; f.vitesse = Math.max(f.vitesse, 14); }
        a.humeur = f;
      }
      this.#yeux(a, m, ecoute ? .6 : 1, dt);
      if (DOUX) { a.pr = t + 1e4; a.cgx = a.cgy = 0; }
      if (!a.t || t - a.t > 1000) { a.t = t; a.pr = t + 500; a.pc = Math.max(a.pc, t + 800); }
      a.animer(t); this.#raf = 0; if (this.isConnected && this.#vu) this.#raf = requestAnimationFrame(x => this.#image(x));
      if (this.#etat === 'fini' && t - this.#depuis > 3200) this.etat = 'repos';
    }
    // certains yeux (Kawaii, Pixel...) n'ont ni pupille ni paupiere qui bouge : tous montent et grandissent un peu quand la voix monte, l'inverse quand elle descend, et penchent vers ce qu'il regarde
    #yeux(a, m, k, dt) {
      const b = this.#but ?? [0, 0], q = DOUX ? .4 : 1, z = 1 - Math.exp(-dt * 12); m.bx += (b[0] * 3.5 - m.bx) * z; m.by += (b[1] * 3 - m.by) * z; const e = 1 + (m.haut > 0 ? .15 : .08) * m.haut * k * q, dx = m.bx, dy = m.by - (m.haut > 0 ? 4 : 2.5) * m.haut * k * q;
      const suivre = o => ({ ...o, x: o.x + dx, y: o.y + dy, rx: o.rx * e, ry: o.ry * e }); for (const y of a.yc ?? []) { y.base ??= y.o; y.o = suivre(y.base); } if (a.yeux) a.yeux = a.yeux.map(o => { const base = o.base ?? o; return { ...suivre(base), base }; });
    }
  }

  globalThis.MoktoLecteur = { MoktoVisage, Oreille, formes, ETATS: Object.keys(ETATS), definir(nom, visage) { VISAGES[nom] = visage; if (typeof document !== 'undefined') for (const e of document.querySelectorAll('mokto-visage')) if (e.getAttribute('nom') === nom && !e.hasAttribute('src')) e.visage = visage; } };
  if (!customElements.get('mokto-visage')) customElements.define('mokto-visage', MoktoVisage);
})();

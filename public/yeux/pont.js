// Branche les yeux en templates sur moteur.js.
// Un oeil de visage peut avoir "modele": { tpl: nom du template, reglages: {...} }. Sur le site, il est dessine avec ce template.
// Ou "modele": { tpl: "Dessiné", reglages, dessin } : des yeux dessines au crayon (yeux/dessin.js), le dessin garde plie (Dessin.serrer).
// Un oeil peut aussi avoir "humeurs": { content: modele, fache: null } : d'autres yeux pour ces humeurs (null : l'oeil classique).
// Vers la carte, le modele resolu part en binaire (yeux/carte.js) : elle dessine les memes calques. Les autres champs de l'oeil restent
// l'oeil classique, pour les cartes dont le programme est d'avant la 0.6.
// A charger apres moteur.js, yeux/calques.js, yeux/carte.js, yeux/modeles.js et yeux/dessin.js, et avant app.js.
// La carte sert aussi ce fichier a sa page, sans modeles.js ni dessin.js : les yeux y arrivent deja resolus, dans "calques".
(() => {
  const F = Mokto, LISTE = typeof MODELES === 'undefined' ? [] : MODELES, TPL = new Map(LISTE.map(t => [t.nom, t])), DESSINE = 'Dessiné', MAXD = 300000;

  // le champ "modele" d'un oeil venu d'ailleurs : renvoie un modele propre, ou undefined. Meme regle dans serveur/index.js.
  function lireModele(m) {
    if (!m || typeof m !== 'object' || typeof m.tpl !== 'string' || !m.tpl.trim() || m.tpl.length > 24) return;
    const r = {}, l = m.reglages && typeof m.reglages === 'object' && !Array.isArray(m.reglages) ? Object.entries(m.reglages) : [];
    if (l.length > 40) return;
    for (const [k, v] of l) {
      if (!/^[a-zA-Z_]\w{0,23}$/.test(k)) return;
      if (typeof v === 'number' ? !isFinite(v) : typeof v === 'string' ? v.length > 24 || /[\u0000-\u001f<>]/.test(v) : typeof v !== 'boolean') return;
      r[k] = v;
    }
    if (m.tpl !== DESSINE) return { tpl: m.tpl, reglages: r };
    try { const d = Dessin.serrer(m.dessin); if (JSON.stringify(d).length <= MAXD) return { tpl: m.tpl, reglages: r, dessin: d }; } catch {}
  }
  // le champ "humeurs" d'un oeil : d'autres yeux pour certaines humeurs, { code de l'humeur: modele, ou null pour l'oeil classique }. Meme regle dans serveur/index.js.
  const MAXH = 12;
  function lireHumeurs(h) {
    if (!h || typeof h !== 'object' || Array.isArray(h)) return; const r = {}, l = Object.entries(h).slice(0, MAXH);
    for (const [k, m] of l) if (/^[a-z][a-z0-9]{2,14}$/.test(k) && k !== 'neutre' && k !== 'auto') { if (m === null) r[k] = null; else { const x = lireModele(m); if (x) r[k] = x; } }
    if (Object.keys(r).length && JSON.stringify(r).length <= MAXD) return r;
  }
  const verifier0 = F.verifier;
  F.verifier = d => {
    const r = verifier0(d);
    if (r && Array.isArray(d?.yeux)) r.yeux.forEach((o, i) => { const m = lireModele(d.yeux[i]?.modele); if (m) o.modele = m; const h = lireHumeurs(d.yeux[i]?.humeurs); if (h) o.humeurs = h; });
    return r;
  };

  // template + reglages + peau -> modele pret a dessiner, garde en memoire (l'editeur recharge le visage a chaque geste)
  // un oeil dessine : son template est fait depuis le dessin, cote gauche ou droit (cote > 0) ; ces modeles sont lourds, on en garde peu
  const memoire = new Map(), memD = new Map();
  function modele(m, peau, cote = -1) {
    const dessine = m.tpl === DESSINE && m.dessin, droit = dessine && cote > 0 && m.dessin.droit ? 'droit' : 'gauche';
    const t = dessine ? null : TPL.get(m.tpl); if (!t && !dessine) return null;
    const k = m.tpl + '|' + peau + '|' + JSON.stringify(m.reglages) + (dessine ? '|' + droit + '|' + JSON.stringify(m.dessin) : ''), mem = dessine ? memD : memoire;
    if (!mem.has(k)) {
      let M = null; try { M = Calques.preparer(Calques.resoudre(t ?? Dessin.versTemplate(m.dessin, droit), m.reglages, peau).modele); } catch (e) { console.warn('yeux « ' + m.tpl + ' » :', e.message); }
      if (mem.size > (dessine ? 12 : 200)) mem.delete(mem.keys().next().value);
      mem.set(k, M);
    } else { const M = mem.get(k); mem.delete(k); mem.set(k, M); }      // le plus recent reste
    return mem.get(k);
  }

  // le paquet de la carte : chaque oeil en template y ajoute ses calques, en binaire
  const paquet0 = F.paquet, entete0 = F.entete, decodes = new WeakMap();
  const decoder = b => { if (!decodes.has(b)) decodes.set(b, CarteYeux.decoder(b)); return decodes.get(b); };
  function pourCarte(d) {
    if (!d.yeux?.some(o => o.modele || o.humeurs)) return d;
    const de = (o, m) => m ? modele(m, d.pal[0], o.cote) : null, trop = l => l.reduce((s, M) => s + (M ? CarteYeux.aretes(M) : 0), 0) > CarteYeux.MAXARETES;
    const codes = new Map(), coder = M => { if (!M) return null; if (!codes.has(M)) codes.set(M, CarteYeux.coder(M)); return codes.get(M); };
    let ms = d.yeux.map(o => de(o, o.modele)); if (trop(ms)) ms = ms.map(() => null);
    const r = d.yeux.map((o, i) => { const { modele: _, humeurs: __, ...r } = o; return ms[i] ? { ...r, calques: coder(ms[i]) } : r; });
    for (const k of new Set(d.yeux.flatMap(o => Object.keys(o.humeurs ?? {})))) {      // trop charges pour la carte : cette humeur garde les yeux de tous les jours
      const l = d.yeux.map((o, i) => o.humeurs && k in o.humeurs ? de(o, o.humeurs[k]) : ms[i]); if (!trop(l)) l.forEach((M, i) => { (r[i].calquesH ??= {})[k] = coder(M); });
    }
    return { ...d, yeux: r };
  }
  F.paquet = (liste, ...r) => paquet0(liste.map(pourCarte), ...r);
  F.entete = d => entete0(pourCarte(d));

  // l'Acteur dessine la peau, la bouche et les yeux classiques ; les yeux en template sont poses par-dessus, hors des pixels "devant"
  const A = F.Acteur.prototype, charger0 = A.charger, dessiner0 = A.dessiner;
  A.charger = function (v) {
    this.vo = v; this.cles = [...new Set(v.yeux.flatMap(o => Object.keys(o.humeurs ?? o.calquesH ?? {})))]; this.attend = null;
    poser.call(this, F.cleYeux(this.cles, this.fiche));
  };
  // les yeux d'une humeur (cle : son code), ou ceux de tous les jours ('')
  function poser(cle) {
    this.cleY = cle; const v = this.vo, yc = [], classiques = [];
    for (const o of v.yeux) {
      const h = o.humeurs ?? o.calquesH, x = cle && h && cle in h ? h[cle] : o.calques ?? o.modele, M = x && (x instanceof Uint8Array ? decoder(x) : modele(x, v.pal[0], o.cote));
      if (M) yc.push({ o, M }); else classiques.push(o);
    }
    this.yc = yc; charger0.call(this, yc.length ? { ...v, yeux: classiques } : v);
  }
  // l'humeur change, et ses yeux aussi : un clignement cache le changement, a mi-chemin. Meme regle dans moteur.h (animer et calculer).
  const animer0 = A.animer, figer0 = A.figer;
  A.animer = function (ms) {
    if (this.cles?.length) {
      const cle = this.maitre ? this.maitre.cleY : F.cleYeux(this.cles, this.fiche);
      if (cle === this.cleY) this.attend = null;
      else if (this.maitre) poser.call(this, cle);
      else if (this.attend?.cle !== cle) { this.attend = { cle, ms }; this.fin = ms + 220; }
      else if (ms - this.attend.ms >= 110) { this.attend = null; poser.call(this, cle); }
    }
    animer0.call(this, ms);
  };
  A.figer = function (h) { this.humeur = h; if (this.cles?.length) { const cle = F.cleYeux(this.cles, this.fiche); this.attend = null; if (cle !== this.cleY) poser.call(this, cle); } figer0.call(this, h); };
  // cercle : "#rrggbb", l'anneau de couleur au bord de l'ecran, le meme que ligneCercle dans moteur.h
  A.dessiner = function () {
    dessiner0.call(this); yeuxCalques.call(this);
    if (this.cercle) { const x = this.x; x.strokeStyle = this.cercle; x.lineWidth = 16; x.beginPath(); x.arc(120, 120, 120, 0, 7); x.stroke(); }
  };
  function yeuxCalques() {
    if (!this.yc?.length || !this.v) return;
    const p = this.p, ec = this.ec ??= new Calques.Ecran(this.cv);
    const e = { haut: p[0], bas: p[1], incl: p[2], sourire: p[3] / 10, ouvert: p[4] / 20, large: p[5], pupille: p[6], oeil: p[7], gx: this.gx, gy: this.gy, clin: this.clin, t: this.t };
    ec.commencer(null, { px: this.im.data, masque: this.v.devant });
    for (const { o, M } of this.yc) ec.oeil(M, { cx: o.x * 2, cy: o.y * 2, s: Math.min(o.rx * 2 / M.boite.rx, o.ry * 2 / M.boite.ry), cote: o.cote }, e);
    ec.finir();
  }

  // des reglages au hasard, pour le bouton du meme nom
  function hasard(params) {
    const h = Math.random, r = {};
    const couleur = () => { const t = h(), s = .55 + h() * .4, l = .35 + h() * .35, f = n => { const k = (n + t * 12) % 12; return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return '#' + [f(0), f(8), f(4)].map(x => Math.round(x * 255).toString(16).padStart(2, '0')).join(''); };
    for (const p of params) r[p.id] = p.type === 'nombre' ? +(Math.round((p.min + h() * (p.max - p.min)) / p.pas) * p.pas).toFixed(4) : p.type === 'choix' ? p.options[Math.floor(h() * p.options.length)] : p.type === 'oui' ? h() < .5 : couleur();
    return r;
  }

  F.TEMPLATES = LISTE; F.DESSINE = DESSINE; F.lireModele = lireModele; F.lireHumeurs = lireHumeurs; F.MAXH = MAXH; F.modeleOeil = modele; F.hasardReglages = hasard;
})();

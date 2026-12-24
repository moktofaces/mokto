// Branche les yeux en templates sur moteur.js, sans le modifier : moteur.js reste identique a moteur.h, et la carte n'a pas a etre recompilee.
// Un oeil de visage peut avoir "modele": { tpl: nom du template, reglages: {...} }. Sur le site, il est dessine avec ce template.
// Ou "modele": { tpl: "Dessiné", reglages, dessin } : des yeux dessines au crayon (yeux/dessin.js), le dessin garde plie (Dessin.serrer).
// La carte ne connait pas encore les templates : elle dessine l'oeil classique, avec les autres champs de l'oeil (secours).
// A charger apres moteur.js, yeux/calques.js, yeux/modeles.js et yeux/dessin.js, et avant app.js.
(() => {
  const F = Mokto, TPL = new Map(MODELES.map(t => [t.nom, t])), DESSINE = 'Dessiné', MAXD = 300000;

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
  const verifier0 = F.verifier;
  F.verifier = d => {
    const r = verifier0(d);
    if (r && Array.isArray(d?.yeux)) r.yeux.forEach((o, i) => { const m = lireModele(d.yeux[i]?.modele); if (m) o.modele = m; });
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

  // l'Acteur dessine la peau, la bouche et les yeux classiques ; les yeux en template sont poses par-dessus, hors des pixels "devant"
  const A = F.Acteur.prototype, charger0 = A.charger, dessiner0 = A.dessiner;
  A.charger = function (v) {
    const yc = [], classiques = v.yeux.filter(o => { const M = o.modele && modele(o.modele, v.pal[0], o.cote); if (M) yc.push({ o, M }); return !M; });
    this.yc = yc; charger0.call(this, yc.length ? { ...v, yeux: classiques } : v);
  };
  A.dessiner = function () {
    dessiner0.call(this);
    if (!this.yc?.length || !this.v) return;
    const p = this.p, ec = this.ec ??= new Calques.Ecran(this.cv);
    const e = { haut: p[0], bas: p[1], incl: p[2], sourire: p[3] / 10, ouvert: p[4] / 20, large: p[5], pupille: p[6], oeil: p[7], gx: this.gx, gy: this.gy, clin: this.clin, t: this.t };
    ec.commencer(null, { px: this.im.data, masque: this.v.devant });
    for (const { o, M } of this.yc) ec.oeil(M, { cx: o.x * 2, cy: o.y * 2, s: Math.min(o.rx * 2 / M.boite.rx, o.ry * 2 / M.boite.ry), cote: o.cote }, e);
    ec.finir();
  };

  // des reglages au hasard, pour le bouton du meme nom
  function hasard(params) {
    const h = Math.random, r = {};
    const couleur = () => { const t = h(), s = .55 + h() * .4, l = .35 + h() * .35, f = n => { const k = (n + t * 12) % 12; return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return '#' + [f(0), f(8), f(4)].map(x => Math.round(x * 255).toString(16).padStart(2, '0')).join(''); };
    for (const p of params) r[p.id] = p.type === 'nombre' ? +(Math.round((p.min + h() * (p.max - p.min)) / p.pas) * p.pas).toFixed(4) : p.type === 'choix' ? p.options[Math.floor(h() * p.options.length)] : p.type === 'oui' ? h() < .5 : couleur();
    return r;
  }

  F.TEMPLATES = MODELES; F.DESSINE = DESSINE; F.lireModele = lireModele; F.modeleOeil = modele; F.hasardReglages = hasard;
})();

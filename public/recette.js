// Recette : un visage décrit en JSON simple, qu'on écrit à la main ou qu'une IA écrit (comme un fichier OpenSCAD).
// Recette.lire(texte) -> { visage, notes } ou une erreur claire ; Recette.ecrire(visage) -> la recette ; Recette.consignes() -> le texte à donner à une IA.
// Site seulement : le visage obtenu passe par Mokto.verifier comme les autres. Le dessin à main levée de l'éditeur n'est pas dans la recette.
(() => {
  const F = Mokto, D = () => typeof Dessin !== 'undefined' ? Dessin : window.Dessin;      // yeux/dessin.js
  const BOUCHES = ['Simple', 'Dents', 'Crocs', 'Citrouille', 'Charbons', 'Barres LED', 'Chat', 'Bec', 'Moustache', 'Langue tirée', 'Zigzag', 'Petite ronde', 'Cœur', 'Lèvres', 'Cousue', 'Dents serrées', 'Lapin', 'Vague', 'Requin', 'Grand rire', 'En coin', 'Vampire', 'Défenses', 'Pixels', 'Chewing-gum', 'Triangle', 'Barbichette', 'Édentée', 'Tétine', 'Bave'];
  const CLASSIQUE = 'Classique', DESSINE = F.DESSINE ?? 'Dessiné';
  const DEFAUT = { peau: '#f0b060', yeux: { y: 48, ecart: 50, rx: 18, ry: 19, centre: 11, iris: '#3a9be0', blanc: '#ffffff', contour: '#2a1830' }, bouche: { y: 92, largeur: 30, contour: '#2a1830', interieur: '#8c1c3c', dents: '#ffffff', langue: '#ff7088' } };
  const COQUES = () => F.COQUES ?? ['Ronde', 'Monstre à cornes', 'Chat', 'Robot', 'Citrouille', 'Bonnet', 'Rocher', 'Bonnet et barbe', 'Ourson', 'Chien', 'Grenouille', 'Hibou', 'Fantôme', 'Fraise', 'Planète', 'Borne d\'arcade', 'Vampire', 'Momie', 'Chevalier', 'Pirate', 'Sorcière', 'Dragon', 'Lapin', 'Renard', 'Lion', 'Pingouin', 'Requin', 'Abeille', 'Araignée', 'Licorne', 'Dinosaure', 'Extraterrestre', 'Astronaute', 'Champignon', 'Cactus', 'Ananas', 'Couronne', 'Cupcake', 'Poulpe', 'Créature à boulons'];
  const templates = () => (F.TEMPLATES ?? []).filter(t => t.nom !== DESSINE);

  class Faute extends Error {}
  const faute = (ou, m) => { throw new Faute((ou ? ou + ' : ' : '') + m); };
  const couleur = (v, ou) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : faute(ou, 'une couleur comme "#3a9be0"');
  const nombre = (v, a, b, ou) => typeof v === 'number' && isFinite(v) && v >= a && v <= b ? Math.round(v) : faute(ou, 'un nombre entre ' + a + ' et ' + b);
  const oui = (v, ou) => typeof v === 'boolean' ? v : faute(ou, 'true ou false');
  const parmi = (v, l, ou) => l.includes(v) ? v : faute(ou, 'une de ces valeurs : ' + l.map(x => JSON.stringify(x)).join(', '));
  function champs(o, connus, ou, notes) {               // un champ inconnu n'arrête rien, mais on le dit
    if (!o || typeof o !== 'object' || Array.isArray(o)) faute(ou, 'un objet { ... }');
    for (const k of Object.keys(o)) if (!connus.includes(k)) notes.push((ou ? ou + '.' : '') + k + ' est inconnu, ignoré. Champs possibles : ' + connus.join(', ') + '.');
    return o;
  }

  // ---- réglages d'un template : chaque valeur est vérifiée d'après ses "params" ----
  function reglages(T, r = {}, ou, notes) {
    const P = new Map(T.params.map(p => [p.id, p])), out = {};
    champs(r, [...P.keys()], ou, notes);
    for (const [k, v] of Object.entries(r)) {
      const p = P.get(k); if (!p) continue; const o = ou + '.' + k;
      out[k] = p.type === 'nombre' ? (typeof v === 'number' && v >= p.min && v <= p.max ? v : faute(o, 'un nombre entre ' + p.min + ' et ' + p.max))
        : p.type === 'couleur' ? couleur(v, o) : p.type === 'choix' ? parmi(v, p.options, o) : p.type === 'oui' ? oui(v, o) : v;
    }
    return out;
  }

  // ---- lire : recette -> visage ----
  function lire(texte) {
    let r; try { r = typeof texte === 'string' ? JSON.parse(texte) : texte; } catch (e) { faute('', 'ce n\'est pas du JSON valide (' + e.message.replace(/^JSON\.parse: /, '') + '). Une virgule ou un guillemet manque peut-être.'); }
    const notes = [];
    champs(r, ['mokto', 'type', 'nom', 'peau', 'coque', 'yeux', 'bouche', 'tags'], '', notes);
    if (r.mokto !== undefined && r.mokto !== 1) faute('mokto', 'la version de la recette, 1');
    if (r.type !== undefined && r.type !== 'visage') faute('type', '"visage" (les yeux seuls viendront plus tard)');
    const nom = typeof r.nom === 'string' && r.nom.trim() ? r.nom.trim().slice(0, 24) : 'Sans nom', peau = r.peau === undefined ? DEFAUT.peau : couleur(r.peau, 'peau');
    // coque
    const q = champs(r.coque ?? {}, ['forme', 'couleur', 'accent', 'lien'], 'coque', notes), lc = COQUES();
    const coque = { type: q.forme === undefined ? 0 : lc.indexOf(parmi(q.forme, lc, 'coque.forme')), couleur: q.couleur === undefined ? peau : couleur(q.couleur, 'coque.couleur'), accent: q.accent === undefined ? '#ee4438' : couleur(q.accent, 'coque.accent'), modele: typeof q.lien === 'string' ? q.lien : '' };
    // yeux
    const Y = champs(r.yeux ?? {}, ['modele', 'reglages', 'dessin', 'nombre', 'y', 'ecart', 'rx', 'ry', 'centre', 'iris', 'blanc', 'contour', 'paupiere', 'fente', 'lueur', 'humeurs'], 'yeux', notes), d = DEFAUT.yeux;
    const lt = templates().map(t => t.nom), mod = Y.modele === undefined ? CLASSIQUE : parmi(Y.modele, [CLASSIQUE, ...lt, DESSINE], 'yeux.modele');
    const nb = Y.nombre === undefined ? 2 : parmi(Y.nombre, [1, 2], 'yeux.nombre');
    const oeil = { y: Y.y === undefined ? d.y : nombre(Y.y, 10, 110, 'yeux.y'), rx: Y.rx === undefined ? d.rx : nombre(Y.rx, 3, 36, 'yeux.rx'), ry: Y.ry === undefined ? (Y.rx ?? d.rx) + 1 : nombre(Y.ry, 3, 36, 'yeux.ry'),
      ri: Y.centre === undefined ? d.centre : nombre(Y.centre, 1, 30, 'yeux.centre'), fente: Y.fente === undefined ? 0 : +oui(Y.fente, 'yeux.fente'), lueur: Y.lueur === undefined ? 0 : Y.lueur === 'pleine' ? 2 : +oui(Y.lueur, 'yeux.lueur'),
      blanc: Y.blanc === undefined ? d.blanc : couleur(Y.blanc, 'yeux.blanc'), iris: Y.iris === undefined ? d.iris : couleur(Y.iris, 'yeux.iris'), paup: Y.paupiere === undefined ? peau : couleur(Y.paupiere, 'yeux.paupiere'), trt: Y.contour === undefined ? d.contour : couleur(Y.contour, 'yeux.contour') };
    let modele = null;
    if (mod === DESSINE) {
      if (!Y.dessin) faute('yeux.dessin', 'il faut le dessin quand yeux.modele vaut "' + DESSINE + '"');
      try { D().lire(Y.dessin); } catch (e) { faute('yeux.dessin', e.message); }
      modele = F.lireModele({ tpl: DESSINE, reglages: {}, dessin: Y.dessin }); if (!modele) faute('yeux.dessin', 'dessin illisible');
    } else if (mod !== CLASSIQUE) modele = { tpl: mod, reglages: reglages(templates().find(t => t.nom === mod), Y.reglages ?? {}, 'yeux.reglages', notes) };
    else if (Y.reglages !== undefined) notes.push('yeux.reglages sert aux yeux en template : ignoré avec "Classique".');
    if (Y.dessin !== undefined && mod !== DESSINE) notes.push('yeux.dessin sert seulement avec yeux.modele "' + DESSINE + '" : ignoré.');
    let humeurs = null;                                // d'autres yeux pour certaines humeurs
    if (Y.humeurs !== undefined) {
      if (!Y.humeurs || typeof Y.humeurs !== 'object' || Array.isArray(Y.humeurs)) faute('yeux.humeurs', 'un objet { "content": { "modele": ... } }');
      const l = {}; for (const [k, h] of Object.entries(Y.humeurs)) {
        const ou = 'yeux.humeurs.' + k, H = champs(h, ['modele', 'reglages', 'dessin'], ou, notes), m = parmi(H.modele, [CLASSIQUE, ...lt, DESSINE], ou + '.modele');
        if (!/^[a-z][a-z0-9]{2,14}$/.test(k) || k === 'neutre' || k === 'auto') { notes.push(ou + ' : pas le code d\'une humeur, ignoré.'); continue; }
        l[k] = m === CLASSIQUE ? null : m === DESSINE ? F.lireModele({ tpl: DESSINE, reglages: {}, dessin: H.dessin }) ?? faute(ou + '.dessin', 'dessin illisible') : { tpl: m, reglages: reglages(templates().find(t => t.nom === m), H.reglages ?? {}, ou + '.reglages', notes) };
      }
      humeurs = F.lireHumeurs(l) ?? null;
    }
    const ecart = Y.ecart === undefined ? d.ecart : nombre(Y.ecart, 0, 100, 'yeux.ecart');
    const yeux = (nb === 1 ? [{ x: 60, cote: 0 }] : [{ x: 60 - ecart / 2, cote: -1 }, { x: 60 + ecart / 2, cote: 1 }]).map(p => ({ ...oeil, x: Math.round(p.x), cote: p.cote, ...(modele ? { modele: structuredClone(modele) } : {}), ...(humeurs ? { humeurs: structuredClone(humeurs) } : {}) }));
    // bouche
    let bouche = null;
    if (r.bouche !== null) {
      const B = champs(r.bouche ?? {}, ['style', 'y', 'largeur', 'epaisseur', 'hauteur', 'tailleDents', 'contour', 'interieur', 'dents', 'langue', 'lueur'], 'bouche', notes), b = DEFAUT.bouche;
      bouche = { x: 60, y: B.y === undefined ? b.y : nombre(B.y, 10, 115, 'bouche.y'), w: B.largeur === undefined ? b.largeur : nombre(B.largeur, 4, 45, 'bouche.largeur'), style: B.style === undefined ? 1 : BOUCHES.indexOf(parmi(B.style, BOUCHES, 'bouche.style')),
        lueur: B.lueur === undefined ? 0 : +oui(B.lueur, 'bouche.lueur'), trt: B.contour === undefined ? b.contour : couleur(B.contour, 'bouche.contour'), dedans: B.interieur === undefined ? b.interieur : couleur(B.interieur, 'bouche.interieur'),
        ...Object.fromEntries([['ep', 'epaisseur'], ['haut', 'hauteur'], ['dents', 'tailleDents']].filter(([, k]) => B[k] !== undefined).map(([c, k]) => [c, nombre(B[k], 50, 200, 'bouche.' + k)])),
        dent: B.dents === undefined ? { 7: '#f0982e', 8: '#3a2414', 13: '#e8486a', 24: '#ff8fc4', 26: '#3a2414', 28: '#ffd23e', 29: '#8fd8ff' }[BOUCHES.indexOf(B.style)] ?? b.dents : couleur(B.dents, 'bouche.dents'), langue: B.langue === undefined ? b.langue : couleur(B.langue, 'bouche.langue') };
    }
    const N2 = F.N * F.N, visage = F.verifier(F.fermer({ nom, auteur: '', pal: [peau, '#2a1830', '#ffd27a', '#c87c44', '#ffffff', '#ee4438', '#5cc8a8'], fond: new Uint8Array(N2), devant: new Uint8Array(N2), coque, yeux, bouche, tags: Array.isArray(r.tags) ? r.tags : undefined }));
    if (Array.isArray(r.tags)) for (const t of r.tags) if (!(F.TAGS ?? []).includes(t)) notes.push('tags : « ' + t + ' » est inconnu, ignoré.');
    if (!visage) faute('', 'ce visage n\'a pas pu être construit');
    return { visage, notes };
  }

  // ---- écrire : visage -> recette (sans le dessin à main levée) ----
  function ecrire(v) {
    const o = v.yeux[0], m = o?.modele, peau = v.pal[0], lc = COQUES(), r = { mokto: 1, type: 'visage', nom: v.nom, peau, ...(v.tags?.length ? { tags: v.tags } : {}) };
    r.coque = { forme: lc[v.coque?.type ?? 0] ?? lc[0], couleur: v.coque?.couleur ?? peau, accent: v.coque?.accent ?? '#ee4438', ...(v.coque?.modele ? { lien: v.coque.modele } : {}) };
    if (o) {
      const deux = v.yeux.length >= 2;
      r.yeux = { modele: m ? m.tpl : CLASSIQUE, ...(m && m.tpl !== DESSINE ? { reglages: m.reglages } : {}), ...(m?.tpl === DESSINE ? { dessin: m.dessin } : {}), nombre: deux ? 2 : 1, y: o.y, ...(deux ? { ecart: Math.abs(v.yeux[1].x - o.x) } : {}),
        rx: o.rx, ry: o.ry, centre: o.ri, iris: o.iris, blanc: o.blanc, contour: o.trt, ...(o.paup !== peau ? { paupiere: o.paup } : {}), fente: !!o.fente, lueur: o.lueur === 2 ? 'pleine' : !!o.lueur,
        ...(o.humeurs ? { humeurs: Object.fromEntries(Object.entries(o.humeurs).map(([k, m]) => [k, m ? { modele: m.tpl, ...(m.dessin ? { dessin: m.dessin } : { reglages: m.reglages }) } : { modele: CLASSIQUE }])) } : {}) };
    }
    const b = v.bouche; r.bouche = b ? { style: BOUCHES[b.style] ?? BOUCHES[1], y: b.y, largeur: b.w, contour: b.trt, interieur: b.dedans, dents: b.dent, langue: b.langue, lueur: !!b.lueur, ...(b.ep ? { epaisseur: b.ep } : {}), ...(b.haut ? { hauteur: b.haut } : {}), ...(b.dents ? { tailleDents: b.dents } : {}) } : null;
    return r;
  }

  // ---- consignes pour une IA : le format, les choix possibles, un exemple ----
  function consignes() {
    const p = t => t.params.map(x => '    - ' + x.id + ' (' + x.nom + ') : ' + (x.type === 'nombre' ? 'nombre de ' + x.min + ' à ' + x.max : x.type === 'couleur' ? 'couleur "#rrggbb"' : x.type === 'choix' ? 'un de ' + x.options.map(o => '"' + o + '"').join(', ') : x.type === 'oui' ? 'true ou false' : x.type) + (typeof x.defaut === 'string' && x.defaut.startsWith('=') ? '' : ', par défaut ' + JSON.stringify(x.defaut))).join('\n');
    const exemple = { mokto: 1, type: 'visage', nom: 'Hibou', peau: '#8a5a3a', coque: { forme: 'Monstre à cornes', couleur: '#8a5a3a', accent: '#f0b060' }, yeux: { modele: templates()[0]?.nom ?? CLASSIQUE, reglages: {}, y: 50, ecart: 52, rx: 20, ry: 20, iris: '#f08a30' }, bouche: { style: 'Simple', y: 92, largeur: 14 } };
    return `Tu crées un visage pour Mokto : un petit personnage imprimé en 3D, avec un écran rond de 240 × 240 pixels qui affiche des yeux et une bouche animés.
Réponds avec un seul bloc JSON, la « recette », sans commentaire dedans. Je le collerai dans Mokto (Créer > Depuis du code).

Format (tous les champs sont facultatifs, sauf ceux de l'exemple qui t'intéressent) :
{
  "mokto": 1,
  "type": "visage",
  "nom": "24 caractères maximum",
  "peau": "#rrggbb",                    couleur du fond de l'écran
  "tags": [ jusqu'à 4 parmi ${(F.TAGS ?? []).map(t => JSON.stringify(t)).join(', ')} ],   catégories pour la galerie
  "coque": { "forme": ..., "couleur": "#rrggbb", "accent": "#rrggbb" },   le corps imprimé autour de l'écran
  "yeux": {
    "modele": "${CLASSIQUE}", un template ci-dessous, ou "${DESSINE}",
    "reglages": { ... },                 seulement pour un template, voir sa liste
    "nombre": 1 ou 2,                     1 = cyclope au milieu
    "y": 10 à 110,                        hauteur du centre des yeux (l'écran fait 120 de côté, 0 en haut)
    "ecart": 0 à 100,                     distance entre les deux centres
    "rx": 3 à 36, "ry": 3 à 36,           demi-largeur et demi-hauteur d'un œil
    "centre": 1 à 30,                     rayon de l'iris (yeux "${CLASSIQUE}")
    "iris", "blanc", "contour", "paupiere": "#rrggbb",
    "fente": true/false, "lueur": true/false/"pleine" (pleine : lampe de la couleur "blanc", sans iris ni paupière, qui change de couleur selon l'humeur)
    "humeurs": { "content": { "modele": ..., "reglages": { ... } }, ... }   facultatif : d'autres yeux pour certaines humeurs, parmi ${F.HUMEURS.slice(1).map(h => '"' + h.code + '"').join(', ')}
  },
  "bouche": null, ou { "style": ${BOUCHES.map(b => '"' + b + '"').join(', ')}, "y": 10 à 115, "largeur": 4 à 45,
             "contour", "interieur", "dents", "langue": "#rrggbb", "lueur": true/false,
             "epaisseur", "hauteur", "tailleDents": 50 à 200 (100 = normal) }   "dents" est aussi la couleur du bec, de la moustache et des lèvres
}

Formes de coque : ${COQUES().map(c => '"' + c + '"').join(', ')}.

Templates d'yeux et leurs réglages :
${templates().map(t => '  "' + t.nom + '"\n' + p(t)).join('\n')}

Yeux "${DESSINE}" : "dessin": { "taille": une de ${(D()?.TAILLES ?? [16, 24, 32]).join(', ')}, "couleurs": { "a": "#rrggbb", ... }, "pieces": { "dessous", "oeil", "iris", "pupille", "reflet", "dessus" } }
  Chaque pièce est une liste de "taille" rangées de "taille" caractères : "." = vide, une lettre = sa couleur. Lettres de a à z puis de A à Z.
  "oeil" est le fond de l'œil, "iris" et "pupille" suivent le regard, "dessus" (contour) reste fixe, "dessous" est derrière tout.
  Pour l'œil droit différent, ajoute "droit": { les mêmes pièces }. Sinon l'œil droit est le miroir du gauche.

Les humeurs (content, fâché, surpris, endormi…) s'appliquent toutes seules à n'importe quel visage : ne les décris pas.

Exemple :
${JSON.stringify(exemple, null, 2)}
`;
  }

  window.Recette = { lire, ecrire, consignes, Faute, BOUCHES };
})();

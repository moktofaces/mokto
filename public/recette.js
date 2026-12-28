// Recette : un visage décrit en JSON simple, qu'on écrit à la main ou qu'une IA écrit (comme un fichier OpenSCAD).
// Recette.lire(texte) -> { visage, notes } ou une erreur claire ; Recette.ecrire(visage) -> la recette ; Recette.consignes() -> le guide pour une IA ; Recette.message() -> le message court qui y renvoie.
// Site seulement : le visage obtenu passe par Mokto.verifier comme les autres. Le dessin à main levée de l'éditeur n'est pas dans la recette.
(() => {
  const F = Mokto, D = () => typeof Dessin !== 'undefined' ? Dessin : window.Dessin;      // yeux/dessin.js
  F.TAGS = ['Monstres', 'Animaux', 'Robots', 'Héros', 'Pop culture', 'Fêtes', 'Mignons', 'Pixel art'];      // categories d'un visage, meme liste dans serveur/index.js
  const BOUCHES = ['Simple', 'Dents', 'Crocs', 'Citrouille', 'Charbons', 'Barres LED', 'Chat', 'Bec', 'Moustache', 'Langue tirée', 'Zigzag', 'Petite ronde'];
  const CLASSIQUE = 'Classique', DESSINE = F.DESSINE ?? 'Dessiné';
  const DEFAUT = { peau: '#f0b060', yeux: { y: 48, ecart: 50, rx: 18, ry: 19, centre: 11, iris: '#3a9be0', blanc: '#ffffff', contour: '#2a1830' }, bouche: { y: 92, largeur: 30, contour: '#2a1830', interieur: '#8c1c3c', dents: '#ffffff', langue: '#ff7088' } };
  const COQUES = () => F.COQUES ?? ['Ronde', 'Monstre à cornes', 'Chat', 'Robot', 'Citrouille', 'Bonnet', 'Rocher', 'Bonnet et barbe'];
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

  // une reponse d'IA collee en entier : on garde son bloc de code, ou ce qui va de la premiere { a la derniere }
  const extraire = t => { t = t.match(/```\w*\s*(\{[\s\S]*?)```/)?.[1] ?? t; const a = t.indexOf('{'), b = t.lastIndexOf('}'); return a >= 0 && b > a ? t.slice(a, b + 1) : t; };

  // ---- lire : recette -> visage ----
  function lire(texte) {
    let r; try { r = typeof texte === 'string' ? JSON.parse(extraire(texte)) : texte; } catch (e) { faute('', 'ce n\'est pas du JSON valide (' + e.message.replace(/^JSON\.parse: /, '') + '). Une virgule ou un guillemet manque peut-être.'); }
    const notes = [];
    champs(r, ['mokto', 'type', 'nom', 'peau', 'coque', 'yeux', 'bouche', 'tags'], '', notes);
    if (r.mokto !== undefined && r.mokto !== 1) faute('mokto', 'la version de la recette, 1');
    if (r.type !== undefined && r.type !== 'visage') faute('type', '"visage" (les yeux seuls viendront plus tard)');
    const nom = typeof r.nom === 'string' && r.nom.trim() ? r.nom.trim().slice(0, 24) : 'Sans nom', peau = r.peau === undefined ? DEFAUT.peau : couleur(r.peau, 'peau');
    // coque
    const q = champs(r.coque ?? {}, ['forme', 'couleur', 'accent', 'lien'], 'coque', notes), lc = COQUES();
    const coque = { type: q.forme === undefined ? 0 : lc.indexOf(parmi(q.forme, lc, 'coque.forme')), couleur: q.couleur === undefined ? peau : couleur(q.couleur, 'coque.couleur'), accent: q.accent === undefined ? '#ee4438' : couleur(q.accent, 'coque.accent'), modele: typeof q.lien === 'string' ? q.lien : '' };
    // yeux
    const Y = champs(r.yeux ?? {}, ['modele', 'reglages', 'dessin', 'nombre', 'y', 'ecart', 'rx', 'ry', 'centre', 'iris', 'blanc', 'contour', 'paupiere', 'fente', 'lueur'], 'yeux', notes), d = DEFAUT.yeux;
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
    const ecart = Y.ecart === undefined ? d.ecart : nombre(Y.ecart, 0, 100, 'yeux.ecart');
    const yeux = (nb === 1 ? [{ x: 60, cote: 0 }] : [{ x: 60 - ecart / 2, cote: -1 }, { x: 60 + ecart / 2, cote: 1 }]).map(p => ({ ...oeil, x: Math.round(p.x), cote: p.cote, ...(modele ? { modele: structuredClone(modele) } : {}) }));
    // bouche
    let bouche = null;
    if (r.bouche !== null) {
      const B = champs(r.bouche ?? {}, ['style', 'y', 'largeur', 'epaisseur', 'hauteur', 'tailleDents', 'contour', 'interieur', 'dents', 'langue', 'lueur'], 'bouche', notes), b = DEFAUT.bouche;
      bouche = { x: 60, y: B.y === undefined ? b.y : nombre(B.y, 10, 115, 'bouche.y'), w: B.largeur === undefined ? b.largeur : nombre(B.largeur, 4, 45, 'bouche.largeur'), style: B.style === undefined ? 1 : BOUCHES.indexOf(parmi(B.style, BOUCHES, 'bouche.style')),
        lueur: B.lueur === undefined ? 0 : +oui(B.lueur, 'bouche.lueur'), trt: B.contour === undefined ? b.contour : couleur(B.contour, 'bouche.contour'), dedans: B.interieur === undefined ? b.interieur : couleur(B.interieur, 'bouche.interieur'),
        ...Object.fromEntries([['ep', 'epaisseur'], ['haut', 'hauteur'], ['dents', 'tailleDents']].filter(([, k]) => B[k] !== undefined).map(([c, k]) => [c, nombre(B[k], 50, 200, 'bouche.' + k)])),
        dent: B.dents === undefined ? { 7: '#f0982e', 8: '#3a2414' }[BOUCHES.indexOf(B.style)] ?? b.dents : couleur(B.dents, 'bouche.dents'), langue: B.langue === undefined ? b.langue : couleur(B.langue, 'bouche.langue') };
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
        rx: o.rx, ry: o.ry, centre: o.ri, iris: o.iris, blanc: o.blanc, contour: o.trt, ...(o.paup !== peau ? { paupiere: o.paup } : {}), fente: !!o.fente, lueur: o.lueur === 2 ? 'pleine' : !!o.lueur };
    }
    const b = v.bouche; r.bouche = b ? { style: BOUCHES[b.style] ?? BOUCHES[1], y: b.y, largeur: b.w, contour: b.trt, interieur: b.dedans, dents: b.dent, langue: b.langue, lueur: !!b.lueur, ...(b.ep ? { epaisseur: b.ep } : {}), ...(b.haut ? { hauteur: b.haut } : {}), ...(b.dents ? { tailleDents: b.dents } : {}) } : null;
    return r;
  }

  // ---- consignes pour une IA : le format, les choix possibles, des exemples. Aussi dans docs/recette-ia.md (node outils/ia.mjs) ----
  const LIEN = 'https://raw.githubusercontent.com/moktofaces/mokto/main/docs/recette-ia.md';
  // le message court : l'IA va lire le guide elle-meme
  const message = () => `Lis ce guide en entier, puis suis-le pour me créer un visage Mokto :
${LIEN}

Si tu n'arrives pas à ouvrir ce lien, dis-le-moi et n'invente pas le format : je te collerai le guide.

Le visage que je veux : `;

  const EXEMPLES = () => {
    const net = ({ taille, couleurs, pieces }) => ({ taille, couleurs, pieces });
    return [
      ['Un hibou, avec un modèle d\'yeux. Les couleurs des yeux sont dans "reglages".', { mokto: 1, type: 'visage', nom: 'Hibou', peau: '#8a5a3a', tags: ['Animaux'], coque: { forme: 'Chat', couleur: '#8a5a3a', accent: '#f0b060' },
        yeux: { modele: 'Réaliste', reglages: { iris: '#f08a30', blanc: '#fff3d0', contour: '#2a1810', paupiere: '#6a4028', tailleIris: 60 }, y: 48, ecart: 52, rx: 23, ry: 22 }, bouche: { style: 'Bec', y: 88, largeur: 12, contour: '#2a1810', dents: '#f0982e' } }],
      ['Un cyclope, avec les yeux classiques. Les couleurs sont directement dans "yeux".', { mokto: 1, type: 'visage', nom: 'Gluant', peau: '#6fbf4a', tags: ['Monstres'], coque: { forme: 'Monstre à cornes', couleur: '#6fbf4a', accent: '#ffe8b0' },
        yeux: { modele: CLASSIQUE, nombre: 1, y: 46, rx: 32, ry: 31, centre: 17, iris: '#8a3fd0', blanc: '#fffaec', contour: '#1c3a14', paupiere: '#58a038' }, bouche: { style: 'Crocs', y: 97, largeur: 28, contour: '#1c3a14', interieur: '#5a1430', dents: '#ffffff', langue: '#ff7088' } }],
      ['Des yeux dessinés en pixels. Chaque pièce a exactement 16 rangées de 16 caractères.', { mokto: 1, type: 'visage', nom: 'Pixou', peau: '#ffb0c8', tags: ['Pixel art', 'Mignons'], coque: { forme: 'Ronde', couleur: '#ffb0c8', accent: '#e8475a' },
        yeux: { modele: DESSINE, dessin: net(D().exemple(16)), y: 50, ecart: 52, rx: 21, ry: 20 }, bouche: { style: 'Simple', y: 88, largeur: 12 } }]
    ];
  };

  function consignes() {
    const p = t => t.params.map(x => '- `' + x.id + '` (' + x.nom + ') : ' + (x.type === 'nombre' ? 'nombre de ' + x.min + ' à ' + x.max : x.type === 'couleur' ? 'couleur' : x.type === 'choix' ? 'un de ' + x.options.map(o => '`"' + o + '"`').join(', ') : x.type === 'oui' ? '`true` ou `false`' : x.type) + (typeof x.defaut === 'string' && /^[=$]/.test(x.defaut) ? '' : ', par défaut `' + JSON.stringify(x.defaut) + '`') + (t.fond === '$' + x.id ? '. Sans effet dans une recette' : '')).join('\n');
    const codes = l => l.map(x => '`"' + x + '"`').join(', ');
    return `# Créer un visage Mokto : guide pour une IA

Mokto est un petit personnage imprimé en 3D, avec un écran rond qui affiche des yeux et une bouche animés.
Tu décris son visage en JSON, dans une « recette ». La personne la colle sur https://moktofaces.com, dans **Créer > Depuis du code**, et voit le résultat animé.

## Ta façon de travailler

1. Si la personne a décrit un visage, fais-le sans poser de questions : choisis toi-même ce qui manque. Sinon, demande-lui seulement quel personnage elle veut.
2. Réponds avec **un seul bloc de code JSON**, complet et valide : pas de commentaire, pas de virgule en trop, pas de « … ». Une phrase d'explication hors du bloc suffit.
3. N'utilise que les champs et les valeurs de ce guide, écrits exactement pareil, accents et majuscules compris.
4. Si elle demande une retouche, change seulement ce qu'elle demande et redonne la recette **entière**.
5. Si elle te colle un message de Mokto (« À revoir. yeux.rx : un nombre entre 3 et 36 »), corrige ce champ et redonne la recette entière.
6. Si elle demande quelque chose que la recette ne sait pas faire (voir « Limites »), dis-le et propose ce qui s'en approche.

## Le repère

- Le visage fait 120 de large et 120 de haut. \`y\` vaut 0 en haut et 120 en bas ; le milieu est à 60.
- L'écran est **rond** : les coins sont invisibles. Seul le cercle de rayon 60 autour du centre se voit.
- Tout est centré et symétrique : tu ne donnes pas de \`x\`.
- Toutes les couleurs s'écrivent \`"#rrggbb"\`, avec six chiffres.

## Les champs

Tous sont facultatifs. Les nombres sont entiers, sauf dans \`reglages\`.

| Champ | Valeur |
|---|---|
| \`mokto\` | \`1\` |
| \`type\` | \`"visage"\` |
| \`nom\` | 24 caractères au plus |
| \`peau\` | couleur du fond de l'écran |
| \`tags\` | liste de 4 au plus, parmi ${codes(F.TAGS)} |
| \`coque\` | le corps imprimé autour de l'écran, voir plus bas |
| \`yeux\` | voir plus bas |
| \`bouche\` | voir plus bas, ou \`null\` pour ne pas en mettre |

### coque

| Champ | Valeur |
|---|---|
| \`forme\` | ${codes(COQUES())} |
| \`couleur\` | couleur du corps, souvent la même que \`peau\` |
| \`accent\` | couleur des détails : cornes, bonnet, oreilles… |

### yeux

| Champ | Valeur |
|---|---|
| \`modele\` | ${codes([CLASSIQUE, ...templates().map(t => t.nom), DESSINE])} |
| \`nombre\` | \`2\`, ou \`1\` pour un cyclope |
| \`y\` | 10 à 110, hauteur du centre des yeux |
| \`ecart\` | 0 à 100, distance entre les centres des deux yeux |
| \`rx\`, \`ry\` | 3 à 36, demi-largeur et demi-hauteur d'un œil |
| \`reglages\` | seulement pour ${codes(templates().map(t => t.nom))} |
| \`dessin\` | seulement pour \`"${DESSINE}"\`, où il est obligatoire |

Ces champs ne changent que les yeux \`"${CLASSIQUE}"\` :

| Champ | Valeur |
|---|---|
| \`centre\` | 1 à 30, rayon de l'iris, plus petit que \`rx\` et \`ry\` |
| \`iris\`, \`blanc\`, \`contour\`, \`paupiere\` | couleurs ; \`paupiere\` vaut \`peau\` si tu ne la donnes pas |
| \`fente\` | \`true\` : pupille verticale, comme un chat |
| \`lueur\` | \`true\` : l'œil luit doucement. \`"pleine"\` : l'œil est une lampe de la couleur \`blanc\`, sans iris ni pupille |

**Piège le plus courant :** avec un autre modèle que \`"${CLASSIQUE}"\`, les couleurs des yeux vont dans \`reglages\` (ou dans \`dessin\`), pas directement dans \`yeux\`.

### bouche

| Champ | Valeur |
|---|---|
| \`style\` | ${codes(BOUCHES)} |
| \`y\` | 10 à 115, hauteur |
| \`largeur\` | 4 à 45, **demi**-largeur |
| \`contour\`, \`interieur\`, \`dents\`, \`langue\` | couleurs ; \`dents\` est aussi la couleur du bec et de la moustache |
| \`lueur\` | \`true\` ou \`false\` |
| \`epaisseur\`, \`hauteur\`, \`tailleDents\` | 50 à 200, 100 = normal |

## Les modèles d'yeux et leurs réglages

Ne mets dans \`reglages\` que ce que tu changes.

${templates().map(t => '### ' + t.nom + '\n\n' + p(t)).join('\n\n')}

## Les yeux dessinés

Avec \`"modele": "${DESSINE}"\`, tu dessines l'œil **gauche** en pixels. L'œil droit est son miroir. À réserver aux yeux qu'aucun modèle ne sait faire : cœur, étoile, spirale…

\`dessin\` contient :

- \`taille\` : côté de la grille. Prends **16**, ou 24 pour plus de détail : au-delà, les erreurs de comptage sont fréquentes. Tailles acceptées : ${D().TAILLES.join(', ')}.
- \`couleurs\` : une lettre (a à z, puis A à Z) par couleur, comme \`{ "a": "#1b1b2f" }\`.
- \`pieces\` : les pièces ci-dessous. Chacune est une liste de \`taille\` rangées de \`taille\` caractères, où \`.\` est vide. Seule \`oeil\` est obligatoire.
- \`droit\` : facultatif, les mêmes pièces pour un œil droit différent.

| Pièce, de l'arrière vers l'avant | Rôle |
|---|---|
${D().PIECES.map(x => '| `' + x.id + '` | ' + x.aide + ' |').join('\n')}

Compte les caractères de chaque rangée et le nombre de rangées avant de répondre. Centre le dessin et garde l'iris et la pupille au milieu : ils bougent tout seuls.

## Réussir un beau visage

- **Bon départ :** deux yeux à \`y\` 50, \`ecart\` 50, \`rx\` et \`ry\` entre 18 et 22, bouche à \`y\` 92. Un cyclope : \`y\` 46, \`rx\` et \`ry\` autour de 33.
- **Yeux dans le cercle :** \`ecart ÷ 2 + rx\` ne dépasse pas 57.
- **Yeux séparés :** \`ecart\` est plus grand que \`2 × rx\`.
- **Bouche sous les yeux :** \`y\` de la bouche dépasse \`y + ry\` des yeux d'au moins 12. Plus elle est basse, plus le cercle est étroit : \`largeur\` 42 au plus à \`y\` 90, 32 au plus à \`y\` 100.
- **Contraste :** l'écran est petit. Le contour et la bouche doivent se détacher nettement de \`peau\`, et l'iris du blanc de l'œil.
- **Peu de couleurs :** deux ou trois teintes fortes. Un contour très foncé de la même teinte que la peau est plus doux que du noir.
- **Caractère :** de grands yeux bas et écartés avec une petite bouche font mignon ; des yeux étroits, des crocs et des couleurs vives font méchant ; un fond presque noir et le modèle \`"Robot"\` font machine.

## Limites

- **Humeurs :** content, fâché, surpris, endormi… s'appliquent toutes seules à tous les visages. Il n'y a pas de champ pour les choisir ni pour animer.
- **Dessin sur la peau :** nez, taches, joues, lunettes ou cicatrices ne sont pas dans la recette. La personne peut les ajouter avec « Ouvrir dans l'éditeur », puis « Dessiner sur le visage ».
- **Coque :** seulement les formes de la liste.

## Exemples

${EXEMPLES().map(([t, r]) => t + '\n\n```json\n' + JSON.stringify(r, null, 2) + '\n```').join('\n\n')}

## Avant de répondre, vérifie

- Le JSON est complet et valide, dans un seul bloc de code.
- Chaque valeur est dans ses limites, chaque nom est écrit comme dans ce guide.
- Les couleurs des yeux sont au bon endroit : \`yeux\` pour \`"${CLASSIQUE}"\`, \`reglages\` pour un autre modèle, \`dessin\` pour \`"${DESSINE}"\`.
- Les yeux tiennent dans le cercle, ne se touchent pas et ne touchent pas la bouche.
`;
  }

  window.Recette = { lire, ecrire, consignes, message, EXEMPLES, Faute, BOUCHES };
})();

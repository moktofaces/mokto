# Yeux en templates : reprise

Prototype commencé le 20/12/2026, passé en templates le 21/12/2026, **branché dans l'éditeur du site** le même jour. **Sur la carte depuis le 26/12/2026** : voir « Sur la carte ».

## Dans l'éditeur du site

Onglet « Yeux et bouche », pour chaque œil :
- **Style** : « Classique » (l'œil de `moteur.js`), un template, ou « Dessiné au crayon » (voir plus bas).
- **Largeur** et **Hauteur** : la taille de l'œil sur le visage (champs `rx`, `ry` de l'œil). On place toujours l'œil en le faisant glisser.
- Avec un template : son panneau de réglages, construit d'après ses `params`, plus « Au hasard » et « Par défaut ».
- « Les deux yeux pareils » recopie aussi le template et ses réglages sur l'autre œil.
- **Mes yeux** : « Garder ces yeux dans « Mes yeux » » les range à part (`localStorage`, clé `mokto.mes-yeux`, 40 au maximum). La liste « Mes yeux » les pose sur l'œil choisi, sur n'importe quel visage.

Dans un visage, un œil en template a un champ en plus : `"modele": { "tpl": "Chat", "reglages": { ... } }`. Ses autres champs restent ceux de l'œil classique, que dessine une carte dont le programme est trop ancien.

### Yeux selon l'humeur

Un œil peut avoir en plus `"humeurs": { "content": { "tpl": "Amoureux", "reglages": {} }, "dodo": null }` : d'autres yeux pour ces humeurs, `null` pour l'œil classique. Les clés sont des codes d'humeur, officielles ou customs, 12 au plus, jamais `neutre` ni `auto`. `lireHumeurs` (`pont.js`) et `humeursOeil` (`serveur/index.js`) suivent la même règle.

- Choix : le code de l'humeur, sinon celui de son officielle de secours (`base`), sinon les yeux de tous les jours (`Mokto.cleYeux`).
- Le changement attend le milieu d'un clignement, lancé exprès (110 ms). Même règle dans `pont.js` et `moteur.h`.
- Sur la carte : `Visage.jeux` donne la position d'une table, un nombre puis des `JeuC` (code de l'humeur, position des quatre yeux). Le site écrit une ligne par humeur du paquet qui a ses yeux, la règle de secours déjà appliquée. Deux yeux pareils partagent un bloc. Une carte d'avant la 0.9 ignore cette table.
- Une humeur dont les yeux dépassent 256 arêtes garde ceux de tous les jours sur la carte.

Comment c'est branché : `public/yeux/pont.js`, chargé après `moteur.js` et avant `app.js`.
- Il étend `Mokto.verifier` pour garder `modele` (même règle que `modeleOeil` dans `serveur/index.js`, qui le garde aussi à l'enregistrement).
- Il étend `Mokto.Acteur` : `charger` retire les yeux en template de la liste classique, `dessiner` les pose par-dessus l'image de l'Acteur (sauf sur les pixels `devant`). Partout où le site montre un visage (éditeur, aperçu, galerie, humeurs), les yeux en template apparaissent.
- Le template est retrouvé **par son nom** dans `MODELES`. Un nom inconnu, ou un template en erreur : l'œil classique est dessiné.

**Yeux dessinés dans l'éditeur** : Style « Dessiné au crayon ». Depuis un template, ça convertit ce template (comme « Retoucher au crayon », sous ses réglages) ; depuis l'œil classique, ça part de l'exemple. Le panneau montre « Partir de » (un template ou « Mes yeux »), l'atelier, puis les réglages du template Dessiné. Avec « Les deux yeux pareils », les deux yeux partagent un dessin, et l'atelier propose Œil gauche / Œil droit comme dans la page de test. Sans, chaque œil du visage a son propre dessin et l'atelier ne montre que lui (`Atelier.fixer`). Le Ctrl+Z de l'atelier passe avant celui de l'éditeur ; l'annulation de l'éditeur garde un point par série de traits (1,5 s sans dessiner). « Mes yeux » garde aussi les dessins.

Le champ devient `"modele": { "tpl": "Dessiné", "reglages": {...}, "dessin": {...} }`, avec le dessin **plié** (`Dessin.serrer`) : chaque pièce en une chaîne, `/` entre les rangées, les répétitions comptées (`12.` = 12 cases vides), les vides de fin de rangée omis. Un exemple en 128 cases passe de 84 ko à 3 ko. `Dessin.lire` accepte les deux formes. `pont.js` relit tout le dessin (un dessin abîmé : œil classique), 300 ko au plus (un Réaliste converti en 256 cases : 6 ko). Le serveur (`dessinOeil`) vérifie le format à grands traits : taille, couleurs, caractères permis, même limite. L'œil de droite (`cote` > 0) prend `dessin.droit` s'il existe. Les modèles d'yeux dessinés sont gardés à part dans `pont.js` (12 au plus, ils sont lourds) ; `Mokto.modeleOeil(modele, peau, cote)` sert aussi à l'aperçu de l'atelier.

## Yeux dessinés (atelier, aussi dans la page de test)

Dans la page de test, le template « Dessiné, au crayon » ouvre un atelier : on dessine sur une grille de 16 à 256 cases, **pièce par pièce**. Sous la grille, l'atelier montre **le vrai rendu** de l'œil (même moteur, mêmes réglages, peau du visage, humeur neutre, regard au centre), et le bord de la pièce choisie en jaune ; « Pièce seule » la montre sans le reste. **Œil gauche / Œil droit** : le droit est le miroir du gauche tant qu'on ne le choisit pas ; le choisir le détache (on part du gauche retourné), « Remettre le droit en miroir » le recolle. Les pièces :
- **Derrière l'œil** : toujours visible, sous tout le reste (halo, engrenage, ombre).
- **Fond de l'œil** (obligatoire) : le blanc. Les paupières se ferment dans sa boîte, les autres pièces restent dedans.
- **Iris** et **Pupille** : suivent le regard.
- **Reflet** : suit le regard un peu moins.
- **Contour et dessus** : contour, cils, sourcils, toujours visibles par-dessus les paupières.

**Partir d'un template** : « Partir de » (un template ou « Mes yeux ») dans le bloc Dessin, ou « Retoucher au crayon » sous les réglages d'un autre template. `Dessin.depuisModele(M, taille, etat)` (128 cases dans l'éditeur, 96 dans la page de test) rend chaque calque du modèle seul (humeur neutre, regard au centre, sans paupières) sur fond noir puis blanc, en déduit la transparence, ramène à la grille (une case pleine si elle est couverte à moitié) et réduit les couleurs (k-moyennes, 48 au plus, assez pour des dégradés doux). Au-delà de 128 cases, le modèle est rendu deux fois plus grand, en quatre morceaux d'écran, pour que chaque case ait au moins un pixel à lire. Calque → pièce : sans paupière et avant le fond = derrière ; sans paupière après = dessus ; nom `pupil*`, `reflet*`, `iris*` ; un calque qui suit le regard = iris ; le reste = fond. Le réglage « Le regard bouge de » reprend le mouvement de l'iris du template. Les animations propres au template (engrenage qui tourne, pupille qui se dilate) sont perdues.

L'atelier montre **les calques** en liste, du dessus vers le fond : vignette, rôle, couleurs utilisées, case pour le cacher sous la grille. La palette range d'abord les couleurs du calque choisi, puis les autres (52 au plus : de a à z puis de A à Z).

Outils : crayon de 1 à 10 cases (clic droit = gomme), zoom ×1 à ×8 (aussi Ctrl + molette, vers la souris ; se déplacer : clic molette ou Espace + glisser), gomme, remplir, pipette, symétrie gauche-droite dans l'œil, annuler (Ctrl+Z), changer une couleur la change partout, taille de la grille.

`public/yeux/dessin.js` (objet global `Dessin`) :
- un dessin = `{ taille, couleurs: { a: "#rrggbb", ... }, pieces: { dessous, oeil, iris, pupille, reflet, dessus }, droit? }` (`droit` : les mêmes pièces pour l'œil droit, tel qu'on le voit), chaque pièce = `taille` lignes de `taille` lettres, `.` = vide. `Dessin.lire` le vérifie.
- `Dessin.versTemplate(dessin, 'gauche' | 'droit')` en fait un template ordinaire (pour le droit, les pièces sont retournées, le moteur les remet à l'endroit) : un calque `pixels` par pièce non vide, **rognée à ce qui est dessiné** (sinon chaque pièce coûte toute la grille), avec les réglages « Le regard bouge de », « Mouvements en gros pixels », couleurs des paupières et du fond.
- `Dessin.Atelier(element, dessin, change, apercu)` : l'atelier ; `apercu(dessin, cote)` renvoie `{ M, fond, e }` pour le rendu sous la grille. L'atelier est réutilisable dans l'éditeur (il ajoute son propre CSS). Dans la page de test, chaque œil est rendu avec son propre modèle (`M`, `Md`).
- Dans « Mes yeux » de la page de test, des yeux dessinés gardent leur dessin : `{ tpl: "Dessiné", reglages, dessin }`.

**Changer la taille de la grille** : `Dessin.redimensionner` redessine chaque pièce. Pour agrandir, chaque couleur est interpolée entre les cases voisines et la plus forte gagne, ce qui arrondit les escaliers. Pour réduire, chaque case prend la couleur qui couvre le plus sa zone, et l'atelier prévient. Un dessin venu d'un template (ou l'exemple) garde sa `source` : `{ tpl, reglages, sig }`, où `sig` est l'empreinte des pièces à la conversion (`Dessin.marquer`, `Dessin.empreinte`). Si l'empreinte n'a pas changé (pas de retouche), changer de taille refait le template à la nouvelle taille, sans rien demander. Sinon l'atelier propose : refaire le template, net (retouches perdues), ou agrandir ou réduire le dessin (retouches gardées). La page donne `refaire(source, taille)` à l'atelier. Le réglage « Le regard bouge de » est en % de la grille, pour ne pas changer avec la taille.

**Résolution** : une case vaut 10 unités jusqu'à 48 cases, puis moins (`480 / taille`), pour que l'œil garde sa taille à l'écran. Un calque `pixels` est **lissé** comme les autres formes : chaque pixel d'écran prend la moyenne des cases qu'il couvre, pondérée par la surface (une seule case lue s'il tombe dedans). En 128 cases, un œil dessiné depuis Réaliste ressemble presque au template sur un œil de taille moyenne ; sur un très grand œil (Largeur au maximum), une case fait environ 1,6 pixel et il faut 256 cases. Sans ce lissage, ses bords étaient en escalier, plus que l'œil classique. Coût : un œil plein écran (mode Eyes) passe d'environ 60 à 85 ms par image dans Chrome sans écran. En 96 cases, un œil sur un visage a à peu près une case par pixel d'écran ; en mode Eyes (un œil plein écran), une case fait environ 2 pixels. Pendant un trait, l'atelier ne montre que les pièces (sans paupières ni découpe, sans refaire la liste des calques), le vrai rendu revient quand on lâche ; dans l'éditeur, le visage ne suit qu'au lâcher (un pas de crayon : 34 ms en 256 cases, 18 ms en 96) ; la page de test réutilise le modèle déjà calculé pour l'aperçu, et rafraîchit les écrans 5 fois par seconde pendant un trait.

## Pourquoi

L'œil actuel (`pxOeil` dans `moteur.js`) est un seul style codé en dur, proche de ce qui existe déjà en ligne. Pour le mode Eyes (`docs/mode-eyes.md`) et pour se démarquer, il faut que **tout** soit personnalisable.

Trois étages :

1. **Les calques** : un œil est une pile de formes animées. Le moteur n'est qu'un interpréteur, chaque style n'est que des données.
2. **Les templates** : un modèle avec des **paramètres** (couleurs, tailles, formes au choix, options). Toutes ses valeurs peuvent être des paramètres ou des expressions, avec des conditions (`afficher`) et des boucles (`repeter`). On règle un template avec des curseurs, sans toucher au JSON.
3. **Mes yeux** et **les liens** : des yeux réglés (template + réglages) s'enregistrent **à part du visage**, puis se relient à un visage. Le visage donne sa peau (`$peau`), sa bouche et la place de ses yeux.

Les humeurs restent les mêmes fiches (`Mokto.HUMEURS`, mêmes numéros), elles servent de variables qui font bouger les calques. Une IA peut écrire un template (bouton « Copier la consigne pour une IA »).

## Lancer

`cd public && python -m http.server 8799`, puis http://localhost:8799/proto-yeux/. La page n'est pas mise en ligne (`public/.assetsignore`), et `npm start` ne la sert pas non plus.

La page offre :
- **Mes yeux** : choisir des yeux enregistrés, ou partir d'un template ; enregistrer, copier, supprimer.
- **Réglages du template** : panneau construit automatiquement d'après les `params`, rangé par `groupe`. ↺ remet un réglage par défaut. « auto » signale une couleur calculée (par exemple d'après la peau). Boutons « Au hasard » et « Tout par défaut ».
- **Visage** : poser les yeux sur un visage de la galerie (`galerie/base.json`), avec sa peau et sa bouche ; régler la taille ; « Relier mes yeux à ce visage » (le visage les reprend quand on le choisit).
- Mode Visage (un écran) ou Eyes (deux écrans), humeurs officielles et Auto, regard qui suit la souris.
- **Avancé** : le JSON du template, modifiable en direct, avec les erreurs en clair.

Tout est gardé dans le `localStorage` du navigateur, clés `proto-yeux:*` : `etat`, `mes` (mes yeux), `liens` (nom du visage → id des yeux), `tpl:N` (template modifié).

## Fichiers

- `public/yeux/calques.js` : le moteur (objet global `Calques`).
  - `resoudre(template, reglages, peau)` : remplace paramètres et expressions, applique `afficher` et `repeter`. Renvoie `{ modele, params, valeurs }`.
  - `calculer(expression)` : le petit langage d'expressions, sans `eval`.
  - `preparer(modele)` vérifie un modèle et lève une erreur lisible en français.
  - `Ecran.dessiner(M, yeux, fond, etat, base)` dessine un écran 240 × 240. `base` = `{ px, masque }` pour dessiner sur un visage : ses pixels, et son calque `devant` qui passe devant les yeux.
  - `Anim` gère l'humeur, les transitions, les saccades du regard et les clignements.
- `public/yeux/modeles.js` :
  - `MODELES`, les 41 templates, chacun avec son `genre` (le classement de « Tous les yeux »). Humeurs : Étourdi, Amoureux, Émerveillé, K.O., En larmes, Furieux, Rieur, Fatigué, Riche, Endormi, Hypnotisé, Sceptique, Complice, Émotif (sa pupille change avec l'humeur, par des `liens` sur `opacite`). Les autres : Réaliste, Manga, Robot, Mécanique, Viseur, Pixel, Chat, Dragon, Grenouille, Hibou, Insecte, Galaxie, Lanterne, Bouton, Cartoon, Kawaii, Lunettes, Panda, Caméléon, Araignée, Radar, Caméra, Fantôme, Pirate, Planète, Brasier, Arcade. Pirate et Complice ne font pas pareil à gauche et à droite, par des `liens` sur `cote`. Un œil droit est retourné : une lettre doit y être dessinée à l'envers (le `$` de Riche). `npm run verifier` contrôle que chacun tient sur la carte ;
  - `CONSIGNE`, le texte pour une IA, qui sert aussi de **description complète du format**. Garder ce fichier et la consigne d'accord.
- `public/yeux/dessin.js` : les yeux dessinés au crayon (voir plus haut).
- `public/yeux/pont.js` : le branchement sur `moteur.js` et l'éditeur (voir plus haut).
- `public/proto-yeux/index.html` : la page de test. Elle charge `../moteur.js` pour les humeurs et pour dessiner la peau et la bouche des visages (`Mokto.Acteur`, avec `yeux: []`).

## Le format en bref

Détail complet : `CONSIGNE` dans `modeles.js`.

**Template**
- `params` : `[{ id, nom, groupe, type, defaut, ... }]`, types `nombre` (`min`, `max`, `pas`), `couleur`, `choix` (`options`), `oui`. `peau` et `i` sont réservés.
- Une valeur, n'importe où : fixe, `"$param"`, ou `"= expression"`.
  - Opérateurs : `+ - * / ( ) == != < > <= >= && || ! ? :`, textes entre `'...'`.
  - Fonctions : `min`, `max`, `abs`, `round`, `sqrt`, `cos` et `sin` (en degrés), `borne`, `clair(c, t)`, `sombre(c, t)`, `melange(a, b, t)`.
  - `$peau` : peau du visage relié, sinon le `fond` du template.
  - Un `defaut` peut être une expression : il suit alors les autres réglages et la peau, tant qu'on ne le touche pas.
- Dans une liste : `"afficher": expr` garde l'élément seulement si c'est vrai ; `{ "repeter": n, "comme": "i", "faire": {...} }` le copie avec `$i` = 0, 1, 2…

**Modèle** (ce qui reste une fois le template résolu)
- **Repère d'un œil** : en unités, centre (0, 0), x positif vers le nez, y vers le bas. L'œil droit est le miroir du gauche.
- **Placement** :
  - `visage` : `ecart` et `y` en pixels, `taille` en pixels par unité (sans visage relié) ;
  - `eyes` : `taille`, l'œil est centré sur l'écran ;
  - sur un visage : centre = l'œil du visage, échelle = taille de l'œil du visage ÷ `boite` (la plus petite des deux, la forme garde sa proportion). Dans la page de test, fois le curseur « Taille des yeux ».
  - Pas de paramètre « taille » dans un template : la taille vient du visage. Pour la forme, un paramètre « proportion » (hauteur ÷ largeur).
- **`boite`** : zone des paupières, en unités. `suit` la fait bouger avec le regard (utile pour le robot).
- **`paupieres`** : couleur, ou `null` pour simplement couper ; `bord` ; un gain pour chaque humeur (`haut`, `bas`, `incl`, jusqu'à 5) ; `courbe` ; `max` (en dessous de 1, une fente reste visible) ; `pas` (paupières en gros pixels).
- **`clin`** : `paupiere` ou `ecrase` (style robot).
- **Calques** (16 au maximum, après `afficher` et `repeter`) :
  - formes : `rond`, `rect`, `anneau`, `etoile`, `poly`, `pixels` ;
  - aspect : `couleur`, `contour`, `degrade`, `halo`, `lueur`, `opacite`, `etirer: [sx, sy]` ;
  - mouvement : `suit` (déplacement avec le regard), `pas` (déplacement par sauts) ;
  - `dans` (ne dépasse pas d'un calque précédent), `paupiere: false` (pas coupé : sourcils, cils, décor), `miroir: false` (garde le sens de l'écran : reflets) ;
  - `liens` : `propriété += fois × (variable − autour)`.
    - Propriétés : `dx`, `dy`, `rotation`, `echelle`, `sx`, `sy`, `opacite`.
    - Variables : `haut`, `bas`, `incl`, `sourire`, `ouvert`, `large`, `pupille`, `oeil`, `gx`, `gy`, `clin`, `ferme`, `temps`, `onde`, `cote`.

Les humeurs sont ramenées entre 0 et 1, ou entre -1 et 1 (`Calques.norm`) : `haut/100`, `bas/100`, `incl/100`, `sourire/100`, `ouvert/200`, `large/100`, `pupille/100`, `oeil/100`.

## Comment le rendu marche

Le template est résolu **une fois**, quand un réglage change, pas à chaque image. Ensuite, pour chaque pixel de la zone de l'œil :
1. On calcule les paupières dans la boîte : bord haut `vh`, bord bas `vb`. Fermées, elles se rejoignent un peu sous le milieu.
2. On dessine chaque calque dont la boîte contient le pixel (les autres sont sautés), avec sa distance signée (SDF) et 1 px d'anticrénelage, qu'on multiplie par la couverture du calque `dans` et par l'ouverture des paupières.
3. Après le dernier calque coupé par les paupières, on peint la couleur des paupières et leur bord, seulement sur le **premier** calque coupé (le « blanc »).

Les calques qui suivent, avec `paupiere: false`, passent par-dessus. Sur un visage relié, les pixels de son calque `devant` ne sont pas touchés.

## Sur la carte

- Le site résout le template (ou le dessin) et envoie seulement le modèle, en binaire : `public/yeux/carte.js` (`coder`, `decoder`). Un bloc par œil, après le calque `devant` du visage ; deux yeux pareils partagent le même. Sa position est dans `Visage.calques[4]` (0 = œil classique). Le paquet reste en `MKT2` : une ancienne carte ignore ces octets.
- Le bloc commence par un numéro de version. Un format que la carte ne connaît pas : elle dessine l'œil classique. **Changer `YeuxC`, `CalqueC` ou `LienC` demande un nouveau numéro**, comme changer l'ordre de `Calques.VARS` ou `PROPS`.
- `moteur.h` : `calquesValides` vérifie les blocs au démarrage, `preparerCalques` fait les calculs d'une image, `ligneCalques` et `ligneCalque` dessinent une ligne, en entiers. Limites : 16 calques par œil, 256 arêtes de polygone par visage (`pont.js` envoie l'œil classique au-delà). 35 Ko de mémoire, pris au premier visage qui en a besoin.
- **Exception à la règle « au pixel près »** : `calques.js` calcule en virgule flottante, la carte en entiers. Comparés sur 400 images (tous les templates, réglages au hasard, dessins de 16 à 256 cases) : moins de 0,2 niveau sur 255 d'écart en moyenne, 31 au plus, sur quelques pixels de bord. Seules les paupières en gros pixels peuvent se décaler d'une colonne.
- La page de la carte reçoit `moteur.js`, `calques.js`, `carte.js` et `pont.js` (`outils/moteur-carte.mjs`) : une modification d'un de ces fichiers demande de recompiler.

Vitesse sur l'ESP32-C3 avec écran, humeur neutre, en images/s : EVE 27, Bender et Cyclope 25, Pixel 22, Grogu 18, Chat 14, Mécanique 13. Templates convertis en dessins : 16 à 23. Dessins très chargés : 12 en 32 cases, 8 en 256. À côté, l'œil classique fait 21 à 23 sur Cyclopin.

## Ce qui a été vérifié (21/12/2026, Chrome)

- Les 5 templates : par défaut, au hasard, tous les choix ; mes yeux enregistrés ; liés à plusieurs visages de la galerie ; le lien repris en revenant au visage ; mode Eyes ; une erreur d'expression bien signalée. Pas d'erreur dans la page.
- Vitesse, un œil plein écran (mode Eyes), Chrome sans écran : Robot 20 ms, Réaliste 30 ms (48 avec cils et pupille en croix), Pixel 45 ms, Mécanique 60 ms, Chat 130 ms. Le Chat est lent à cause de son amande, un polygone de 28 points calculé à chaque pixel.

## Limites connues du prototype

- Les templates sont dans `modeles.js` ; un template modifié dans le JSON reste dans le navigateur. Pas encore de templates partagés ou enregistrés à part.
- « Mes yeux » retrouvent leur template **par son nom** : renommer un template casse le lien.
- Pas de bouche en calques : sur un visage relié, la bouche est celle du visage.
- Les gros polygones (`poly`, `etoile` à beaucoup de branches) et les gros `halo` coûtent cher. Piste : une forme `amande` calculée directement.
- Les paupières n'ont qu'une forme (arc et inclinaison).
- Les cils ne suivent pas exactement la paupière : ils descendent et s'effacent quand elle se ferme.
- Pas encore d'édition des calques à la souris, sauf les yeux dessinés.

## Suite, dans l'ordre

1. **Jouer avec dans l'éditeur**, faire d'autres templates, éventuellement avec une IA, et noter ce qui manque. Idées : forme `amande`, paupière libre, calque « image » importée, `liens` avec une courbe, variables de template animées.
2. **Ranger les données** : un template a un id et une version ; « mes yeux » = id du template + réglages ; un visage peut référencer des yeux. Côté serveur : une table d'yeux et une de templates, comme les humeurs (officiels et customs).
3. Fait : le format pour la carte.
4. Fait : les calques dans `moteur.h`. Le mode Eyes, avec deux écrans, est écrit (`docs/mode-eyes.md`), sa vitesse reste à mesurer.
5. **Refaire l'œil actuel en template**, pour qu'il n'y ait plus qu'un seul moteur d'yeux. Tant que les deux existent, garder l'ancien.
6. **L'éditeur** : fait pour le style, les réglages, « Mes yeux » et le style « Dessiné ». Reste : une galerie d'yeux partagée.
7. **MCP ou outil IA** : `creer_template(json)`, qui renvoie une image PNG du rendu pour que l'IA corrige elle-même.

## Questions ouvertes

- Combien de calques le C3 tient-il sur deux écrans ? C'est ce qui fixera la limite (16 pour l'instant).
- Un visage partagé dans la galerie emporte-t-il ses yeux, ou seulement une référence vers des yeux publiés ?
- Quand un template change de version, les yeux qui l'utilisent suivent-ils, ou gardent-ils l'ancienne ?

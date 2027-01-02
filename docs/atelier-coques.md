# Atelier des coques : l'éditeur

**Première version programmée le 26 décembre 2026** : étapes 0 (sauf la mesure d'un vrai écran) à 5, et la copie en miroir pour deux écrans. Essayée dans Chrome avec Spore, un anneau de 300 mm et un fichier de 1,1 million de triangles. **Rien n'a encore été imprimé.**

Deuxième version le même jour : placement et taille automatiques, 11 formes de personnages (41 depuis la 0.10.0) (`personnages.js`), choix du matériel. Le montage automatique d'avant et Spore sont retirés.

Troisième version : plus de clips. L'écran entre par derrière dans une poche du devant, un bloc troué (`tenon`) s'emboîte derrière lui et dépasse de la coupe de 4,5 mm pour s'emboîter dans l'arrière : il tient l'écran et réunit les deux moitiés (jeu de 0,15 mm par côté, arêtes de 0,35 mm qui claquent dans des rainures). La coupe suit l'écran (`suit`) tant qu'on ne la déplace pas. L'ESP32 se loge juste derrière l'écran, au-dessus des fiches. Les personnages prennent la plus petite taille où tout rentre, plus un bord réglable (`marge`, 3 mm) ; avec une grande carte ils deviennent plus profonds (`k`) au lieu de grossir. Un STL ouvert reste plein : tunnels jusqu'à la coupe (`versCoupe`), avec une gaine de 1,8 mm partout où la matière manque. La carte se range derrière les écrans (`ranger`) avec un tunnel de 14,5 × 9,5 mm pour la fiche USB ; les fils passent dans une rainure ouverte sur la coupe. Un écran posé prend l'orientation moyenne de la surface (`sens`), ramenée à l'axe ou à celle de l'autre écran à moins de 30°. Les écrans montrent un visage ou des yeux (`majImages`) ; `oeilSeul` refait `F.vue` de la branche `deux-ecrans`, et l'utilise dès qu'elle est là. À vérifier à l'impression : la tenue et le jeu du bloc, la forme réelle du circuit (compté comme un rectangle).

Tailles relevées en ligne, à confirmer avec de vraies pièces : écran courant 38 × 45,5 mm (fiche d'un module à 7 broches), Waveshare 37,5 × 40,4, Waveshare tactile 38,5 × 39,9 (une autre page dit 37 × 39,15), Adafruit 36,2 × 42,4, C3 SuperMini 18 × 22,5, S3 Zero 18 × 23,5, XIAO 17,5 × 21, S3 DevKitC-1 28 × 70. Pas de source trouvée pour le DevKit 30 broches (28,5 × 51,5), l'épaisseur du verre et des circuits. Les C6 SuperMini changent trop d'un vendeur à l'autre (23 à 30 mm) : mesures à donner à la main.

**Kit d'essai** (`kit`, dans `editeur-calcul.js`) : calculé pour l'écran choisi, mesures personnalisées comprises. L'avant et l'arrière du logement, et trois blocs (jeu de 0,1, 0,15 et 0,22 mm par côté, marqués de 1 à 3 trous), à plat et sans support. Il remplace le cadre d'essai. Le bloc des coques s'imprime maintenant retourné, la barre contre le plateau.

**Position du rond** (`dessus`, facultatif) : du haut du circuit au haut du verre, pour les plaques où le rond n'est pas tout en haut. Sans elle, rien ne change pour les coques déjà enregistrées. L'écran carré à 8 broches a 36 × 44 mm d'après la fiche du vendeur ; ses 3 mm en haut sont estimés sur une photo, à confirmer.

**Cornes** (`clipser`, dans `editeur-calcul.js`) : le pied passe la paroi, un épaulement l'empêche de s'enfoncer, et une épingle plate (2 mm, deux branches à bec) le traverse à l'intérieur. Elle se glisse par la coupe, avant le bloc. Il faut une coque creuse, une seule coupe, et un pied qui arrive à l'intérieur (`pied`, dans `personnages.js`). Sinon, la corne se colle, comme celles de Tisonnin, posées sur la tête. Jamais imprimé.

**Garder et publier (0.10.0)** : une coque partie d'un personnage s'enregistre en recette (personnage, taille, matériel, objets posés, couleurs), 1 à 5 Ko, contrôlée par `serveur/coques.js`. Aucun fichier 3D n'est stocké : `?c=code` (publiée), `?m=id` (la mienne) ou `?p=Nom` rouvrent l'atelier et refont les pièces. Une coque faite depuis un STL déposé ne s'enregistre pas. La publication est fermée tant que `COQUES` vaut `"0"` dans `wrangler.jsonc` : la passer à `"1"` après une impression réussie. En local, `.dev.vars` l'ouvre.

Reste à faire : imprimer et corriger les cotes, un visage pour le chevalier (il emprunte celui de Ferraille), essayer sur un vrai téléphone, aller plus vite sur les gros fichiers (environ 9 s par million de triangles à l'ouverture).

La suite est l'étude de départ, gardée pour les raisons et les pièges.

## Étude

Étude du 26 décembre 2026. L'idée : déposer un STL, le voir, puis le modifier en direct. Poser un ou deux écrans et l'ESP32 où l'on veut, vider la pièce, la découper, percer les yeux, ajouter les clips.

**Avis : à faire, dans l'atelier actuel (`public/coques/`), à côté du mode automatique.** Les deux briques difficiles, le calcul 3D dans le navigateur et la réparation des fichiers, y sont déjà.

## Ce qui existe, ce qui manque

| Besoin | Aujourd'hui | À ajouter |
|---|---|---|
| Déposer un STL ou un OBJ, le voir, le réparer | Fait | |
| Placer l'écran | Curseurs, toujours face à l'avant, un seul écran | Le poser d'un clic sur la surface, le tourner, en mettre deux |
| Placer l'ESP32 | Toujours dans le bas du corps, 54 mm de large au moins | Un berceau séparé, à poser où l'on veut, avec sa sortie USB |
| Vider la pièce | Seulement la place des composants, le reste est plein | Une vraie coque, à l'épaisseur choisie |
| Découper | Une coupe horizontale au cou | Des plans libres, inclinés, avec leurs tétons |
| Enlever de la matière | Non | Cylindre, pavé, sphère à soustraire (ou à ajouter) |
| Clips et socle d'écran | Fait | Les faire suivre l'écran, même incliné |
| Annuler, enregistrer | Non | Oui |

## Le premier problème : on règle à l'aveugle

La vue 3D existe et marche (vérifié dans un navigateur, avec Spore), mais elle ne sert pas à travailler :

- **À l'arrivée, elle est vide** : un grand fond jaune, sans rien qui dise qu'une vue 3D se trouve là.
- **Pendant les réglages, on voit un bloc bleu**, la place des composants. L'écran et son visage sont cachés dedans, et l'ESP32 n'est pas montré.
- **On ne touche à rien dans la vue** : elle tourne, c'est tout. Tout passe par six curseurs, et la vue sort de l'écran quand on descend vers les derniers.
- **La vraie pièce n'apparaît qu'après « Creuser et découper »**, quand les réglages ont disparu.

L'éditeur visuel passe donc avant les nouvelles fonctions :

- Spore déjà affiché à l'arrivée, avec « Dépose ton STL ici » dans la vue ;
- la vue en grand, toujours visible, les réglages à côté ;
- le vrai visage animé sur l'écran, et l'ESP32, les fils et les clips dessinés comme de vrais objets ;
- on attrape l'écran ou la ligne de coupe et on les fait glisser, les curseurs servent à affiner ;
- la pièce percée se recalcule quand on relâche, sans bouton ;
- trois affichages : Fini, Transparent, En coupe (un plan qui tranche la vue) ; et « Ouvrir » pour écarter les pièces.

## Mesures

Sous Node, sur le PC de développement, avec le `manifold.wasm` du site. Un téléphone sera plus lent : à mesurer.

| Calcul | 47 000 triangles (Spore) | 237 000 (forme bosselée) | 539 000 (forme bosselée) |
|---|---|---|---|
| Un trou | 0,1 s | 0,3 s | 0,8 s |
| Une coupe inclinée | 0,13 s | 0,7 s | 1,5 s |

- **Vider** Spore : 0,6 s pour le vide, 0,3 s pour l'enlever de la forme. La matière passe de 459 à 98 cm³. Pour 2,4 mm demandés, l'épaisseur mesurée va de 1,9 à 2,9 mm (grille de 1 mm).
- **Montage libre complet** sur Spore (vidé, écran incliné de 8°, rails de l'ESP32, coupe en biais) : 1,9 s en tout. Le résultat est fermé, et chaque moitié est d'un seul tenant. L'essai n'avait ni sortie USB ni tétons.

Donc : pendant qu'on déplace un objet, on montre un fantôme transparent ; le vrai calcul se fait quand on relâche. Au-delà de 200 000 triangles environ, proposer d'alléger le modèle.

## Comment le construire

**Une liste d'opérations, jamais une pièce abîmée.** Le STL d'origine ne change pas. Chaque objet posé est une ligne : `{ type, position, rotation, reglages }`. Annuler, déplacer ou supprimer revient à recalculer depuis la liste. Un projet enregistré, c'est le STL et cette liste, gardés sur l'appareil (IndexedDB) ou dans un fichier.

**Chaque composant apporte trois volumes** : un renfort, une réserve et un support. L'ordre du calcul est fixe, celui des gestes ne compte pas :

1. la forme, moins le vide ;
2. plus les renforts, limités à la forme : ils relient le socle à la coque sans dépasser dehors ;
3. moins les réserves (place de l'écran, trou de l'œil, prise USB, trous libres) ;
4. plus les supports (socle à clips, rails) ;
5. puis les coupes, avec leurs tétons.

**Interface** : des outils (Écran, ESP32, Vider, Couper, Trou), la liste des objets, et les réglages de l'objet choisi. Un clic sur la surface pose l'objet dans le bon sens. Les flèches pour déplacer et tourner viennent de `TransformControls`, à prendre dans la même version de three.js que le site (r128). Au doigt, garder aussi des curseurs.

**Vider** : grille de distances à la surface, puis `levelSet`. Garder le vide en mémoire tant que la forme, sa taille et l'épaisseur ne changent pas.

## Les pièges

1. **Fuite de mémoire, déjà présente.** `travail.js` ne libère jamais les objets de Manifold : environ 9 Mo perdus par mouvement de curseur, de 125 Mo à 3,7 Go après 400. La limite de WebAssembly est de 4 Go. Mesuré sous Node, pas dans un navigateur. Avec `.delete()`, 300 trous d'essai restent sous 30 Mo. **À corriger avant tout le reste.**
2. **L'écran doit pouvoir entrer.** Une coque vidée avec un trou de 32 mm ne laisse pas passer un circuit de 38,5 mm. Il faut une coupe ou une trappe derrière chaque écran : l'atelier doit le vérifier et proposer la trappe.
3. **Deux écrans prennent de la place.** Avec le socle actuel, il faut 48,2 mm entre leurs centres, donc une tête d'environ 100 mm de large et 16 mm entre les deux images. Des clips en haut et en bas permettraient de les rapprocher, vers 40 mm : autre socle à dessiner.
4. **Les cotes de l'écran sont des estimations.** Le mode libre ne corrige pas un socle faux. Imprimer la jauge et les clips, et mesurer, avant l'étape 2.
5. **Une coque fine se coupe mal.** Les tétons de 4 mm ne tiennent pas dans 2,4 mm : ajouter un manchon, comme au cou aujourd'hui.
6. **Ce ne sera pas Blender.** Pas de sculpture ni de déformation : poser, percer, vider, couper.

## Étapes

0. **Préparer** : corriger la mémoire ; mesurer un vrai écran, avant l'étape 2.
1. **Voir et attraper** : l'éditeur visuel décrit plus haut, avec les fonctions d'aujourd'hui, posé sur la liste d'opérations, avec annuler.
2. **Poser et percer** : écran posé d'un clic et incliné, trous libres.
3. **Vider** : épaisseur réglable, renforts, vérification que l'écran peut entrer.
4. **ESP32 libre** : berceau séparé, sortie USB, place des fils Dupont.
5. **Découper** : plans inclinés, tétons, trappe arrière.
6. **Deux yeux** : le deuxième écran en miroir, puis le socle serré. À relier à `docs/mode-eyes.md`.
7. **Confort** : projets enregistrés, téléphone, allègement des gros modèles.

L'étape 1 peut être publiée seule : elle garde le montage automatique, qui se monte déjà. Les étapes 2 à 5 sont à publier ensemble : avant la 5, on ne peut pas toujours monter ce qu'on a dessiné. Le mode automatique reste le choix par défaut pour qui veut aller vite.

## À décider

- Le mode automatique doit-il devenir un point de départ qu'on retouche ensuite ? Conseillé : oui, il remplirait la même liste d'opérations.
- Peut-on publier sa coque dans la galerie ? Décidé : oui, en recette seulement, jamais un fichier déposé (stockage, droits).

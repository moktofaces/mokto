# Coques

- `mokto-clip.scad` : le support d'écran à clips, à ajouter dans n'importe quelle forme 3D. Il contient les mesures de l'écran. Pièces : `socle` à fusionner, `reserve` à soustraire, `clips` à imprimer à plat, de préférence en PETG.
- `mokto-monstre.scad` : la première coque. Elle utilise `mokto-clip.scad`, les deux fichiers doivent rester dans le même dossier.

La SuperMini se monte avec ses picots soudés et des fils Dupont : elle se glisse Dupont vers le haut, composants vers le bas. Les rails la tiennent par dessous, par les côtés et par une languette au milieu de l'avant, sans toucher aux connecteurs. Derrière l'écran, il reste au moins 21 mm pour son Dupont et le pli des fils.

Les mesures sont des estimations tant qu'elles n'ont pas été vérifiées sur un vrai écran. Imprimer d'abord la pièce `jauge` et les `clips`.

## Figurine en deux parties

`mokto-figurine.scad` transforme une forme **pleine** en figurine creuse : tête avant, tête arrière, corps, fond et deux clips.

1. Mettre le STL dans ce dossier et écrire son nom dans `fichier`.
2. Afficher la pièce `controle` et régler `hauteur`, `tourne` et `decale` : le rouge doit rester caché dans la forme.
3. Exporter `tete_avant`, `tete_arriere`, `corps`, `fond` et `clips`.

Sans fichier, il construit l'exemple : Spore, le champignon. Tailles minimales : tête de 62 x 64 mm et 45 mm de profondeur, corps de 60 mm de diamètre sur 30 mm de haut.

## Le chapeau de sorcier

`mokto-chapeau.mjs` calcule un vieux chapeau de sorcier original et écrit ses STL dans `chapeau/` : `node coques/mokto-chapeau.mjs`, ou une seule version avec `visage` ou `yeux`. **Jamais imprimé pour l'instant.**

| Version | Écrans | Bouche | Taille | Pièces |
|---|---|---|---|---|
| `visage` | 1 | dans l'écran | 168 x 161 x 216 mm | corps, couvercle, fond, 1 planche de clips |
| `yeux` | 2, à 54 mm l'un de l'autre | sculptée | 200 x 165 x 216 mm | corps, couvercle gauche, couvercle droit, fond, 2 planches de clips |

- `chapeau-visage-plein.stl` et `chapeau-yeux-plein.stl` sont les formes pleines, à modifier dans un logiciel 3D. L'atelier du site ne place qu'un écran.
- Le corps s'imprime debout, bord sur le plateau. Mettre des supports dans les logements d'écran, ouverts à l'arrière : leur plafond est plat.
- L'écran entre par l'arrière, la SuperMini par dessous. La prise USB passe sous le pli à l'arrière du bord.
- Avec deux écrans branchés sur les mêmes broches, le firmware actuel affiche la même image sur les deux. Un œil différent par écran demande le mode Eyes, pas encore programmé (`docs/mode-eyes.md`).

# Coques

- `mokto-clip.scad` : le support d'écran à clips, à ajouter dans n'importe quelle forme 3D. Il contient les mesures de l'écran. Pièces : `socle` à fusionner, `reserve` à soustraire, `clips` à imprimer à plat, de préférence en PETG.
- `mokto-monstre.scad` : la première coque. Elle utilise `mokto-clip.scad`, les deux fichiers doivent rester dans le même dossier.
- [`boite-dev/`](boite-dev/) : une boîte pour deux écrans, la carte et les fils, prête à imprimer. Source : `boite-dev.scad`.

La SuperMini se monte avec ses picots soudés et des fils Dupont : elle se glisse Dupont vers le haut, composants vers le bas. Les rails la tiennent par dessous, par les côtés et par une languette au milieu de l'avant, sans toucher aux connecteurs. Derrière l'écran, il reste au moins 21 mm pour son Dupont et le pli des fils.

Les mesures sont des estimations tant qu'elles n'ont pas été vérifiées sur un vrai écran. Imprimer d'abord la pièce `jauge` et les `clips`.

## Figurine en deux parties

`mokto-figurine.scad` transforme une forme **pleine** en figurine creuse : tête avant, tête arrière, corps, fond et deux clips.

1. Mettre le STL dans ce dossier et écrire son nom dans `fichier`.
2. Afficher la pièce `controle` et régler `hauteur`, `tourne` et `decale` : le rouge doit rester caché dans la forme.
3. Exporter `tete_avant`, `tete_arriere`, `corps`, `fond` et `clips`.

Sans fichier, il construit l'exemple : Spore, le champignon. Tailles minimales : tête de 62 x 64 mm et 45 mm de profondeur, corps de 60 mm de diamètre sur 30 mm de haut.

# Le kit de marque

`npm run marque` refait tout dans `outils/marque/travail/` : les logos pour fond clair et fond sombre (SVG, PDF, EPS, PNG), les douze pictos, douze personnages détourés, les habillages des réseaux, l'infographie et la charte en PDF. Le site doit tourner à côté (`npm start`), et il faut Playwright et `pdftops` (poppler), comme pour [les vidéos](../video/LISEZMOI.md).

- `faire.cjs` : tout le kit, et les pages de la charte. La page « En vrai » reprend les affiches de `npm run video -- affiches`, à lancer avant.
- `pictos.cjs` : les pictos, sur une grille de 16 sur 16.
- `lettres.cjs` : les lettres du logo en contours pleins, refaites par `lettres.py`.

Le nom et le logo Mokto ne sont couverts par aucune licence libre.

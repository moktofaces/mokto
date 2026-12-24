# MoktoFaces

Le moteur de visages de Mokto, en un seul fichier C++ sans dépendance. Il calcule les couleurs, tu choisis l'écran.

1. Dessine un visage dans l'éditeur Mokto, puis « Copier pour Arduino ».
2. Colle le résultat dans `visage.h`, à côté de ton sketch.
3. À chaque image : `animer(millis())`, `preparer(v)`, puis `ligne(v, y, x0, x1, tampon)` pour chaque ligne.

`examples/Simple` l'affiche sur un GC9A01 avec LovyanGFX.

| Membre | Rôle |
|---|---|
| `humeur` | `NEUTRE`, `CONTENT`, `FACHE`, `SURPRIS`, `DODO`, ou la position dans tes propres fiches (`fiches` et `nbFiches`) |
| `animer(ms)` | fait avancer clignement, regard et transitions |
| `preparer(v)` | prépare une image |
| `ligne(v, y, x0, x1, s)` | écrit les pixels d'une ligne, en 0xRRGGBB |
| `X0 Y0 X1 Y1` | zone qui bouge, pour ne redessiner que ça |

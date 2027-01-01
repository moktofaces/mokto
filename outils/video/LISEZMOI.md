# Les vidéos et les affiches

Tout est calculé image par image, avec les vraies pièces de l'atelier 3D et le vrai site. Rien n'est filmé à la main.

```
npm start                      # dans une fenêtre
npm run video -- verticale     # 39 s, pour Reels, TikTok et Shorts
npm run video -- paysage       # 1 min 57, le tuto pour YouTube et Facebook
npm run video -- affiches      # les six images
npm run video -- turbo         # 16 s, coupes sèches au rythme, électro ; en vertical et en paysage
npm run video -- douce         # 29 s, lente, lo-fi ; en vertical et en paysage
npm run video -- tuto-yeux     # 1 min 44, le tuto des yeux : deux écrans et la coque Mokto Yeux, en paysage
npm run video -- yeux          # 26 s, rien que les yeux, et la coque à deux écrans ; en vertical et en paysage
npm run video -- arcade        # 25 s, comme un jeu vidéo, chiptune ; en vertical et en paysage
```

Compte quelques minutes par vidéo. Le résultat arrive dans `outils/video/travail/`, qui n'est pas gardé dans git.

Il faut en plus : Playwright et son Chromium (`npm i -g playwright`, puis `npx playwright install chromium`), ffmpeg, et Python 3 avec `numpy` et `pillow`.

| Pour changer | Fichier |
|---|---|
| Le film vertical | `scenes.js`, et `creer.js` pour le dessin et le choix des yeux |
| Le montage et le branchement du tuto | `paysage.js` |
| Les manipulations filmées sur le site, et leurs légendes | `ecran.cjs` |
| Le tuto des yeux : les scènes, les prises d'écran `regard` et `duo` | `paysage-yeux.js`, `ecran.cjs` |
| Les yeux en grand, et leur film | `yeux.js`, `musiques.py` |
| Les versions turbo, douce et arcade | `versions.js`, et `musiques.py` pour leurs musiques |
| Les affiches | `affiches.js` |
| La musique et les bruitages | `musique.py`, `musique-paysage.py` |

Si une durée change dans une scène, change-la aussi dans `verticale.cjs` ou `paysage.cjs` (`D`), `monter.py` et la musique. Si l'atelier 3D change, efface `travail/geo/` pour reprendre ses pièces.

- **Jamais de personnage connu** (Pikachu, Wall-E…) : `ecran.cjs` les retire de la galerie filmée.
- La police pixel se lit mal sur « 5 » (on lit « S ») : les tensions et les numéros sont en DM Sans.
- Les coques sont des rendus 3D : à dire dans la légende tant qu'aucune n'est imprimée.
- Les personnages et les coques qu'on y voit gardent leur licence, [CC BY-NC-SA 4.0](../../LICENSE-CREATIONS.txt).

## La bande-son

`python3 bande-son.py theme|sans-voix|court|boucle|jingle fichier.wav` (Python et NumPy). Tout est calculé, aucun son enregistré. La boucle se répète sans raccord.

Le jingle sur le logo, à la fin d'une vidéo : `python3 signer.py video.mp4 jingle.wav sortie.mp4 debut [dossier d'images]`. Début, en secondes : turbo 13.5, arcade 22.55, yeux 23.98, verticale 35.75, tutos 3,65 s avant la fin. Les courtes sont prolongées d'environ une seconde : `node versions.cjs film yeux vertical 26.5-27.6`, puis le dossier d'images.

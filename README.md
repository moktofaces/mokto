<img src="public/icone-192.png" width="96" alt="">

# Mokto (bêta)

Des petits personnages imprimés en 3D, avec un visage animé sur écran rond GC9A01 et ESP32.
On choisit un personnage, on imprime sa coque, on flashe depuis le navigateur.

| Dossier | Contenu |
|---|---|
| `public/` | Le site : galerie, éditeur, flash USB. Sans compilation, installable, utilisable hors ligne |
| `public/coques/` | L'atelier 3D : la coque de chaque personnage, ou un STL à soi. L'écran et l'ESP32 y sont placés tout seuls, à la taille du matériel choisi, puis on ajuste à la main et on télécharge les pièces |
| `moteur/` | **MoktoFaces**, le moteur de visages en bibliothèque Arduino, réutilisable seul |
| `sources-firmware/` | Le firmware Mokto (Arduino, bibliothèque LovyanGFX) |
| `coques/` | Les coques à imprimer, en OpenSCAD, et une [boîte de dev](coques/boite-dev/) pour deux écrans |
| `outils/visages.js` | Redessine les personnages de départ : `node outils/visages.js` |
| `docs/recette-ia.md` | Le guide à donner à une IA (ChatGPT, Claude, Gemini…) pour qu'elle crée un visage. Écrit par `npm run ia`, à relancer quand la recette ou les modèles d'yeux changent |
| `serveur/` | Comptes, votes, modération et liens de partage (Cloudflare Workers et base D1) |

## Cartes

| Carte | SCL | SDA | DC | CS | RST | BL |
|---|---|---|---|---|---|---|
| ESP32-C3 SuperMini | 4 | 6 | 3 | 7 | 10 | 3V3 |
| ESP32-S3 SuperMini ou DevKit | 12 | 11 | 9 | 10 | 8 | 3V3 |
| ESP32-C6 SuperMini | 6 | 7 | 2 | 3 | 1 | 3V3 |
| ESP32 DevKit classique | 18 | 23 | 2 | 5 | 4 | 3V3 |
| Waveshare ESP32-S3-LCD-1.28 | intégré | | | | | |
| Waveshare ESP32-S3-Touch-LCD-1.28 | intégré | | | | | |
| ESP32-2424S012 | intégré | | | | | |

Une carte peut aussi piloter deux écrans, un œil sur chacun : branchement et réglage dans `docs/mode-eyes.md` (pas encore essayé sur le matériel).

Projet en bêta : seul l'ESP32-C3 SuperMini a été essayé avec un écran GC9A01 (21 à 69 images par seconde selon le visage). Pour les autres cartes, le firmware compile mais reste à valider. Les cotes des coques aussi.

## Essayer sur son ordinateur

Il faut Node.js 22 ou plus récent, et Chrome ou Edge.

    npm install
    npm start

Ouvre http://localhost:8787. Le code de connexion s'affiche à l'écran, aucun e-mail n'est envoyé.
Pour voir la modération, connecte-toi avec admin@mokto.test. Pour essayer le rôle de modérateur, connecte-toi une fois avec une autre adresse, puis nomme-la depuis la page Compte de l'administrateur.

## Mettre en ligne

Sur Cloudflare, avec les comptes :

1. `npx wrangler login`, puis `npx wrangler d1 create mokto --jurisdiction eu` (données gardées dans l'Union européenne)
2. Dans `wrangler.jsonc`, mets l'identifiant de ta base, ton domaine et `EXPEDITEUR`
3. `npm run base`
4. Crée une clé sur resend.com, valide ton domaine, puis `npx wrangler secret put RESEND_KEY`. Même commande pour `ADMIN`, l'e-mail du compte administrateur
5. `npm run publier`

Ensuite, une version se publie toute seule : mets le numéro dans `VERSION` et `package.json`, complète `CHANGELOG.md`, lance `npm run firmware -- tout` puis `npm run verifier`, et pose l'étiquette `vX.Y.Z` sur `main`. GitHub contrôle, met à jour les tables et publie (`.github/workflows/publier.yml`). Il lui faut deux secrets : `CLOUDFLARE_API_TOKEN` et `CLOUDFLARE_ACCOUNT_ID`.

## Compiler le firmware

    npm run firmware            pour le C3 SuperMini
    npm run firmware -- tout    pour les quatre puces, avant de publier

La première fois, les outils s'installent dans le dossier `.mokto` de ton compte : environ 1,7 Go à télécharger et 7 Go sur le disque. L'IDE Arduino n'est pas touché. Pour les mettre ailleurs, définis la variable `MOKTO_OUTILS`.

## Piloter un Mokto

Chaque carte a son nom, choisi au flash (« salon » donne `mokto-salon`) ou tiré de sa puce (`mokto-a3f2`). Il s'affiche au démarrage.
La page de chaque Mokto liste les autres du même réseau.

    http://mokto-salon.local/set?v=2     visage numéro 2 (le premier est 0)
    http://mokto-salon.local/set?h=content   humeur, par son nom, son numéro ou son code ; auto pour qu'elle change seule
    http://mokto-salon.local/set?h=k7x2p9&sinon=content   humeur de secours si la carte ne connaît pas le code
    http://mokto-salon.local/set?r=1     tourne l'image, en quarts de tour (0 à 3)
    http://mokto-salon.local/etat        état en JSON, avec la vitesse (ips = images par seconde, demarrages = nombre d'allumages, memoireReglages = 0 si tout va bien)
    http://mokto-salon.local/voisins   les autres Mokto du réseau
    http://mokto-salon.local/set?nom=bureau   changer de nom, la carte redémarre

Le format des humeurs est décrit dans `docs/humeurs.md`.

## Licences

- **Le code** (site, serveur, firmware, moteur, outils) : [AGPL-3.0](LICENSE). Tu peux l'utiliser, le modifier et même vendre ce que tu en fais, à condition de publier tes modifications sous la même licence, y compris si tu en fais un site.
- **Les créations** (`coques/`, `public/coques/stl/`, et les 10 personnages originaux : Mokto, Boulon, Potiron, Cyclopin, Moustique, Flocon, Bandelette, Rocaille, Papi Noël et Ferraille) : [CC BY-NC-SA 4.0](LICENSE-CREATIONS.txt). Tu peux les imprimer, les partager et les modifier en citant Mokto, mais pas les vendre. Cette partie n'est donc pas « open source » au sens strict.
- **Les personnages connus** de la galerie (Pikachu, Spider-Man, etc.) sont des hommages de fans, non officiels et sans lien avec les ayants droit. Leurs noms et leurs personnages appartiennent à leurs titulaires : aucune licence n'est donnée dessus. Un ayant droit peut demander un retrait en ouvrant un ticket.
- **Le nom et le logo Mokto** ne sont pas couverts par ces licences.

## Composants tiers

esptool-js (Apache 2.0), manifold-3d (Apache 2.0), three.js (MIT), LovyanGFX (FreeBSD), noyau arduino-esp32 (LGPL 2.1), polices Pixelify Sans et DM Sans (OFL).

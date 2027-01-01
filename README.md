<img src="public/icone-192.png" width="96" alt="">

# Mokto (bêta)

Des petits personnages imprimés en 3D, avec un visage animé sur écran rond GC9A01 et ESP32.
On choisit un personnage, on imprime sa coque, on flashe depuis le navigateur.

| Dossier | Contenu |
|---|---|
| `public/` | Le site : accueil, galerie (visages, yeux, humeurs), éditeur, envoi sur la carte. Sans compilation, installable, utilisable hors ligne |
| `docs/` | Les docs ci-dessous |
| `public/coques/` | L'atelier 3D : la coque de chaque personnage, ou un STL à soi. L'écran et l'ESP32 y sont placés tout seuls, à la taille du matériel choisi, puis on ajuste à la main et on télécharge les pièces |
| `public/lecteur/` | Le lecteur : un visage qui bouge avec le son, à intégrer dans une page, une appli ou un assistant |
| `moteur/` | **MoktoFaces**, le moteur de visages en bibliothèque Arduino, réutilisable seul |
| `sources-firmware/` | Le firmware Mokto (Arduino, bibliothèque LovyanGFX) |
| `coques/` | Les coques à imprimer, en OpenSCAD, et une [boîte de dev](coques/boite-dev/) pour deux écrans |
| `outils/visages.js` | Redessine les personnages de départ : `node outils/visages.js` |
| `outils/pages.mjs`, `outils/textes.mjs` | Les pages publiques pour les moteurs de recherche et les IA, et leurs textes. Un nouveau personnage ou modèle d'yeux y prend une description |
| `public/langues/` | Les traductions. Le français est la source, dans le code. Pour ajouter une langue : copie `en.js`, traduis, puis ajoute-la dans `public/langue.js`, `public/sw.js` et l'e-mail de `serveur/index.js` ; `npm run verifier` dit ce qui cloche |
| `outils/video/` | De quoi refaire les vidéos et les affiches : [mode d'emploi](outils/video/LISEZMOI.md) |
| `outils/marque/` | De quoi refaire le logo, les pictos et la charte graphique : [mode d'emploi](outils/marque/LISEZMOI.md) |
| `serveur/` | Comptes, votes, modération et liens de partage (Cloudflare Workers et base D1) |

## Docs

- Monter un Mokto pas à pas, le commander, le mettre à jour, dépanner : [le guide du site](https://moktofaces.com/#montage)
- [Commander un Mokto par le wifi](docs/acces.md) : autorisations, clé d'API, adresses, domotique
- [Parler à la carte par USB](docs/usb.md)
- [Deux écrans, un œil sur chacun](docs/mode-eyes.md)
- [Mettre un Mokto dans son assistant, son site ou son appli](docs/lecteur.md)
- [La galerie : statuts, votes, versions, remix, historique](docs/galerie.md)
- [Les badges et le profil](docs/badges.md)
- [Le défi du mois](docs/defi.md)
- [Les humeurs](docs/humeurs.md), [les yeux en calques](docs/yeux-calques.md), [l'atelier des coques](docs/atelier-coques.md)
- [Ce qui change à chaque version](CHANGELOG.md)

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

Une carte peut aussi piloter deux écrans, un œil sur chacun : branchement et réglage dans `docs/mode-eyes.md`. Essayé sur un ESP32-C3 SuperMini avec deux GC9A01.

Projet en bêta : seul l'ESP32-C3 SuperMini a été essayé, avec un ou deux écrans GC9A01. Avec deux écrans, 20 à 57 images par seconde selon le visage (mesures dans `docs/mode-eyes.md`). Pour les autres cartes, le firmware compile mais reste à valider. Les cotes des coques aussi. Nouveau dans la 0.8, et essayé sur le C3 SuperMini : la mise à jour par wifi, le code à six chiffres et le QR code d'« Ajouter un appareil ». La clé d'API reste à valider sur une carte.

## Essayer sur son ordinateur

Il faut Node.js 22 ou plus récent, et Chrome ou Edge.

    npm install
    npm start

Ouvre http://localhost:8787, avec cette adresse exacte : une carte refuse les envois par wifi venus de `127.0.0.1` ou de l'adresse IP de l'ordinateur. En local, « Réinstaller le programme » remplace « Mettre à jour » pour essayer la mise à jour par wifi sans nouvelle version. Le code de connexion s'affiche à l'écran, aucun e-mail n'est envoyé.
Pour voir la modération, connecte-toi avec admin@mokto.test. Pour essayer le rôle de modérateur, connecte-toi une fois avec une autre adresse, puis nomme-la depuis la page Compte de l'administrateur.

## Mettre en ligne

Sur Cloudflare, avec les comptes :

1. `npx wrangler login`, puis `npx wrangler d1 create mokto --jurisdiction eu` (données gardées dans l'Union européenne)
2. Dans `wrangler.jsonc`, mets l'identifiant de ta base, ton domaine, `EXPEDITEUR` et `SITE`
3. `npm run base`
4. Crée une clé sur resend.com, valide ton domaine, puis `npx wrangler secret put RESEND_KEY`. Même commande pour `ADMIN`, l'e-mail du compte administrateur
5. Dans `sources-firmware/mokto.ino`, ajoute l'adresse de ton site à `SITES`, puis `npm run firmware -- tout`. Sans ça, les cartes refusent ses envois par wifi
6. `npm run publier`

Ensuite, une version se publie toute seule : mets le numéro dans `VERSION`, `package.json` et `package-lock.json`, complète `CHANGELOG.md`, lance `npm run firmware -- tout` puis `npm run verifier`, et pose l'étiquette `vX.Y.Z` sur `main`. GitHub contrôle, met à jour les tables et publie (`.github/workflows/publier.yml`). Il lui faut deux secrets : `CLOUDFLARE_API_TOKEN` et `CLOUDFLARE_ACCOUNT_ID`.

## Compiler le firmware

    npm run firmware            pour le C3 SuperMini
    npm run firmware -- tout    pour les quatre puces, avant de publier

La première fois, les outils s'installent dans le dossier `.mokto` de ton compte : environ 1,7 Go à télécharger et 7 Go sur le disque. L'IDE Arduino n'est pas touché. Pour les mettre ailleurs, définis la variable `MOKTO_OUTILS`.

`npm run essais` essaie le serveur pour de vrai, sur une base jetable : votes, droits des modérateurs, versions, remix, badges, profils, défi. Une minute au plus, et rien à installer de plus.

`npm run verifier` contrôle les versions, le découpage de la mémoire et la taille des programmes. Avec un compilateur C++ (`g++` ou `clang++`), il essaie aussi les règles d'accès de la carte (`sources-firmware/controles.h`).

## Changer les visages

- **Par USB** : « Envoi rapide » change les visages et les humeurs, et garde tout le reste.
- **Par le wifi** : choisis un code wifi (onglet « Par le wifi ») avant un envoi complet par USB. Ensuite, ce code et l'adresse de la carte suffisent. Il n'a rien à voir avec le code à six chiffres montré par l'écran. Un envoi par wifi tient dans 480 Ko ; 24 visages de la galerie en prennent moins de 400.

## Mettre à jour sa carte

**La première fois, depuis une version d'avant la 0.8 : par câble USB.** La mémoire de la carte change d'organisation, et ça ne se fait jamais par le wifi.

1. Dans Ma sélection, « Les récupérer » relit les visages de la carte, son nom, le nom de son wifi, ses broches et ses réglages d'écran. Le mot de passe du wifi reste à retaper. Un cerclage ou une rotation choisis sur la page de la carte sont à refaire.
2. « Envoyer sur ma carte » fait l'envoi complet. Il efface les réglages gardés par la carte, et change le mot de passe du wifi qu'elle crée, sa clé d'API et ses appareils autorisés.

**Ensuite, par le wifi.** Dans Ma sélection, « Par le wifi », donne l'adresse de la carte puis « Vérifier ma carte ». « Mettre à jour » apparaît si une version plus récente existe. Une fenêtre s'ouvre sur la page du Mokto et demande une confirmation. Les visages, le nom, le wifi et les réglages sont gardés.

La carte ne télécharge rien elle-même : c'est le navigateur qui lui donne le programme, donc ça se fait aussi sur le wifi qu'elle crée. Avant de basculer, elle vérifie la taille, la somme SHA-256, la puce et la marque de Mokto. Si le nouveau programme ne démarre pas jusqu'au bout, elle remet l'ancien. Le programme n'est pas signé : la somme repère un fichier abîmé, pas un faux programme envoyé par un appareil autorisé.

### La mémoire, sur 4 Mo

| Partie | Début | Taille | Contenu |
|---|---|---|---|
| `nvs` | 0x9000 | 0x5000 | réglages, clé, jeton |
| `otadata` | 0xE000 | 0x2000 | quel programme démarre |
| `app0` | 0x10000 | 0x180000 | programme, écrit par l'USB ou le wifi |
| `app1` | 0x190000 | 0x180000 | programme, écrit par le wifi |
| `visages` | 0x310000 | 0xF0000 | visages et humeurs, en deux moitiés de 0x78000 pour l'envoi par wifi |

Ce découpage est dans `sources-firmware/partitions.csv` ; `npm run verifier` contrôle que le site et les programmes suivent. Le site lit la table de chaque carte avant d'écrire : les anciennes gardent leurs adresses jusqu'à l'envoi complet.

## Piloter un Mokto

Chaque carte a son nom, choisi au flash (« salon » donne `mokto-salon`) ou tiré de sa puce (`mokto-a3f2`). Il s'affiche au démarrage.
La page de chaque Mokto, `http://mokto-salon.local`, change le visage, l'humeur, le cerclage, le sens de l'image et le nom, et liste les autres du même réseau. Avec deux écrans, elle passe d'un œil par écran à un seul visage sans redémarrer.

### Qui a le droit

- **Sur le wifi de la maison** : la première fois, « Afficher le code » montre six chiffres sur l'écran du Mokto, valables 90 secondes et une seule fois. Après 5 erreurs, il faut attendre 5 minutes. L'appareil est ensuite autorisé pour un an. `mokto-salon.local` et l'adresse IP comptent pour deux adresses : chacune demande son code une fois.
- **Un appareil de plus** : sur la page d'un appareil déjà autorisé, « Ajouter un appareil » montre un QR code qui autorise l'autre, sans passer par l'écran du Mokto. Le bouton lève aussi l'attente de 5 minutes.
- **Sur le wifi créé par le Mokto** : le mot de passe de ce wifi suffit. « Ajouter un appareil » y montre le QR code du wifi.
- **Scripts et domotique** : une clé d'API par carte. Elle se lit seulement par le câble, avec la commande `cle` (`cle nouvelle` la change, voir `docs/usb.md`), et s'envoie dans l'en-tête `X-Mokto-Cle`, jamais dans l'adresse. Elle ne permet pas de changer le programme.
- Débrancher tout le monde : la commande USB `oublier`.

La carte ne répond qu'à `mokto-salon.local`, `mokto-salon` et son adresse IP, et refuse les appels venus d'un autre site. Tout passe en http : quelqu'un qui écoute le wifi de la maison peut voir la clé ou le jeton.

### Appels

Ce qui change quelque chose passe en POST. **Depuis la 0.8, `/set` en GET ne marche plus** : il répond 401 sans autorisation, 405 avec.

    CLE=la-cle-lue-par-usb
    curl -H "X-Mokto-Cle: $CLE" -d v=2 http://mokto-salon.local/set          visage numéro 2 (le premier est 0)
    curl -H "X-Mokto-Cle: $CLE" -d h=content http://mokto-salon.local/set    humeur, ou auto pour qu'elle change seule
    curl -H "X-Mokto-Cle: $CLE" -d nom=bureau http://mokto-salon.local/set   changer de nom, la carte redémarre
    curl -H "X-Mokto-Cle: $CLE" http://mokto-salon.local/etat                état en JSON

Tous les réglages, les adresses, les refus et un exemple pour Home Assistant : [docs/acces.md](docs/acces.md).

Le format des humeurs est décrit dans `docs/humeurs.md`.

## Licences

En bref : **imprime, offre, modifie, mais ne vends pas ce que tu n'as pas créé.**

| | Pour soi, en cadeau | Vendre |
|---|---|---|
| Ta création : ton visage, ta propre coque | oui | oui |
| Un personnage ou une coque de Mokto | oui, en citant Mokto | non |
| Ton remix d'un personnage original de Mokto, publié sur le site | oui, en citant Mokto | oui, si au moins 40 % du dessin a changé, sans la coque ni le nom |
| Ton remix du visage de quelqu'un d'autre | s'il autorise les remix, en le citant | s'il le permet, et si au moins 40 % du dessin a changé |
| La création de quelqu'un d'autre | oui, en citant son auteur | seulement avec son accord |
| Un personnage connu (Pikachu, Spider-Man, etc.) | aucune licence donnée | non |

Vendre, c'est aussi vendre un objet imprimé, un kit ou un fichier, ou s'en servir pour faire la promotion d'un commerce. Pour un usage commercial d'une création de Mokto, demande d'abord : contact@moktofaces.com.

- **Le code** (site, serveur, firmware, bibliothèque Arduino, outils) : [AGPL-3.0](LICENSE), sauf le lecteur et les créations ci-dessous. Tu peux l'utiliser, le modifier et même vendre ce que tu en fais, à condition de publier tes modifications sous la même licence, y compris si tu en fais un site.
- **Le lecteur et le moteur de dessin du site** (`public/lecteur/`, `public/moteur.js`, `public/yeux/` et le fichier `mokto-lecteur.js` qui en sort) : [MPL 2.0](LICENSE-LECTEUR.txt), sauf les dessins de coque ci-dessous. Tu peux les intégrer partout, même dans un produit fermé ou vendu. Si tu modifies ces fichiers et que tu les distribues, publie tes modifications de ces fichiers sous la même licence. Le reste de ton projet garde la tienne.
- **Les créations de Mokto** : [CC BY-NC-SA 4.0](LICENSE-CREATIONS.txt), ni l'AGPL ni la MPL. Tu peux les imprimer, les partager et les modifier en citant Mokto, mais pas les vendre. Cette partie n'est donc pas « open source » au sens strict. Ce sont :
  - les coques : `coques/`, `public/coques/stl/`, `public/coques/personnages.js`, les dessins de coque de `public/moteur.js` (`COQUES` et `coque()`), et toutes les pièces que l'atelier 3D en tire. Une exception : `mokto-lecteur.js` contient ces dessins, et peut être distribué entier dans un produit commercial tant qu'aucune coque de Mokto n'y est montrée ;
  - les 45 personnages originaux de `outils/visages.js` et `public/galerie/base.json` : Mokto, Boulon, Potiron, Cyclopin, Moustique, Flocon, Bandelette, Rocaille, Papi Noël, Ferraille, Bambou, Croquette, Coasse, Hulotte, Bigorneau, Drapinou, Vladou, Grumdur, Babou, Sonar, Fraisie, Braisou, Mygalette, Cosmo, Gontran, Grimaude, Tisonnin, Capucin, Filou, Gaspard, Igloo, Quenotte, Butine, Paillette, Raptou, Zibulon, Orbite, Girolle, Piko, Ananou, Majesté, Muffinet, Octave, Ampère et Pixou.
- **Les visages de la communauté** restent à leurs auteurs. Chacun choisit, à la publication : pas de remix, remix sans vente (CC BY-NC-SA 4.0), ou la même licence avec la vente permise pour un remix qui change au moins 40 % du dessin. Le détail : [docs/galerie.md](docs/galerie.md).
- **Les humeurs et les coques de la communauté** restent aussi à leurs auteurs. Mokto n'en donne aucun droit de vente.
- **Les personnages connus** de la galerie (Pikachu, Spider-Man, etc.) sont des hommages de fans, non officiels et sans lien avec les ayants droit. Leurs noms et leurs personnages appartiennent à leurs titulaires : aucune licence n'est donnée dessus. Un ayant droit peut demander un retrait en ouvrant un ticket.
- **Le nom et le logo Mokto** ne sont pas couverts par ces licences.

Un Mokto sur mesure pour ta marque, ou un personnage de Mokto dans ton produit ? Écris à contact@moktofaces.com.

## Composants tiers

esptool-js (Apache 2.0), manifold-3d (Apache 2.0), three.js (MIT), LovyanGFX (FreeBSD), noyau arduino-esp32 (LGPL 2.1), polices Pixelify Sans et DM Sans (OFL).

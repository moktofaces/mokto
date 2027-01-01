# Les badges et le profil

## Les badges

La liste, les textes et les dessins : `public/badges.js`. Quand on les gagne : `serveur/badges.js`.

| Badge | On le gagne quand |
|---|---|
| Premier souffle | un envoi sur la carte réussit |
| Il me regarde | on confirme que l'écran affiche le visage |
| Il a un corps | la modération accepte la photo de la coque montée |
| À ma façon | un premier remix est publié |
| Première esquisse | un premier visage est publié |
| Palette complète | un visage publié a d'autres yeux pour chaque humeur officielle, sauf « neutre » |
| Canonisé | une de ses humeurs devient officielle |
| Adopté | 10, 100 puis 1 000 comptes mettent **un même** visage sur leur carte |
| Pionnier | le compte est créé pendant la bêta |

- Le serveur attribue les badges, une seule fois chacun (table `badges`). Il les recalcule à chaque visite : ce qui a été publié avant compte aussi.
- Premier souffle et Il me regarde reposent sur ce que dit le navigateur : le serveur ne voit pas la carte.
- Un envoi compte une fois par compte et par visage (table `flashs`). Ceux de l'auteur et ceux faits sans compte ne comptent pas.
- Un badge ne se perd pas. L'administrateur peut en enlever un pour abus, dans la page Compte, et le rendre.
- La date de fin de la bêta se règle dans la page Compte. Sans date, la bêta continue. La changer n'enlève le badge à personne.

## Les confettis sur la carte

- Un badge gagné joue `fete` sur la carte ([usb.md](usb.md)) : tout de suite si elle est connectée par USB dans « En direct », sinon à la prochaine connexion. Une seule fois, même pour plusieurs badges. Le wifi ne les déclenche pas.
- Le site n'ouvre jamais la connexion pour ça, et un envoi passe avant.
- Ce qui reste à fêter : colonne `fete` de la table `badges`, ou `mokto.aFeter` dans le navigateur sans compte. Avec un vieux programme, la fête attend sa mise à jour.
- Le dessin est dans `sources-firmware/fete.h`, sans rien d'Arduino : `outils/essais.cpp` l'essaie sur un ordinateur. Seules les cases touchées par un confetti sont redessinées.

## Sans compte

Premier souffle et Il me regarde sont gardés dans le navigateur. À la connexion, la page Compte propose de les ajouter.

## La photo

Le navigateur la réduit et la redessine, ce qui retire le lieu et l'appareil. Le serveur refuse une photo qui contient encore ces informations. L'image est effacée dès la décision (table `photos`). Un modérateur ne juge pas la sienne.

## Le profil

- Adresse : `#profil/` suivi de 8 caractères au hasard, car deux comptes peuvent avoir le même pseudo.
- Il montre le pseudo, les badges, les visages publiés, combien sont validés, et combien de comptes les ont mis sur leur carte. Jamais l'adresse e-mail.
- Chaque compte, ancien ou nouveau, choisit à sa première visite. Sans réponse, le profil reste caché.
- Un profil caché répond comme un profil qui n'existe pas. Ses visages restent dans la galerie, avec son pseudo.

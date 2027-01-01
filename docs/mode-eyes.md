# Deux écrans, un œil sur chacun

Avec un écran, Mokto affiche un visage. Avec un deuxième écran sur la même carte, il affiche un œil par écran. Essayé sur un ESP32-C3 SuperMini avec deux GC9A01.

## Branchement

VCC, GND, SCL, SDA, DC, RST et BL sont partagés par les deux écrans : des fils Dupont doubles suffisent. **CS n'est pas partagé** : chaque écran a le sien. Si les deux CS sont reliés, les deux écrans montrent la même image.

| Carte | CS écran 1 (œil de gauche) | CS écran 2 (œil de droite) |
|---|---|---|
| ESP32-C3 SuperMini | 7 | 5 |
| ESP32-S3 | 10 | 13 |
| ESP32-C6 | 3 | 0 |
| ESP32 classique | 5 | 22 |

Gauche et droite sont vues de face, comme sur l'aperçu du site. Yeux inversés : échanger les deux fils CS.

La coque officielle à deux écrans est [Mokto Yeux](https://moktofaces.com/coques/?p=Mokto%20Yeux), dans l'atelier 3D : la forme du logo (`pixels` dans `public/coques/personnages.js`). Pas encore imprimée.

Pour tenir le tout pendant les essais : la [boîte de dev](../coques/boite-dev/).

## Réglage

- Site : Ma sélection, « Réglages de la carte », « Deux écrans, un œil sur chacun », puis un envoi complet. L'envoi rapide et la mise à jour par wifi gardent le réglage de la carte.
- Page du Mokto : le bouton « Un œil par écran » ou « Un seul visage » apparaît si le deuxième écran a été déclaré à l'envoi. Le changement est immédiat et gardé au redémarrage.
- USB : `ecrans 2` ou `ecrans 1`, sans envoi complet, avec la broche conseillée. Wifi : POST `/set` avec `e=2` et une autorisation ([acces.md](acces.md)).
- Avec « Un seul visage », les deux écrans montrent le même visage. Le code d'accès et la progression d'une mise à jour s'affichent toujours sur les deux.
- `/etat` donne `ecrans` (1 ou 2) et `cs2` (la broche, -1 si aucune n'est déclarée).
- Derrière les yeux : noir par défaut, une couleur, ou le personnage agrandi. Sur le site avec les réglages de la carte, sur la page du Mokto, ou `fond noir`, `fond perso`, `fond 1f3c8c` par USB. `/etat` donne `fondYeux` (vide : le personnage).

Le fond est à l'octet 188 de l'en-tête : 0 noir, une couleur + 0x1000000, 0x2000000 le personnage. Le numéro de broche plus un est à l'octet 111 de l'en-tête du paquet ; 0 : un seul écran.

## Rendu

- `F.vue(visage, cote, fond)` dans `moteur.js` et `faireVue` dans `moteur.h` agrandissent le visage autour de son œil et retirent la bouche. Les humeurs, le regard et les clignements restent ceux du visage, communs aux deux écrans.
- Un visage sans yeux (tout en pixel art, par exemple) s'affiche en entier sur les deux écrans.
- Le démarrage, le logo et les QR codes s'affichent sur les deux.

## Vitesse

Sur un C3, deux écrans, en images par seconde, avant et après la 0.7.0 : Mokto 10 et 47, Boulon 11 et 53, Spider-Man 19 et 57, EVE 8 et 20, Cyclope 21 après. La pire image (clignement, changement d'humeur) dure 40 à 60 ms.

- Presque tout le temps part dans le calcul des pixels ; l'envoi aux écrans n'en prend que 2 %. Monter le bus à 80 MHz ou mettre le code en mémoire vive (essayé, 25 Ko) n'apporte rien.
- `Moteur::changements` donne les zones à redessiner : l'iris quand le regard bouge, une bande quand une paupière bouge, rien sinon. Les coins cachés d'un écran rond ne sont pas dessinés.
- EVE et Cyclope restent les plus lents : leur halo bat sans arrêt, donc tout l'œil change à chaque image.
- Banc d'essai : compiler avec `#define BANC`, puis `banc` par USB. Chaque visage rejoue la même animation : temps par étape, empreinte des pixels (`crc`), et `faux`, le nombre de pixels qui diffèrent d'un dessin complet (doit être 0).

## Reste à faire

- Mesurer la mémoire libre avec deux écrans depuis la 0.8 (`memoireLibre` et `memoireMin`, commande `mesure`).
- « En direct », sur le site, ne montre encore qu'un visage.

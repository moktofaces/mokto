# Deux écrans, un œil sur chacun

Avec un écran, Mokto affiche un visage. Avec un deuxième écran sur la même carte, il affiche un œil par écran. Écrit, comparé entre le site et la carte par le calcul, **pas encore essayé avec deux vrais écrans**.

## Branchement

VCC, GND, SCL, SDA, DC, RST et BL sont partagés par les deux écrans : un simple dédoubleur suffit. **CS n'est pas partagé** : chaque écran a le sien. Si les deux CS sont reliés, les deux écrans montrent la même image.

| Carte | CS écran 1 (œil de gauche) | CS écran 2 (œil de droite) |
|---|---|---|
| ESP32-C3 SuperMini | 7 | 5 |
| ESP32-S3 | 10 | 13 |
| ESP32-C6 | 3 | 0 |
| ESP32 classique | 5 | 22 |

Gauche et droite sont vues de face, comme sur l'aperçu du site. Yeux inversés : échanger les deux fils CS.

## Réglage

- Site : Ma sélection, « Réglages de la carte », « Deux écrans, un œil sur chacun », puis un envoi complet. L'envoi rapide garde le réglage de la carte.
- Page du Mokto : le bouton « Un œil par écran » ou « Un seul visage » apparaît si le deuxième écran a été déclaré à l'envoi.
- USB : `ecrans 2` ou `ecrans 1`, sans envoi complet, avec la broche conseillée. Wifi : `/set?e=2`.
- Avec « Un seul visage », les deux écrans montrent le même visage.
- `/etat` donne `ecrans` (1 ou 2) et `cs2` (la broche, -1 si aucune n'est déclarée).

Le numéro de broche plus un est à l'octet 111 de l'en-tête du paquet ; 0 : un seul écran.

## Rendu

- `F.vue(visage, cote)` dans `moteur.js` et `faireVue` dans `moteur.h` agrandissent le visage autour de son œil et retirent la bouche. Les humeurs, le regard et les clignements restent ceux du visage, communs aux deux écrans.
- Un visage sans yeux (tout en pixel art, par exemple) s'affiche en entier sur les deux écrans.
- Le démarrage, le logo et les QR codes s'affichent sur les deux.

## Reste à faire

- Mesurer la vitesse avec deux écrans (`mesure 1000`, `docs/usb.md`) : chaque image est dessinée deux fois.
- Vérifier que l'image reste nette avec les deux écrans sur le même bus à 40 MHz.
- « En direct », sur le site, ne montre encore qu'un visage.

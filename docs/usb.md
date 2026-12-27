# Parler à la carte par USB

Une commande par ligne, une réponse JSON par ligne, à 115200 bauds. Le wifi n'est pas touché. Les lignes qui ne commencent pas par `{` sont des messages de démarrage : les ignorer.

| Commande | Effet |
|---|---|
| `etat` | la même chose que `/etat`, avec `"type":"etat"` |
| `wifi` | le wifi que la carte a créé : `cree`, `reseau`, `motDePasse`, `telephones` (nombre d'appareils connectés) et `ecran` (QR affiché : 1 wifi, 2 page, 0 aucun). Seulement par le câble, `/etat` ne donne jamais le mot de passe. `cree` vaut `false` si elle a rejoint un wifi |
| `rotation 1` | tourne l'image, en quarts de tour (0 à 3), gardé au redémarrage. Par le wifi : `/set?r=1` |
| `mesure 1000` | une mesure toutes les 1000 ms (200 à 60000) ; `mesure 0` arrête |
| `cercle auto` | anneau de couleur au bord de l'écran, pour le visage affiché : `auto` (couleur du personnage), une couleur `1f3c8c`, ou `0` pour le plein écran. Gardé au redémarrage. Par le wifi : `/set?c=auto` |
| `fond noir` | derrière un œil seul, avec deux écrans : `noir`, `perso` (le personnage) ou une couleur `1f3c8c`. Gardé au redémarrage. Par le wifi : `/set?f=noir` |
| `ecrans 2` | un œil par écran, ou `ecrans 1` pour un seul visage. La carte redémarre et garde ce choix. Par le wifi : `/set?e=2` (`docs/mode-eyes.md`) |
| `visage 2` | change de visage, gardé au redémarrage |
| `humeur content` | code ou numéro d'humeur, ou `auto`, gardé au redémarrage |

Réponses : `{"type":"ok","commande":"visage"}` ou `{"type":"erreur","commande":"visage","erreur":"visage inconnu"}`.

Une mesure : `ips` (images par seconde), `msImage` (temps moyen d'une image), `msMax` (la plus lente), `memoireLibre`, `memoireMin` (le plus bas depuis le démarrage), `visage`, `humeur`, `auto`, `t` (ms depuis le démarrage). Si personne ne lit, les mesures sont sautées et l'animation continue.

Depuis le PC : `outils/usb.ps1` (options en tête du fichier). Un seul programme à la fois peut ouvrir le port : fermer le direct avant de flasher. L'ouverture du port peut redémarrer la carte.

L'option de compilation `CDCOnBoot=cdc` (C3, S3, C6) envoie `Serial` sur le port USB de la puce. Sur l'ESP32 classique, il passe par la puce USB de la carte. Essayé seulement sur le C3.

## Vitesse mesurée

ESP32-C3 SuperMini avec écran, 24 décembre 2026, environ 11 s par visage, humeur automatique (les humeurs tirées diffèrent d'un visage à l'autre).

| Visage | Images/s | ms par image | La plus lente |
|---|---|---|---|
| Mokto | 30 | 35 | 61 |
| Boulon | 22 | 44 | 49 |
| Cyclopin | 21 | 45 | 51 |
| Rocaille | 34 | 28 | 36 |
| Iron Man (pixel art) | 69 | 13 | 15 |
| Spider-Man (pixel art) | 45 | 21 | 23 |
| Deadpool (pixel art) | 69 | 13 | 14 |

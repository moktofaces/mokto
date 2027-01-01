# Parler à la carte par USB

Une commande par ligne, une réponse JSON par ligne, à 115200 bauds. Le wifi n'est pas touché. Les lignes qui ne commencent pas par `{` sont des messages de démarrage : les ignorer.

| Commande | Effet |
|---|---|
| `etat` | la même chose que `/etat`, avec `"type":"etat"` |
| `wifi` | le wifi que la carte a créé : `cree`, `reseau`, `motDePasse`, `telephones` (nombre d'appareils connectés) et `ecran` (QR affiché : 1 wifi, 2 page, 0 aucun). `/etat` ne donne jamais le mot de passe ; par le wifi, seul « Ajouter un appareil » le montre, à un appareil déjà connecté à ce réseau. `cree` vaut `false` si elle a rejoint un wifi |
| `rotation 1` | tourne l'image, en quarts de tour (0 à 3), gardé au redémarrage. Par le wifi : POST `/set`, `r=1` |
| `fete` | des confettis par-dessus le visage pendant 2,6 secondes, qui continue de bouger dessous. Rien n'est gardé. Si un code occupe l'écran, ils attendent qu'il parte. Un programme d'avant répond « commande inconnue » |
| `mesure 1000` | une mesure toutes les 1000 ms (200 à 60000) ; `mesure 0` arrête |
| `cercle auto` | anneau de couleur au bord de l'écran, pour le visage affiché : `auto` (couleur du personnage), une couleur `1f3c8c`, ou `0` pour le plein écran. Gardé au redémarrage. Par le wifi : POST `/set`, `c=auto` |
| `fond noir` | derrière un œil seul, avec deux écrans : `noir`, `perso` (le personnage) ou une couleur `1f3c8c`. Gardé au redémarrage. Par le wifi : POST `/set`, `f=noir` |
| `ecrans 2` | un œil par écran, ou `ecrans 1` pour un seul visage. Gardé au redémarrage. La carte ne redémarre que si le deuxième écran n'a pas été déclaré à l'envoi. Par le wifi : POST `/set`, `e=2` (`docs/mode-eyes.md`) |
| `visage 2` | change de visage, gardé au redémarrage |
| `humeur content` | code ou numéro d'humeur, ou `auto`, gardé au redémarrage |
| `cle` | la clé d'API de la carte, pour les scripts et la domotique : `{"type":"cle","cle":"…"}`. Créée à la première demande ([acces.md](acces.md)). Seulement par le câble : ni la page, ni `/etat` ne la donnent |
| `cle nouvelle` | en tire une autre ; l'ancienne ne marche plus |
| `oublier` | oublie tous les appareils autorisés : chacun devra redemander un code, et le premier devra lire l'écran : sur le wifi de la maison, « Ajouter un appareil » demande un appareil déjà autorisé. La clé d'API ne change pas |

Réponses : `{"type":"ok","commande":"visage"}` ou `{"type":"erreur","commande":"visage","erreur":"visage inconnu"}`.

Une mesure : `ips` (images par seconde), `msImage` (temps moyen d'une image), `msMax` (la plus lente), `memoireLibre`, `memoireMin` (le plus bas depuis le démarrage), `visage`, `humeur`, `auto`, `t` (ms depuis le démarrage). Si personne ne lit, les mesures sont sautées et l'animation continue.

Depuis le PC : `outils/usb.ps1` (options en tête du fichier). Un seul programme à la fois peut ouvrir le port : fermer le direct avant de flasher. L'ouverture du port peut redémarrer la carte.

L'option de compilation `CDCOnBoot=cdc` (C3, S3, C6) envoie `Serial` sur le port USB de la puce. Sur l'ESP32 classique, il passe par la puce USB de la carte. Essayé seulement sur le C3.

Dans `etat` : `programme` (`app0` ou `app1`), `majWifi` (deux emplacements de programme), `essai` (`true` juste après une mise à jour par wifi, tant que le nouveau programme n'est pas validé) et `majRatee` (un programme a été annulé au démarrage).

## Mise à jour par wifi, côté carte

Essayée sur l'ESP32-C3 SuperMini. Le retour à l'ancien programme après un démarrage raté n'a pas été essayé sur une carte.

- `POST /firmware` reçoit le programme seul, ce qui commence à 0x10000 dans `public/firmware/*.bin`, jamais l'image complète. En-têtes : `X-Mokto-Taille` et `X-Mokto-Sha256`. Il faut un appareil autorisé ; la clé d'API ne suffit pas.
- La marque (`MOKTO-PROGRAMME`, puis la puce) est à l'octet 288 du programme. Elle est lue, avec le numéro de puce, avant d'effacer quoi que ce soit. La 0.7.1 et les versions d'avant n'en ont pas : on n'y revient que par USB.
- Le nouveau programme est validé 3 secondes après le démarrage du serveur web, une fois les visages lus et un visage dessiné. S'il plante avant, ou s'il n'y arrive pas en 60 secondes, la carte redémarre et le bootloader remet l'ancien. La carte ne peut pas savoir si l'écran montre vraiment l'image : elle n'a pas de fil pour le relire.
- Un envoi complet par USB remet `otadata` à neuf : la carte repart sur `app0`.

## Vitesse mesurée, avant la 0.7

ESP32-C3 SuperMini avec un écran, 24 décembre 2026, donc avant le rendu plus rapide de la 0.7.0 (mesures plus récentes, avec deux écrans : [mode-eyes.md](mode-eyes.md)). Conditions : environ 11 s par visage, humeur automatique (les humeurs tirées diffèrent d'un visage à l'autre).

| Visage | Images/s | ms par image | La plus lente |
|---|---|---|---|
| Mokto | 30 | 35 | 61 |
| Boulon | 22 | 44 | 49 |
| Cyclopin | 21 | 45 | 51 |
| Rocaille | 34 | 28 | 36 |
| Iron Man (pixel art) | 69 | 13 | 15 |
| Spider-Man (pixel art) | 45 | 21 | 23 |
| Deadpool (pixel art) | 69 | 13 | 14 |

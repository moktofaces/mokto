# Commander un Mokto par le wifi

Depuis la 0.8, la carte n'obéit qu'aux appareils et aux scripts autorisés. Ces règles sont essayées sur ordinateur (`npm run verifier`) ; sur une carte (ESP32-C3 SuperMini), seul le QR code d'« Ajouter un appareil » l'est pour l'instant. Le code à six chiffres et la clé d'API restent à valider.

## Les trois façons d'être autorisé

| Qui | Comment | Permet |
|---|---|---|
| Un téléphone ou un ordinateur, sur le wifi de la maison | le code à six chiffres montré par l'écran, ou le QR code d'un appareil déjà autorisé, puis un cookie gardé un an | tout, mise à jour comprise |
| N'importe quel appareil sur le wifi créé par le Mokto | le mot de passe de ce wifi | tout, mise à jour comprise |
| Un script ou la domotique | la clé d'API de la carte, dans l'en-tête `X-Mokto-Cle` | tout, sauf changer le programme |

- **Le code** est valable 90 secondes et une seule fois. Après 5 erreurs, même réparties sur plusieurs codes, il faut attendre 5 minutes.
- `mokto-salon.local` et l'adresse IP ont des cookies séparés : chacun demande son code une fois.
- Tous les appareils partagent le même jeton. `oublier`, par USB, les déconnecte tous, jamais un seul.
- Un envoi complet par USB efface le jeton et la clé.

## Ajouter un appareil

Le bouton est en bas de la page du Mokto, sur un appareil déjà autorisé. L'écran du Mokto garde son visage.

- **Sur le wifi de la maison** : la page montre un code et un QR code, `http://192.168.1.20/#code=123456`. L'appareil qui l'ouvre est autorisé tout de suite. Ce qui suit `#` reste dans son navigateur, qui l'envoie à la carte par `POST /code`.
- **Sur le wifi créé par le Mokto** : le QR code fait rejoindre ce wifi, et le mot de passe est écrit dessous.
- C'est le même code que celui de l'écran : 90 secondes, une seule fois. La page redemande toutes les 4 secondes et montre le suivant dès qu'il a servi ou expiré. Le panneau se ferme au bout de dix minutes.
- Toucher le bouton lève l'attente après 5 erreurs. La clé d'API ne donne pas ce droit : sinon, un script pourrait se faire passer pour un appareil et changer le programme.

`POST /inviter` répond `adresse` et `qr` (les cases du QR code, ligne par ligne, en 0 et 1), avec `code`, ou `reseau` et `motDePasse` sur le wifi créé par la carte. `debloque=1` lève l'attente.

## Lire la clé d'API

Seulement par le câble, avec la commande `cle` ([usb.md](usb.md)). La première demande la crée ; `cle nouvelle` la remplace. Sous Windows :

    powershell -ExecutionPolicy Bypass -File outils/usb.ps1 -Commandes cle

Ailleurs : un moniteur série à 115200 bauds, celui de l'IDE Arduino par exemple. Ferme « En direct » avant : un seul programme à la fois tient le port.

La clé va toujours dans l'en-tête, jamais dans l'adresse.

## Exemples

    CLE=la-cle-lue-par-usb
    curl -H "X-Mokto-Cle: $CLE" -d v=2 http://mokto-salon.local/set
    curl -H "X-Mokto-Cle: $CLE" http://mokto-salon.local/etat

Home Assistant, dans `configuration.yaml` (exemple pas encore essayé) :

    rest_command:
      mokto_visage:
        url: "http://mokto-salon.local/set"
        method: post
        headers:
          X-Mokto-Cle: !secret mokto_cle
        content_type: "application/x-www-form-urlencoded"
        payload: "v={{ visage }}"

Si le nom en `.local` n'est pas trouvé, mets l'adresse IP de la carte.

## Ce que `/set` accepte

| Champ | Valeurs | Effet |
|---|---|---|
| `v` | 0, 1, 2… | visage |
| `h` | nom, numéro ou code, ou `auto` | humeur |
| `sinon` | comme `h` | humeur de secours, si la carte ne connaît pas `h` |
| `r` | 0 à 3 | sens de l'image, en quarts de tour |
| `c` | `auto`, `1f3c8c` ou `0` | cerclage du visage affiché |
| `f` | `noir`, `perso` ou `1f3c8c` | derrière les yeux, avec deux écrans |
| `e` | 1 ou 2 | un visage, ou un œil par écran ; la carte ne redémarre que si le deuxième écran n'a pas été déclaré à l'envoi |
| `nom` | lettres, chiffres, tirets | nouveau nom ; la carte redémarre |

On peut en envoyer plusieurs à la fois : `-d v=2 -d h=content`. La réponse est la même que `/etat`.

## Les adresses

| Adresse | Accès | Rôle |
|---|---|---|
| `GET /`, `GET /moteur.js` | ouvert | la page et son moteur |
| `GET /etat` | ouvert, mais réduit | sans autorisation : nom, version, puce, mise à jour par wifi possible, place pour les visages. Avec : tout |
| `POST /code` | ouvert | affiche un code ; avec `essai=123456`, autorise l'appareil |
| `POST /inviter` | appareil autorisé, pas la clé | de quoi ajouter un autre appareil : un code et les cases d'un QR code, ou le réseau et le mot de passe du wifi que la carte crée |
| `POST /set` | autorisé | les réglages ci-dessus |
| `GET /img`, `/dessin`, `/humeurs`, `/voisins` | autorisé | vignette, visage, humeurs, autres Mokto du réseau |
| `POST /envoi` | code wifi, `X-Mokto-Code` | les visages ([README](../README.md)) |
| `POST /firmware` | appareil autorisé, pas la clé | le programme ([usb.md](usb.md)) |

Une adresse ajoutée au firmware est fermée d'office : les exceptions sont dans `sources-firmware/controles.h`.

## Les refus

| Réponse | Pourquoi |
|---|---|
| 401 | pas d'autorisation, ou mauvaise clé |
| 403 | appel depuis un autre site, en-tête `Origin` absent sans clé d'API, ou mauvais code |
| 405 | `/set` appelé en GET |
| 410 | le code à six chiffres a expiré ou a déjà servi |
| 421 | la carte ne reconnaît pas le nom utilisé. Elle accepte `mokto-salon.local`, `mokto-salon` et son adresse IP, pas `mokto-salon.lan` |
| 429 | trop de mauvais codes, attendre |

Sur le wifi créé par le Mokto, un script sans clé doit envoyer `Origin: http://192.168.4.1`.

## Limites

- Tout passe en http : quelqu'un qui écoute le wifi de la maison peut voir la clé ou le jeton.
- Le programme n'est pas signé : la somme SHA-256 repère un fichier abîmé, pas un faux programme envoyé par un appareil autorisé.

## Envoyer depuis le site

Un site en https ne peut pas parler directement à une adresse http. Il ouvre donc la page de la carte (`/#recevoir`) et lui passe les données par `postMessage` ; c'est elle qui les envoie. Elle n'écoute que les sites de la liste `SITES`, en tête de `sources-firmware/mokto.ino` : `https://moktofaces.com` et `http://localhost:8787`. Pour un programme, elle demande une confirmation.

| Message | Sens | Contenu |
|---|---|---|
| `mokto-pret` | carte vers site | `nom`, `version`, `cible` (puce), `majWifi`, `place` |
| `mokto-paquet` | site vers carte | `paquet`, `code`, `crc` |
| `mokto-programme` | site vers carte | `programme`, `sha256` |
| `mokto-attend` | carte vers site | `texte` : ce qu'elle attend |
| `mokto-avance` | carte vers site | `v`, de 0 à 1 |
| `mokto-fini` | carte vers site | `ok`, `erreur`, et `doute` si elle ne répond plus d'ici |

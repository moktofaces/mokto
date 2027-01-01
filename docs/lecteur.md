# Mettre un Mokto ailleurs

`<mokto-visage>` pose un visage Mokto dans une page web, ou dans une appli qui affiche du web (Electron, Tauri, une borne, un écran de bureau). Sa bouche et ses yeux suivent le son. Un seul fichier, sans dépendance, qui marche sans internet.

Le plus simple : sur la page « Mokto parle » du site, choisis un visage puis « Télécharger le dossier ». Ouvre `index.html`, ça marche déjà. Pour débuter, suis [le tuto pas à pas](https://moktofaces.com/integrer/) : ici, c'est la liste complète.

```html
<script src="mokto-lecteur.js"></script>
<script src="igloo.js"></script>
<mokto-visage id="v" nom="igloo" coque style="width:320px"></mokto-visage>
```

## La balise

| Attribut | Effet |
|---|---|
| `nom` | Un visage donné par `MoktoLecteur.definir(nom, visage)` : c'est ce que fait `igloo.js` |
| `src` | Ou l'adresse d'un fichier JSON de visage (il faut un serveur : une page ouverte par double clic ne peut pas le lire) |
| `coque` | Dessine sa coque autour |
| `yeux` | Les yeux seuls, sur fond noir |
| `humeur` | Son humeur de fond : `neutre`, `content`, `fache`, `surpris`, `dodo` |
| `etat` | Ce qu'il fait, voir plus bas |

## Un assistant, en quatre états

```js
const v = document.getElementById('v');

await v.ecouter(fluxDuMicro, { role: 'ecoute' });  // la personne parle : ses yeux réagissent, sa bouche reste sage
v.couper();
v.etat = 'reflechit';                              // en attendant la réponse
await v.ecouter(audioDeLaReponse);                 // un <audio> : sa bouche suit, il passe seul à « parle »
audioDeLaReponse.play();
v.etat = 'fini';                                   // il sourit, puis revient au repos
```

États : `repos`, `ecoute`, `reflechit`, `parle`, `fini`, `erreur`, `dort`. Chaque changement envoie l'événement `etat`.

## Lui donner du son

| Appel | Pour |
|---|---|
| `ecouter(source, { role, contexte })` | `'micro'`, un `MediaStream` (WebRTC, API vocale en direct), un `<audio>`, un `<video>` ou un `AudioNode`. `role` : `parle` (par défaut) ou `ecoute` |
| `parler(ouverture, largeur)` | Ton appli mesure déjà le volume : appelle-le 20 fois par seconde ou plus, de 0 à 1. `largeur` : 0 pour « ou », 1 pour « i » |
| `dire(texte, { voix, langue, vitesse, ton })` | La voix du navigateur, ou la bouche seule avec `voix: false`. Rend une promesse, tenue à la fin |
| `couper()` | Débranche le son et rend le micro |
| `taire()` | Coupe tout, la voix aussi |
| `son` | Ce qu'il entend : `niveau`, `ouvert`, `large`, `dents`, `hauteur`, `attaque`, `voix`, et `db`, le volume brut |
| `micro` | Le nom du micro utilisé, ou `null` |
| `diagnostic` | L'état du son en une ligne, pour comprendre un micro qui ne marche pas |

Le navigateur demande un clic avant le premier son, et une page en `https` (ou `localhost`) pour le micro. L'anti-écho du navigateur est actif : au micro, il n'entend pas ce que l'appareil joue lui-même.

Un `<audio>` branché sur `ecouter` passe par le lecteur jusqu'à la fin de la page : garde le même élément et change son `src`. S'il vient d'un autre site, il lui faut `crossorigin="anonymous"` et l'accord de ce site, sinon le navigateur ne donne que du silence.

## Le reste

- `regarder(x, y)` : de -1 à 1, par exemple vers la souris. Sans argument, il redevient libre.
- `humeur = fiche` : accepte aussi une humeur entière, au format de [humeurs.md](humeurs.md).
- `visage = objet` : change de visage. L'événement `pret` suit.
- L'événement `erreur` dit qu'un `src` n'a pas pu être lu.
- `::part(ecran)` et `::part(cadre)` se stylent en CSS.

## Comment il entend

Chaque image, le lecteur compare quatre bandes de fréquences. « a » ouvre grand, « i » étire, « ou » resserre, « s » et « ch » ferment presque. Il apprend tout seul le bruit de fond et la voix la plus forte. Il cherche aussi la hauteur de la voix : quand elle monte, les yeux s'ouvrent et se lèvent, quand elle descend, ils se baissent. Les yeux ne suivent que cette intonation, jamais le volume. Avec `parler()`, qui ne donne qu'un volume, ils vivent donc leur vie normale. Avec `dire()`, l'intonation est devinée d'après la ponctuation.

C'est une imitation, pas une lecture des mots : les consonnes sont approximatives, et une musique le fait chanter n'importe comment. Les réglages viennent d'une voix de synthèse française.

Le son est analysé sur l'appareil. Le lecteur n'enregistre rien et n'envoie rien. La voix du navigateur, elle, dépend du navigateur : certaines passent par internet.

Quand l'appareil demande moins de mouvements, les yeux bougent moins. Hors de l'écran, le visage s'arrête.

## Licences

- `mokto-lecteur.js` : [MPL 2.0](../LICENSE-LECTEUR.txt), une licence open source. Tu peux l'intégrer partout, même dans un produit fermé ou vendu. Garde l'en-tête du fichier. Si tu le modifies et que tu le distribues, publie ta version modifiée sous la même licence.
- Les visages de Mokto et les dessins de coque : CC BY-NC-SA 4.0, en citant Mokto et sans usage commercial. Un produit commercial peut contenir le fichier entier, mais ne montre ni l'attribut `coque`, ni un visage de Mokto sans accord : contact@moktofaces.com.
- Le nom et le logo Mokto ne sont pas compris.
- Ta création est à toi. Celle d'un autre reste à lui : elle s'exporte depuis le site seulement si son auteur l'a accepté, pour un usage gratuit, en citant son nom. Un remix suit le choix de l'auteur de l'original.
- Les personnages connus ne s'exportent pas : aucune licence n'est donnée dessus.

## Le modifier

La source est `public/lecteur/lecteur.js`. `node outils/apercu.mjs` la rassemble avec le moteur dans `mokto-lecteur.js`, qui n'est pas dans git.

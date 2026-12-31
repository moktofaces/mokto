# Les humeurs

Une humeur est une **fiche de réglages**, pas du code. Elle marche sur tous les personnages. Les officielles et les customs ont le même format.

| | Officielle | Custom |
|---|---|---|
| Numéro | de 0 à 99, définitif, jamais réutilisé | aucun (255 dans la carte) |
| Code | un mot sans accent : `content` | six caractères au hasard, avec au moins un chiffre : `k7x2p9` |

Les premières : 0 `neutre`, 1 `content`, 2 `fache`, 3 `surpris`, 4 `dodo`. `auto` est réservé.

## Réglages

Les bornes sont dans `REGLAGES`, dans `public/moteur.js` et `serveur/index.js` (à garder identiques). La structure de la carte est `Humeur`, dans `moteur.h`, 64 octets.

| Champ | Rôle |
|---|---|
| `haut`, `bas`, `incl` | paupières haute et basse, inclinaison |
| `sourire`, `ouvert`, `large` | bouche |
| `pupille`, `forme` | taille, puis 0 ronde ou 1 cœur |
| `oeil` | ferme un seul œil : positif celui de droite, négatif celui de gauche |
| `rx`, `ry`, `regard` | direction du regard et liberté de mouvement |
| `clin`, `vitesse` | clignements, rapidité de la transition |
| `souffle`, `souffleV` | respiration de la bouche |
| `duree`, `alea`, `poids` | mode automatique : durée, part de hasard, chances |
| `drapeaux` | 1 : pupille jamais fendue, 2 : la bouche lumineuse peut se fermer, 4 : l'animation joue une seule fois |
| `base` | numéro de l'officielle de secours ; donne aussi la couleur des yeux « lumière pleine » (`TEINTES`, dans `moteur.js` et `moteur.h`) |

## Des yeux propres à une humeur

Un visage peut changer d'yeux selon l'humeur. Le choix est dans le visage, pas dans l'humeur : voir « Yeux selon l'humeur » dans [yeux-calques.md](yeux-calques.md). Une custom sans yeux à elle prend ceux de son officielle de secours (`base`) : une humeur partie de « Étourdi » (base 3) prend les yeux de « surpris ».

## Animation

Une humeur peut avoir de 2 à 6 `etapes`, jouées en boucle. Chaque étape a sa pose (les champs de `POSE` dans `moteur.js`), puis :

| Champ | Rôle |
|---|---|
| `effet` | façon d'arriver à l'étape : 0 doux, 1 d'un coup, 2 rebond, 3 tremblement |
| `passage` | durée pour y arriver, en dixièmes de seconde |
| `tenue` | temps passé dessus, en dixièmes de seconde |
| `bx`, `coin` | bouche déplacée de côté, puis tordue en coin (-100 à 100, négatif à gauche) |
| `tire` | langue tirée, de 0 à 100 ; sans effet sur les charbons et les barres LED |

La première étape est toujours la même que la pose de la fiche : un firmware d'avant les animations montre donc une pose fixe. Dans la carte, les étapes sont rangées après les alias (`Etape`, 16 octets, 250 au maximum pour toutes les humeurs). Le calcul est dans `jouer`, identique dans `moteur.js` et `moteur.h`. La carte donne ses fiches et leurs étapes à l'adresse `/humeurs`, aux appareils autorisés ([acces.md](acces.md)).

## Dans le site

La page « Créer une humeur » (`#humeurs`, ouverte depuis l'éditeur) règle une fiche, l'enregistre, la soumet et l'ajoute à la carte. Sans compte, les humeurs restent dans le navigateur avec un code de la même forme ; en les enregistrant une fois connecté, elles passent dans le compte avec le code du serveur. Une humeur publiée ne change plus : la modifier enregistre une copie.

Les points de départ qui ne sont pas des officielles (Étourdi, Triste, Coquin…) sont dans `DEPARTS`, dans `app.js` : des fiches ordinaires, sans numéro. Une officielle du même nom prend la place du sien.

## D'une custom à une officielle

1. L'auteur soumet son humeur et accepte qu'elle puisse devenir officielle et open source, avec son nom.
2. L'administrateur la rend officielle : elle reçoit le numéro suivant et un nom.
3. L'ancien code devient un alias. Les cartes et les raccourcis qui l'utilisent continuent de marcher.

Une custom en double peut aussi être redirigée vers une officielle qui existe déjà. Son auteur garde alors sa version en privé, sous un nouveau code. Une officielle ne se supprime pas, même si le compte de son auteur disparaît.

Les nouvelles officielles arrivent sur les cartes au prochain envoi des visages, par USB ou par wifi, sans nouveau programme.

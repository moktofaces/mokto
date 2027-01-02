# La galerie des visages

## Les statuts

| Affiché | Dans la base | Qui le voit |
|---|---|---|
| Brouillon | `prive` | son auteur |
| Soumis | `attente` | son auteur et la modération |
| Publié | `public` | tout le monde, onglet « Nouveautés » |
| Validé par la commu | `public`, et une ligne dans `valides` | tout le monde, en premier |
| Refusé | `refuse` | son auteur, avec le motif. Il corrige et soumet à nouveau |
| Retiré par la modération | `retire` | son auteur et l'administrateur. Seul l'administrateur le remet |

- La modération vérifie deux choses : le visage marche, et il n'est pas choquant. Un modérateur ne décide jamais pour ses propres visages.
- Si l'auteur change son visage pendant que le modérateur le regarde, l'accord est refusé : il faut le regarder à nouveau.
- Modifier un visage publié enregistre une nouvelle version (table `versions`). L'ancienne reste en ligne jusqu'à l'accord.
- Trois signalements cachent un visage jusqu'à la décision de la modération. Ses « J'aime » et son label restent.

Les humeurs et les coques gardent leur vote d'avant la publication.

## « J'aime » et label

Une voix par compte et par visage, jamais pour le sien, qui se retire. À 10 « J'aime », le label est posé. L'administrateur change ce nombre dans la page Compte : les visages qui l'atteignent sont validés aussitôt, et aucun ne perd son label.

## Prévenir la modération

Un visage, une nouvelle version, une humeur, une coque, une photo ou un signalement : l'administrateur et les modérateurs reçoivent un e-mail, avec les nombres et le lien `/#compte/moderation`. Ni pseudo ni texte d'un membre dedans. Chacun a le sien : personne ne voit l'adresse des autres.

- Le premier part tout de suite, les suivants sont groupés : un par heure au plus, et 48 par jour en tout (à quatre, un toutes les deux heures). Une tâche planifiée (`triggers`, dans `wrangler.jsonc`) envoie ce qui reste.
- Si tout est déjà traité, rien ne part. Ce que l'administrateur propose lui-même ne le prévient pas.
- Chacun coupe les siens dans la page Compte, onglet Modération, « Notifications » (table `alertes_non`). Un modérateur n'est pas prévenu pour ses propres créations : il ne peut pas les juger.
- En local, l'e-mail s'écrit dans la fenêtre de `npm start`.

Le code est dans `serveur/alertes.js`.

## Les membres

Page Compte, onglet « Membres », pour l'administrateur seulement : chercher un pseudo ou une adresse, filtrer (modérateurs, bloqués, avec ou sans visage publié), trier, nommer un modérateur, bloquer, supprimer.

- **Bloquer** (table `bloques`) : la personne est déconnectée partout et ne peut plus se connecter avec cette adresse. Ses créations restent, à retirer une par une si besoin. Un modérateur perd son rôle, et ne le retrouve pas tout seul s'il est débloqué.
- **Motif du blocage** (table `bloques_motifs`) : facultatif, montré à l'administrateur seulement, effacé au déblocage.
- **Voir ses créations** : ce qui est publié ou proposé, jamais les brouillons. Les 40 plus récents visages, humeurs et coques.
- **Retirer ses créations** : tout ce qui est publié ou en attente, d'un coup, avec un motif que l'auteur voit. C'est le même retrait qu'à la main, noté création par création. Les humeurs officielles restent. Pour remettre : une par une, onglet Modération.
- **Supprimer** : comme « Supprimer mon compte ». Le blocage part avec le compte, donc l'adresse peut s'inscrire à nouveau : pour tenir quelqu'un à l'écart, bloque-le.

## Les remix

L'auteur choisit, pour chaque visage :

| Choix | Remix | Vente d'un remix |
|---|---|---|
| `non` | non | non |
| `oui` | oui, CC BY-NC-SA 4.0 | non |
| `vente` | oui, CC BY-NC-SA 4.0 | oui, si au moins 40 % du dessin a changé |

- Le bouton « Remixer » ouvre une copie dans l'éditeur. Il n'est là que si l'auteur permet les remix. Un personnage connu garde « Partir de ce visage » : la copie reste privée.
- Le crédit se voit sur la fiche, dans la fenêtre de publication et sur la page partagée.
- Le calcul est `changeVisage`, dans `serveur/ressemblance.js`, et le seuil `VENTE`, dans `serveur/remix.js`. Le nom, les couleurs et la coque ne comptent pas.
- Un remix de remix est comparé à tous ses originaux, pas seulement au dernier : on ne revient pas à l'original en deux étapes.
- Un personnage original de Mokto compte comme `vente` ; un personnage connu ne se remixe pas.
- Un remix reste ouvert aux remix. Le crédit est écrit par le serveur et reste si l'original s'en va.
- Fermer les remix n'annule pas ceux déjà faits. Chaque choix est gardé dans `licences`.

## L'historique

Table `evenements` : `soumission`, `publication`, `refus`, `retrait`, `vote`, `vote retire`, `validation`, `humeur officielle`, `remix`, `flash`, `badge`, `badge retire`, `badge rendu`, avec la date. Un vote ou un flash n'y est jamais relié à un compte. Un compte effacé n'y apparaît plus.

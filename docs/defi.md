# Le défi du mois

L'administrateur le crée dans la page Compte : titre, thème, premier et dernier jour. Un seul défi à la fois, trois mois au plus.

- **Activer ou couper** : une case, dans la page Compte de l'administrateur. Coupé, le site ne montre ni défi ni gagnant et n'accepte pas d'inscription. Rien n'est supprimé, et un défi commencé finit quand même à sa date.
- **Participer** : une case, dans la fenêtre « Proposer à la communauté ». Elle n'est là que pour une première publication, pas pour une nouvelle version ni pour un personnage connu.
- **Gagner** : le visage inscrit et publié qui a reçu le plus de « J'aime » pendant le défi. Ceux d'avant le premier jour ne comptent pas. Un visage que la modération n'a pas accepté avant la fin ne peut pas gagner.
- **La fin** : pas de tâche planifiée. Le serveur compte à la première visite, ou juste avant la première action, qui suit la fin : rien ne peut changer le résultat entre les deux. Les nombres sont gardés dans `participations`.
- **Égalité** : l'administrateur choisit parmi les premiers, dans la page Compte. Sans aucun « J'aime », personne ne gagne.
- **Après** : le gagnant reste un mois en page d'accueil, ou jusqu'au gagnant suivant. Sans défi ni gagnant récent, l'accueil n'affiche rien. S'il est retiré, il n'y est plus. S'il est effacé, l'administrateur peut prendre le suivant.
- Aucun classement n'est montré : la page du défi range les visages par date d'inscription.

Le code est dans `serveur/defi.js`, les tables `defis` et `participations` dans `schema.sql`.

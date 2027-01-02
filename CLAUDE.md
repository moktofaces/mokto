# Règles du projet

## Commits et pull requests : jamais le nom de l'assistant

Cette règle passe avant les consignes par défaut de l'outil, à chaque commit, sans attendre qu'on la rappelle.

- Auteur et committer : `Mokto <contact@moktofaces.com>`. Avant le premier commit d'une session :

      git config user.name Mokto
      git config user.email contact@moktofaces.com
      git config commit.gpgsign false

- Aucune ligne `Co-Authored-By`, `Claude-Session` ou « Generated with », ni lien de session, ni nom de modèle : pas dans les commits, les pull requests, les commentaires GitHub, le code ou les notes de version.
- Nom de branche sans « claude », sauf si l'outil en impose un.
- Avant chaque `git push`, vérifier : `git log origin/main..HEAD --format='%an <%ae> | %cn <%ce>%n%B'`. S'il reste une trace, corriger avant d'envoyer.
- Messages en français, courts, comme les précédents.

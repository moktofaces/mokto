CREATE TABLE IF NOT EXISTS comptes(id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, pseudo TEXT NOT NULL, prefs TEXT, cree INTEGER);
CREATE TABLE IF NOT EXISTS codes(email TEXT PRIMARY KEY, sel TEXT, hash TEXT, essais INTEGER, expire INTEGER);
CREATE TABLE IF NOT EXISTS envois(qui TEXT, cree INTEGER);
CREATE INDEX IF NOT EXISTS i_envois ON envois(qui);
CREATE TABLE IF NOT EXISTS sessions(jeton TEXT PRIMARY KEY, compte INTEGER REFERENCES comptes(id) ON DELETE CASCADE, expire INTEGER);
CREATE TABLE IF NOT EXISTS visages(id INTEGER PRIMARY KEY, compte INTEGER REFERENCES comptes(id) ON DELETE CASCADE, json TEXT NOT NULL, statut TEXT NOT NULL, maj INTEGER);
CREATE INDEX IF NOT EXISTS i_visages ON visages(statut, maj);
CREATE TABLE IF NOT EXISTS votes(visage INTEGER REFERENCES visages(id) ON DELETE CASCADE, compte INTEGER REFERENCES comptes(id) ON DELETE CASCADE, v INTEGER, PRIMARY KEY(visage, compte));
CREATE TABLE IF NOT EXISTS signalements(visage INTEGER REFERENCES visages(id) ON DELETE CASCADE, compte INTEGER REFERENCES comptes(id) ON DELETE CASCADE, motif TEXT, texte TEXT, PRIMARY KEY(visage, compte));
-- Humeurs. Une officielle garde son numéro et sa fiche pour toujours, même si le compte de son auteur disparaît.
CREATE TABLE IF NOT EXISTS humeurs(id INTEGER PRIMARY KEY, compte INTEGER REFERENCES comptes(id) ON DELETE SET NULL, code TEXT UNIQUE NOT NULL, num INTEGER UNIQUE, json TEXT NOT NULL, statut TEXT NOT NULL, accord INTEGER, maj INTEGER);
CREATE TABLE IF NOT EXISTS humeurs_alias(de TEXT PRIMARY KEY, vers TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS humeurs_votes(humeur INTEGER REFERENCES humeurs(id) ON DELETE CASCADE, compte INTEGER REFERENCES comptes(id) ON DELETE CASCADE, v INTEGER, PRIMARY KEY(humeur, compte));
-- 0.2 : ma collection (visages et humeurs gardes d'un coeur) et packs (selections enregistrees).
-- genre : base (ref = nom d'un personnage Mokto), visage (ref = id), humeur (ref = code).
CREATE TABLE IF NOT EXISTS collection(compte INTEGER REFERENCES comptes(id) ON DELETE CASCADE, genre TEXT NOT NULL, ref TEXT NOT NULL, cree INTEGER, PRIMARY KEY(compte, genre, ref));
CREATE TABLE IF NOT EXISTS packs(id INTEGER PRIMARY KEY, compte INTEGER REFERENCES comptes(id) ON DELETE CASCADE, nom TEXT NOT NULL, json TEXT NOT NULL, maj INTEGER);
CREATE INDEX IF NOT EXISTS i_packs ON packs(compte, maj);
-- 0.2 : retouches de l'admin sur les visages de base (genre base, ref = nom d'origine) : json { cache, nom, tags }. Le fichier galerie/base.json reste la source.
CREATE TABLE IF NOT EXISTS retouches(genre TEXT NOT NULL, ref TEXT NOT NULL, json TEXT NOT NULL, maj INTEGER, PRIMARY KEY(genre, ref));
-- 0.2 : remix. Sans ces index, compter les remix relit toute la table pour chaque visage affiche.
CREATE INDEX IF NOT EXISTS i_remix ON visages(json_extract(json, '$.source.id'), statut);
CREATE INDEX IF NOT EXISTS i_source_nom ON visages(json_extract(json, '$.source.nom'));
-- Moderation. roles : les moderateurs nommes par l'admin (l'admin est le secret ADMIN, sans ligne ici ; sans ligne : membre).
-- moderations : chaque decision, sur un visage ou une humeur, avec qui l'a prise. Statut retire : l'auteur ne peut plus soumettre.
CREATE TABLE IF NOT EXISTS roles(compte INTEGER PRIMARY KEY REFERENCES comptes(id) ON DELETE CASCADE, role TEXT NOT NULL, cree INTEGER);
CREATE TABLE IF NOT EXISTS moderations(id INTEGER PRIMARY KEY, visage INTEGER REFERENCES visages(id) ON DELETE CASCADE, humeur INTEGER REFERENCES humeurs(id) ON DELETE CASCADE, compte INTEGER REFERENCES comptes(id) ON DELETE SET NULL, faire TEXT NOT NULL, motif TEXT, cree INTEGER);
CREATE INDEX IF NOT EXISTS i_moderations_v ON moderations(visage);
CREATE INDEX IF NOT EXISTS i_moderations_h ON moderations(humeur);
CREATE INDEX IF NOT EXISTS i_moderations_c ON moderations(compte);
-- refus : les versions refusees, gardees tant que le compte existe, pour qu'elles ne reviennent pas au vote sans modification majeure.
CREATE TABLE IF NOT EXISTS refus(id INTEGER PRIMARY KEY, compte INTEGER REFERENCES comptes(id) ON DELETE CASCADE, genre TEXT NOT NULL, json TEXT NOT NULL, cree INTEGER);
CREATE INDEX IF NOT EXISTS i_refus ON refus(compte, genre);
-- un visage refuse se corrige et se propose a nouveau sans condition : seuls les visages retires restent ici.
DELETE FROM refus WHERE genre='visage' AND EXISTS (SELECT 1 FROM visages x WHERE x.compte=refus.compte AND x.statut='refuse' AND x.json=refus.json);
INSERT INTO refus(compte,genre,json,cree) SELECT compte, 'humeur', json, maj FROM humeurs x WHERE statut='refuse' AND NOT EXISTS (SELECT 1 FROM refus r WHERE r.compte=x.compte AND r.genre='humeur' AND r.json=x.json);
-- signalements des humeurs ; pseudos refuses par la moderation (nouveau : le pseudo neutre donne a la place, par : qui l'a refuse).
CREATE TABLE IF NOT EXISTS h_signalements(humeur INTEGER REFERENCES humeurs(id) ON DELETE CASCADE, compte INTEGER REFERENCES comptes(id) ON DELETE CASCADE, motif TEXT, texte TEXT, PRIMARY KEY(humeur, compte));
CREATE TABLE IF NOT EXISTS pseudos_refuses(compte INTEGER REFERENCES comptes(id) ON DELETE CASCADE, pseudo TEXT NOT NULL, nouveau TEXT NOT NULL, par INTEGER REFERENCES comptes(id) ON DELETE SET NULL, cree INTEGER);
CREATE INDEX IF NOT EXISTS i_pseudos_refuses ON pseudos_refuses(compte);
-- accords : la preuve que l'auteur a accepte les regles de publication (section « regles » d'index.html), a chaque creation proposee.
-- ref : code de partage du visage, code de l'humeur ou de la coque. regles : la version acceptee. empreinte : SHA-256 de la creation. Sans le compte, la ligne reste mais n'est plus liee a personne.
CREATE TABLE IF NOT EXISTS accords(id INTEGER PRIMARY KEY, compte INTEGER REFERENCES comptes(id) ON DELETE SET NULL, genre TEXT NOT NULL, ref TEXT NOT NULL, regles INTEGER NOT NULL, empreinte TEXT NOT NULL, cree INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS i_accords ON accords(genre, ref);
CREATE INDEX IF NOT EXISTS i_accords_c ON accords(compte);
-- coques : les recettes de l'atelier 3D (serveur/coques.js), sans fichier 3D. Memes statuts, votes, signalements et decisions que les visages.
CREATE TABLE IF NOT EXISTS coques(id INTEGER PRIMARY KEY, compte INTEGER REFERENCES comptes(id) ON DELETE CASCADE, code TEXT UNIQUE NOT NULL, json TEXT NOT NULL, statut TEXT NOT NULL, maj INTEGER);
CREATE INDEX IF NOT EXISTS i_coques ON coques(statut, maj);
CREATE INDEX IF NOT EXISTS i_coques_c ON coques(compte);
CREATE TABLE IF NOT EXISTS c_votes(coque INTEGER REFERENCES coques(id) ON DELETE CASCADE, compte INTEGER REFERENCES comptes(id) ON DELETE CASCADE, v INTEGER, PRIMARY KEY(coque, compte));
CREATE TABLE IF NOT EXISTS c_signalements(coque INTEGER REFERENCES coques(id) ON DELETE CASCADE, compte INTEGER REFERENCES comptes(id) ON DELETE CASCADE, motif TEXT, texte TEXT, PRIMARY KEY(coque, compte));
CREATE TABLE IF NOT EXISTS c_moderations(id INTEGER PRIMARY KEY, coque INTEGER REFERENCES coques(id) ON DELETE CASCADE, compte INTEGER REFERENCES comptes(id) ON DELETE SET NULL, faire TEXT, motif TEXT, cree INTEGER);
CREATE INDEX IF NOT EXISTS i_c_moderations ON c_moderations(coque);
-- liens : l'adresse de partage d'un visage (/v/code), au hasard pour qu'on ne puisse ni les parcourir, ni les compter. Un code ne change jamais.
CREATE TABLE IF NOT EXISTS liens(code TEXT PRIMARY KEY, visage INTEGER UNIQUE NOT NULL REFERENCES visages(id) ON DELETE CASCADE);
INSERT OR IGNORE INTO liens SELECT lower(hex(randomblob(4))), id FROM visages WHERE id NOT IN (SELECT visage FROM liens);
-- ce qui attendait un vote avant l'arrivee des regles redevient prive : son auteur le propose a nouveau, en les acceptant.
UPDATE visages SET statut='prive' WHERE statut='attente' AND NOT EXISTS (SELECT 1 FROM accords a JOIN liens l ON l.code=a.ref WHERE a.genre='visage' AND l.visage=visages.id);
UPDATE humeurs SET statut='prive', accord=NULL WHERE statut='attente' AND NOT EXISTS (SELECT 1 FROM accords a WHERE a.genre='humeur' AND a.ref=humeurs.code);
-- Galerie des visages : prive (brouillon) -> attente (soumis) -> public (accepte par la moderation) -> valide par la communaute (table valides). Refuse ou retire : voir moderations.
-- reglages : ce que l'admin regle. seuil : le nombre de « J'aime » pour etre valide (10 sans ligne ici). alerte_due, alerte_envoi : l'e-mail de moderation (serveur/alertes.js).
CREATE TABLE IF NOT EXISTS reglages(cle TEXT PRIMARY KEY, valeur INTEGER NOT NULL, maj INTEGER);
-- bloques : les comptes fermes par l'admin (page Compte, « Membres »). La connexion est refusee, tout le reste est garde. Le compte supprime, la ligne part avec : l'adresse peut alors s'inscrire a nouveau.
CREATE TABLE IF NOT EXISTS bloques(compte INTEGER PRIMARY KEY REFERENCES comptes(id) ON DELETE CASCADE, cree INTEGER NOT NULL);
-- bloques_motifs : pourquoi, si l'admin l'a note. Lui seul le voit. Une table a part : une colonne de plus manquerait aux bases ou « bloques » existe deja.
CREATE TABLE IF NOT EXISTS bloques_motifs(compte INTEGER PRIMARY KEY REFERENCES comptes(id) ON DELETE CASCADE, motif TEXT NOT NULL);
-- alertes_non : l'admin et les moderateurs qui ne veulent pas de cet e-mail. Sans ligne : il le recoit.
CREATE TABLE IF NOT EXISTS alertes_non(compte INTEGER PRIMARY KEY REFERENCES comptes(id) ON DELETE CASCADE);
CREATE TABLE IF NOT EXISTS aimes(visage INTEGER REFERENCES visages(id) ON DELETE CASCADE, compte INTEGER REFERENCES comptes(id) ON DELETE CASCADE, cree INTEGER, PRIMARY KEY(visage, compte));
CREATE INDEX IF NOT EXISTS i_aimes_c ON aimes(compte);
-- valides : le label, acquis pour toujours.
CREATE TABLE IF NOT EXISTS valides(visage INTEGER PRIMARY KEY REFERENCES visages(id) ON DELETE CASCADE, cree INTEGER);
-- versions : la nouvelle version d'un visage publie (prive, attente ou refuse). L'ancienne reste en ligne jusqu'a son acceptation.
CREATE TABLE IF NOT EXISTS versions(visage INTEGER PRIMARY KEY REFERENCES visages(id) ON DELETE CASCADE, json TEXT NOT NULL, statut TEXT NOT NULL, motif TEXT, maj INTEGER);
-- licences : ce que l'auteur autorise (remix : non, oui, vente), a chaque choix. part : la part du dessin qu'un remix a changee. vente : ce visage peut se vendre. actif : en vigueur, c'est la derniere qui compte.
-- Jamais effacee, meme avec le visage : ses remix en dependent, et son numero ne doit pas resservir.
CREATE TABLE IF NOT EXISTS licences(id INTEGER PRIMARY KEY, visage INTEGER NOT NULL, remix TEXT NOT NULL, part REAL, vente INTEGER NOT NULL, actif INTEGER NOT NULL, cree INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS i_licences ON licences(visage, actif, id);
-- evenements : l'historique. Sans le compte, la ligne reste mais n'est plus liee a personne. Un vote ne dit jamais qui a vote.
CREATE TABLE IF NOT EXISTS evenements(id INTEGER PRIMARY KEY, type TEXT NOT NULL, compte INTEGER REFERENCES comptes(id) ON DELETE SET NULL, genre TEXT NOT NULL, ref INTEGER, cree INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS i_evenements ON evenements(genre, ref, type);
CREATE INDEX IF NOT EXISTS i_evenements_c ON evenements(compte);
-- une seule fois (votes_repris) : les anciens votes « pour » deviennent des « J'aime ». La table votes ne sert plus, elle est gardee telle quelle.
INSERT OR IGNORE INTO aimes SELECT visage, compte, CAST(strftime('%s','now') AS INTEGER) FROM votes WHERE v=1 AND NOT EXISTS (SELECT 1 FROM reglages WHERE cle='votes_repris');
INSERT OR IGNORE INTO valides SELECT id, CAST(strftime('%s','now') AS INTEGER) FROM visages WHERE statut='public' AND (SELECT COUNT(*) FROM aimes WHERE visage=visages.id)>=10 AND NOT EXISTS (SELECT 1 FROM reglages WHERE cle='votes_repris');
INSERT OR IGNORE INTO reglages VALUES('votes_repris', 1, CAST(strftime('%s','now') AS INTEGER));
-- Badges (public/badges.js dit lesquels, serveur/badges.js dit quand). Une ligne par badge et par palier : pas de doublon possible. retire : enleve par l'admin pour abus, la ligne reste pour qu'il ne revienne pas tout seul. vu : annonce sur le site. fete : annonce sur la carte.
CREATE TABLE IF NOT EXISTS badges(compte INTEGER NOT NULL REFERENCES comptes(id) ON DELETE CASCADE, badge TEXT NOT NULL, palier INTEGER NOT NULL DEFAULT 0, cree INTEGER NOT NULL, retire INTEGER NOT NULL DEFAULT 0, vu INTEGER NOT NULL DEFAULT 0, fete INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(compte, badge, palier));
-- flashs : un compte a mis ce visage sur sa carte. Une fois par compte, jamais l'auteur, jamais un envoi sans compte.
CREATE TABLE IF NOT EXISTS flashs(visage INTEGER NOT NULL REFERENCES visages(id) ON DELETE CASCADE, compte INTEGER NOT NULL REFERENCES comptes(id) ON DELETE CASCADE, cree INTEGER NOT NULL, PRIMARY KEY(visage, compte));
CREATE INDEX IF NOT EXISTS i_flashs_c ON flashs(compte);
CREATE INDEX IF NOT EXISTS i_visages_c ON visages(compte);
-- profils : sans ligne, le compte n'a pas encore repondu, et son profil est cache. adresse : au hasard, car deux comptes peuvent avoir le meme pseudo.
CREATE TABLE IF NOT EXISTS profils(compte INTEGER PRIMARY KEY REFERENCES comptes(id) ON DELETE CASCADE, adresse TEXT UNIQUE NOT NULL, public INTEGER NOT NULL, maj INTEGER);
-- photos : la coque montee, pour « Il a un corps ». L'image est effacee des que la moderation a decide. AUTOINCREMENT : une nouvelle photo a un nouveau numero, on ne juge pas l'une en regardant l'autre.
CREATE TABLE IF NOT EXISTS photos(id INTEGER PRIMARY KEY AUTOINCREMENT, compte INTEGER UNIQUE NOT NULL REFERENCES comptes(id) ON DELETE CASCADE, image TEXT, statut TEXT NOT NULL, motif TEXT, cree INTEGER NOT NULL);
-- defis (serveur/defi.js). debut compris, fin non comprise. clos : quand les « J'aime » ont ete comptes. gagnant vide alors que clos est mis : egalite, ou personne.
CREATE TABLE IF NOT EXISTS defis(id INTEGER PRIMARY KEY AUTOINCREMENT, titre TEXT NOT NULL, theme TEXT NOT NULL, debut INTEGER NOT NULL, fin INTEGER NOT NULL, clos INTEGER, gagnant INTEGER REFERENCES visages(id) ON DELETE SET NULL);
CREATE TABLE IF NOT EXISTS participations(defi INTEGER NOT NULL REFERENCES defis(id) ON DELETE CASCADE, visage INTEGER NOT NULL REFERENCES visages(id) ON DELETE CASCADE, cree INTEGER NOT NULL, votes INTEGER, PRIMARY KEY(defi, visage));
CREATE INDEX IF NOT EXISTS i_participations_v ON participations(visage);
CREATE INDEX IF NOT EXISTS i_defis_g ON defis(gagnant);

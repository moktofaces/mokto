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

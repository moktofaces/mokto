// Le serveur pour de vrai (wrangler dev), sur une base neuve et jetable : galerie, votes, droits, remix. npm run essais. Ne touche ni a la base locale, ni a celle en ligne.
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('..', import.meta.url)));
// des parties sans lien entre elles, chacune avec sa base et son serveur : elles tournent ensemble. Une seule : npm run essais -- badges
const PARTIES = ['galerie', 'badges', 'defi'], PARTIE = process.argv[2];
if (!PARTIE) {
  const codes = await Promise.all(PARTIES.map(p => new Promise(ok => spawn(process.execPath, [fileURLToPath(import.meta.url), p], { stdio: 'inherit' }).on('exit', ok).on('error', () => ok(1)))));
  process.exit(codes.every(c => c === 0) ? 0 : 1);
}
if (!PARTIES.includes(PARTIE)) { console.error('Partie inconnue : ' + PARTIE); process.exit(1); }
const W = 'node_modules/wrangler/bin/wrangler.js', d = mkdtempSync(join(tmpdir(), 'mokto-essais-')), env = { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' };
const sql = (texte, fichier = join(d, 'x.sql')) => {
  if (texte) writeFileSync(fichier, texte); const lire = texte && /^\s*SELECT/i.test(texte);
  const r = spawnSync(process.execPath, [W, 'd1', 'execute', 'mokto', '--local', '--persist-to', d, '--yes', ...(lire ? ['--json', '--command', texte] : ['--file', fichier])], { encoding: 'utf8', env });
  if (r.status) throw new Error(r.stdout + r.stderr); return lire ? JSON.parse(r.stdout)[0].results : null;
};
const soucis = []; let nb = 0;
const voir = (ok, m) => { nb++; if (!ok) soucis.push(m); };
const NOMS = ['admin', 'modo', 'ana', 'bob', ...Array.from({ length: 12 }, (_, i) => 'v' + i)], jeton = n => createHash('sha256').update('jeton ' + n).digest('hex'), sha = s => createHash('sha256').update(s).digest('hex');
const base = JSON.parse(readFileSync('public/galerie/base.json', 'utf8')), B = n => structuredClone(base.find(x => x.nom === n));
let serveur;
try {
  // la base : le schema deux fois, comme a chaque mise en ligne, et d'anciens votes a reprendre
  sql(null, 'schema.sql');
  const A = JSON.stringify(B('Mokto')).replaceAll("'", "''");
  sql(NOMS.map((n, i) => `INSERT INTO comptes(id,email,pseudo,cree) VALUES(${i + 1},'${n}@mokto.test','${n}',1); INSERT INTO sessions VALUES('${sha(jeton(n))}',${i + 1},9999999999);`).join('\n')
    + `INSERT INTO roles VALUES(2,'moderateur',1); DELETE FROM reglages;
    INSERT INTO visages VALUES(1,3,'${A}','prive',1); INSERT INTO visages SELECT n, 3, json, s, n FROM visages, (SELECT 2 n, 'public' s UNION SELECT 3, 'public' UNION SELECT 4, 'refuse' UNION SELECT 5, 'retire') WHERE id=1;
    INSERT INTO votes SELECT 2, id, 1 FROM comptes WHERE id>4; INSERT INTO votes VALUES(3,4,1),(3,5,-1);`);
  if (PARTIE === 'galerie') {
  sql(null, 'schema.sql'); sql('DELETE FROM aimes WHERE visage=3'); sql(null, 'schema.sql');
  const etat = sql('SELECT (SELECT COUNT(*) FROM visages) n, (SELECT GROUP_CONCAT(statut) FROM (SELECT statut FROM visages ORDER BY id)) s, (SELECT COUNT(*) FROM aimes WHERE visage=2) a2, (SELECT COUNT(*) FROM aimes WHERE visage=3) a3, (SELECT GROUP_CONCAT(visage) FROM valides) v, (SELECT COUNT(*) FROM votes) anciens')[0];
  voir(etat.n === 5 && etat.s === 'prive,public,public,refuse,retire', 'reprise : un visage ou son statut a changé, ' + JSON.stringify(etat));
  voir(etat.a2 === 12 && etat.v === '2' && etat.anciens === 14, 'reprise : 12 « pour » doivent donner 12 « J\'aime » et le label');
  voir(etat.a3 === 0, 'reprise : elle ne doit se faire qu\'une fois, sinon un « J\'aime » retiré revient');
  }

  const port = await new Promise(ok => { const s = createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); }), U = `http://127.0.0.1:${port}/`;
  let journal = ''; serveur = spawn(process.execPath, [W, 'dev', '--port', String(port), '--inspector-port', '0', '--ip', '127.0.0.1', '--persist-to', d, '--infer-origin-from-routes=false', '--show-interactive-dev-session=false', '--var', 'ESSAI:1', 'COQUES:1', 'ADMIN:admin@mokto.test'], { env, stdio: ['ignore', 'pipe', 'pipe'] });
  for (const f of [serveur.stdout, serveur.stderr]) f.on('data', x => { journal += x; });
  for (let i = 0; ; i++) { try { if ((await fetch(U + 'api/galerie')).ok) break; } catch { } if (i > 120) throw new Error('le serveur ne démarre pas\n' + journal); await new Promise(r => setTimeout(r, 500)); }
  const api = async (qui, a, corps) => { const r = await fetch(U + 'api/' + a, { method: corps ? 'POST' : 'GET', headers: { ...(qui ? { Cookie: 'mokto=' + jeton(qui) } : {}), ...(corps ? { 'X-Mokto': '1', 'Content-Type': 'application/json' } : {}) }, body: corps && JSON.stringify(corps) }), j = await r.json(); return { code: r.status, j }; };
  const oui = async (m, p) => { const r = await p; voir(r.code === 200, `${m} : devrait passer, ${r.code} ${r.j?.erreur}`); return r.j; }, non = async (m, p, code, mot) => { const r = await p; voir(r.code === code && (!mot || mot.test(r.j.erreur)), `${m} : devrait être refusé (${code}), ${r.code} ${JSON.stringify(r.j).slice(0, 200)}`); };
  const ligne = async (a, qui, id) => (await api(qui, a)).j.find(x => x.id === id), publics = async q => (await api(null, 'galerie' + (q ?? ''))).j.map(x => x.id);
  const neuf = async (qui, v, plus) => { const { id } = await oui('garder', api(qui, 'garder', { visage: v })); await oui('soumettre', api(qui, 'soumettre', { id, regles: 3, remix: 'oui', ...plus })); return id; };
  const accepter = async (id, plus) => oui('accepter', api('modo', 'moderer', { id, faire: 'public', maj: (await ligne(plus ? 'versions' : 'signales', 'modo', id))?.maj, ...plus }));
  const sien = (nom, teinte) => ({ ...B('Boulon'), nom, source: undefined, tags: undefined, ...teinte });

  if (PARTIE === 'galerie') {
  // ---- cycle de vie ----
  const { id: x } = await oui('garder', api('ana', 'garder', { visage: sien('Essai') }));
  await non('soumettre sans accepter les règles', api('ana', 'soumettre', { id: x, remix: 'oui' }), 400, /règles/);
  await non('soumettre sans choisir la licence', api('ana', 'soumettre', { id: x, regles: 3 }), 400, /choisis/);
  await oui('soumettre', api('ana', 'soumettre', { id: x, regles: 3, remix: 'oui' })); voir(!(await publics()).includes(x), 'un visage soumis est visible');
  voir((await api(null, 'visage?id=' + x)).j === null, 'un visage soumis se lit par son numéro');
  for (const q of ['ana', 'bob']) await non('un membre modère', api(q, 'moderer', { id: x, faire: 'public' }), 403);
  await non('sans compte', api(null, 'moderer', { id: x, faire: 'public' }), 401);
  await non('refuser sans motif', api('modo', 'moderer', { id: x, faire: 'refuse' }), 400, /motif/); await non('refuser « autre » sans détail', api('modo', 'moderer', { id: x, faire: 'refuse', motif: 'autre' }), 400, /motif/);
  await non('accepter sans avoir vu la dernière version', api('modo', 'moderer', { id: x, faire: 'public', maj: 1 }), 409, /changer/);
  await oui('refuser', api('modo', 'moderer', { id: x, faire: 'refuse', motif: 'casse', texte: 'bouche coupée' })); const ref = await ligne('mes', 'ana', x); voir(ref.statut === 'refuse' && ref.retrait === 'casse : bouche coupée', 'l\'auteur ne voit pas le motif du refus');
  const corrige = sien('Essai'); corrige.bouche = { ...corrige.bouche, w: 20 }; await oui('corriger', api('ana', 'garder', { id: x, visage: corrige })); await oui('soumettre après une petite correction', api('ana', 'soumettre', { id: x, regles: 3, remix: 'oui' }));
  await accepter(x); voir((await publics('?v=0')).includes(x) && !(await publics('?v=1')).includes(x), 'un visage accepté doit être dans les nouveautés seulement');
  voir((await publics())[0] === 2, 'les validés doivent passer en premier');
  const { id: mm } = await oui('garder', api('modo', 'garder', { visage: sien('Du modo') })); await oui('soumettre', api('modo', 'soumettre', { id: mm, regles: 3, remix: 'non' })); await non('un modo accepte son propre visage', api('modo', 'moderer', { id: mm, faire: 'public', maj: 1 }), 409);
  await non('un modo change le seuil', api('modo', 'reglage', { cle: 'seuil', valeur: 1 }), 403); await non('un modo nomme un modo', api('modo', 'role', { email: 'bob@mokto.test', role: 'moderateur' }), 403); await non('un modo voit les retirés', api('modo', 'retires'), 404);
  await non('un modo remet en ligne un visage retiré', api('modo', 'moderer', { id: 5, faire: 'public' }), 409); await non('l\'auteur resoumet un visage retiré', api('ana', 'soumettre', { id: 5, regles: 3, remix: 'non' }), 403);

  // ---- nouvelle version ----
  const v2 = { ...corrige, nom: 'Essai deux' }; await oui('modifier un visage publié', api('ana', 'garder', { id: x, visage: v2 }));
  voir((await api(null, 'visage?id=' + x)).j.visage.nom === 'Essai', 'une version non acceptée est visible'); await oui('soumettre la version', api('ana', 'soumettre', { id: x, regles: 3, remix: 'oui' }));
  await non('un membre accepte une version', api('bob', 'moderer', { id: x, version: true, faire: 'public' }), 403);
  await oui('refuser la version', api('modo', 'moderer', { id: x, version: true, faire: 'refuse', motif: 'autre', texte: 'illisible' })); const rv = await ligne('mes-versions', 'ana', x); voir(rv.statut === 'refuse' && rv.retrait === 'autre : illisible' && (await publics()).includes(x), 'une version refusée doit laisser l\'ancienne en ligne, avec le motif');
  await oui('soumettre à nouveau', api('ana', 'soumettre', { id: x, regles: 3, remix: 'oui' })); await accepter(x, { version: true }); voir((await api(null, 'visage?id=' + x)).j.visage.nom === 'Essai deux' && !(await api('ana', 'mes-versions')).j.length, 'la version acceptée ne remplace pas l\'ancienne');

  // ---- votes et label ----
  await non('voter sans compte', api(null, 'aimer', { id: x }), 401); await non('voter pour soi', api('ana', 'aimer', { id: x }), 403, /propre visage/); await non('voter pour un visage en attente', api('bob', 'aimer', { id: mm }), 404);
  await Promise.all([1, 2, 3].map(() => api('bob', 'aimer', { id: x }))); voir((await oui('voter deux fois', api('bob', 'aimer', { id: x }))).aime === 1, 'un vote en double est compté');
  voir((await oui('retirer son vote', api('bob', 'aimer', { id: x, oui: false }))).aime === 0, 'un vote ne se retire pas');
  let r; for (let i = 0; i < 9; i++) r = await oui('voter', api('v' + i, 'aimer', { id: x })); voir(r.aime === 9 && !r.valide, 'validé avant le seuil'); r = await oui('voter', api('v9', 'aimer', { id: x })); voir(r.aime === 10 && r.valide === 1, 'pas validé à 10 votes');
  r = await oui('retirer', api('v9', 'aimer', { id: x, oui: false })); voir(r.aime === 9 && r.valide === 1, 'le label se perd quand un vote est retiré');
  const y = await neuf('bob', sien('Autre')); await accepter(y); await oui('voter', api('ana', 'aimer', { id: y }));
  voir((await oui('baisser le seuil', api('admin', 'reglage', { cle: 'seuil', valeur: 1 }))).valides === 1 && (await publics('?v=1')).includes(y), 'baisser le seuil ne valide pas les visages qui l\'atteignent'); await oui('monter le seuil', api('admin', 'reglage', { cle: 'seuil', valeur: 50 })); voir((await publics('?v=1')).length === 3, 'le label se perd quand le seuil monte');
  for (const valeur of [0, 1.5, '3']) await non('seuil invalide', api('admin', 'reglage', { cle: 'seuil', valeur }), 400);
  for (const q of ['v0', 'v1', 'v2']) await oui('signaler', api(q, 'signaler', { id: y, motif: 'casse' })); voir(!(await publics()).includes(y), 'trois signalements ne cachent pas un visage'); await accepter(y); const ry = (await api(null, 'visage?id=' + y)).j; voir(ry.aime === 1 && ry.valide === 1, 'des signalements ont effacé les « J\'aime » ou le label');

  // ---- licences et remix ----
  const de = (o, src, plus) => ({ ...o, source: src, tags: undefined, ...plus }), prov = async (qui, v, id) => (await oui('provenance', api(qui, 'provenance', { visage: v, id }))), M = { nom: 'Mokto', auteur: 'Mokto' };
  const peu = de(B('Mokto'), M, { nom: 'Presque' }), bcp = de(B('Potiron'), M, { nom: 'Tout autre' });
  r = await prov('bob', peu); voir(r.part < .4 && !r.vente && r.mini === 'oui', 'un visage de base presque identique peut se vendre'); r = await prov('bob', bcp); voir(r.part >= .4 && r.vente, 'un remix changé d\'au moins 40 % ne peut pas se vendre, ' + JSON.stringify(r));
  const yeuxDe = n => { const v = { ...B('Mokto') }, o = B(n); for (const k in o) if (/yeux|oeil/.test(k)) v[k] = o[k]; return de(v, M, { nom: 'Yeux de ' + n }); };      // juste sous les 40 %, puis juste au-dessus
  r = await prov('bob', yeuxDe('Flocon')); voir(r.part > .35 && r.part < .4 && !r.vente, 'un remix juste sous 40 % peut se vendre, ' + JSON.stringify(r)); r = await prov('bob', yeuxDe('Ferraille')); voir(r.part >= .4 && r.part < .45 && r.vente, 'un remix juste au-dessus de 40 % ne peut pas se vendre, ' + JSON.stringify(r));
  const { id: p } = await oui('garder', api('bob', 'garder', { visage: peu })); await non('vendre un visage de base à peine changé', api('bob', 'soumettre', { id: p, regles: 3, remix: 'vente' }), 400, /40/); await non('fermer le remix d\'un visage de base', api('bob', 'soumettre', { id: p, regles: 3, remix: 'non' }), 400);
  await oui('soumettre sans vente', api('bob', 'soumettre', { id: p, regles: 3, remix: 'oui' })); await accepter(p);
  const { id: pk } = await oui('garder', api('bob', 'garder', { visage: de(B('Boulon'), { nom: base.find(b => b.tags?.includes('Pop culture')).nom, auteur: 'Mokto' }) })); await non('publier le remix d\'un personnage connu', api('bob', 'soumettre', { id: pk, regles: 3, remix: 'oui' }), 403, /connu/);
  const ferme = await neuf('ana', sien('Fermé'), { remix: 'non' }), libre = await neuf('ana', sien('Libre'), { remix: 'vente' }), sansV = await neuf('ana', sien('Sans vente'), { remix: 'oui' }); for (const i of [ferme, libre, sansV]) await accepter(i);
  const src = (id, nom) => ({ id, nom, auteur: 'un menteur' }), grand = B('Potiron');
  const rm = async (qui, v, plus, code, mot) => { const { id } = await oui('garder', api(qui, 'garder', { visage: v })); const a = api(qui, 'soumettre', { id, regles: 3, remix: 'oui', ...plus }); if (code) await non('remix de ' + v.source.nom, a, code, mot); else await oui('remix de ' + v.source.nom, a); return id; };
  await rm('bob', de(grand, src(ferme, 'Fermé')), {}, 403, /n'autorise pas/); await rm('bob', de(grand, src(2, 'Mokto')), {}, 403); await rm('bob', de(grand, src(sansV, 'Sans vente')), { remix: 'vente' }, 400, /vente/); await rm('bob', de(sien('Copie'), src(libre, 'Libre')), { remix: 'vente' }, 400, /40/);
  const re = await rm('bob', de(grand, src(libre, 'Faux nom'), { nom: 'Remix' }), { remix: 'vente' }); await accepter(re); voir(JSON.stringify((await api(null, 'visage?id=' + re)).j.visage.source) === JSON.stringify({ id: libre, nom: 'Libre', auteur: 'ana' }), 'le crédit vient du navigateur, pas de la base');
  r = await prov('v0', de(B('Boulon'), { id: re, nom: 'Remix', auteur: 'bob' })); voir(!r.vente && r.part < .4, 'un remix de remix revenu à l\'original peut se vendre');
  const pr = (await oui('garder', api('ana', 'garder', { visage: sien('Secret') }))).id, es = (await oui('garder', api('bob', 'garder', { visage: de(grand, src(pr, 'Deviné')) }))).id; voir(!JSON.stringify((await ligne('mes', 'bob', es)).visage.source).includes('Secret'), 'le nom d\'un brouillon fuit par un remix');
  await oui('fermer les remix', api('ana', 'licence', { id: libre, remix: 'non' })); await rm('bob', de(grand, src(libre, 'Libre')), {}, 403); await oui('changer de pseudo', api('ana', 'pseudo', { pseudo: 'Ana B' })); voir((await api(null, 'visage?id=' + re)).j.visage.source.auteur === 'Ana B', 'le crédit ne suit pas le pseudo');
  await oui('effacer l\'original', api('ana', 'supprimer', { id: libre })); const ap = (await api(null, 'visage?id=' + re)).j; voir(ap?.visage.source?.nom === 'Libre', 'le crédit se perd quand l\'original est effacé');
  await oui('mettre à jour un remix dont l\'original est parti', api('bob', 'garder', { id: re, visage: de(grand, undefined, { nom: 'Remix 2' }) })); await oui('soumettre', api('bob', 'soumettre', { id: re, regles: 3, remix: 'oui' })); voir((await ligne('mes-versions', 'bob', re)).visage.source?.nom === 'Libre', 'un remix peut enlever son crédit');
  const fin = (await oui('garder', api('ana', 'garder', { visage: sien('Fin') }))).id; await oui('supprimer', api('ana', 'supprimer', { id: fin })); voir((await oui('garder', api('ana', 'garder', { visage: sien('Fin') }))).id > libre, 'le numéro d\'un visage publié puis effacé resservirait');

  // l'historique et le credit d'un remix : sa premiere publication, pas ses versions, et seulement pour un remix
  const evR = i => sql(`SELECT COUNT(*) n FROM evenements WHERE type='remix' AND genre='visage' AND ref=${i}`)[0].n, lien = sql(`SELECT code FROM liens WHERE visage=${re}`)[0].code; await accepter(re, { version: true });
  voir(evR(re) === 1 && evR(x) === 0, 'historique : un remix doit compter une fois, et une création jamais'); voir((await (await fetch(U + 'v/' + lien)).text()).includes('d\'après « Libre » de Ana B'), 'la page partagée d\'un remix ne cite pas son original');
  const jumeau = await neuf('v0', sien('Du jumeau'), { remix: 'non' }); await accepter(jumeau); await oui('même pseudo', api('v0', 'pseudo', { pseudo: 'bob' })); await rm('bob', de(grand, src(jumeau, 'Du jumeau')), {}, 403, /n'autorise pas/);      // deux comptes au meme pseudo ne sont pas la meme personne

  // ---- historique et compte efface ----
  await oui('effacer son compte', api('ana', 'effacer', {})); const ev = sql("SELECT type, COUNT(*) n, COUNT(compte) c FROM evenements GROUP BY type"), de_ = t => ev.find(e => e.type === t) ?? { n: 0 };
  for (const t of ['soumission', 'publication', 'refus', 'vote', 'vote retire', 'validation']) voir(de_(t).n > 0, 'historique : rien pour « ' + t + ' »');
  voir(de_('vote').c === 0 && de_('vote').n === 12, 'historique : un vote ne doit pas dire qui a voté, et compte une fois, ' + JSON.stringify(de_('vote'))); voir(sql('SELECT COUNT(*) n FROM evenements WHERE compte=3')[0].n === 0, 'historique : un compte effacé y reste');
  voir((await api(null, 'humeurs')).code === 200 && (await api('bob', 'c-attente')).code === 200 && (await api('bob', 'h-attente')).code === 200, 'les humeurs ou les coques ne répondent plus');
  // ---- badges, flashs et profil ----
  // ---- prevenir la moderation : en local, les e-mails s'ecrivent dans le journal du serveur ----
  const mails = q => journal.split('[e-mail de modération] pour ').slice(1).filter(x => x.startsWith(q + '@')).map(x => x.split('« Notifications »')[0]), nbs = () => ['admin', 'modo'].map(q => mails(q).length - deja[q]).join(), pause = ms => new Promise(f => setTimeout(f, ms));
  const heure = async () => { const r = await fetch(U + 'cdn-cgi/handler/scheduled'); await r.text(); await pause(700); return r.ok; }, plusTard = async () => { sql("UPDATE reglages SET valeur=valeur-3600 WHERE cle='alerte_envoi'"); await heure(); };
  const deja = {}, attendre = async v => { for (let i = 0; i < 40 && nbs() !== v; i++) await pause(100); await pause(300); return nbs() === v; };
  sql("UPDATE visages SET statut='prive' WHERE statut='attente'; UPDATE humeurs SET statut='prive' WHERE statut='attente'; UPDATE coques SET statut='prive' WHERE statut='attente'; DELETE FROM versions; DELETE FROM photos; DELETE FROM signalements; DELETE FROM h_signalements; DELETE FROM c_signalements; INSERT INTO visages SELECT 900, 4, json, 'public', 1 FROM visages LIMIT 1; DELETE FROM reglages WHERE cle LIKE 'alerte%'");
  for (const q of ['admin', 'modo', 'bob']) deja[q] = mails(q).length;
  const visageAlerte = nom => ({ ...B('Mokto'), nom, peau: 'rien', yeux: B('Boulon').yeux, source: undefined, tags: undefined }), n1 = await neuf('bob', visageAlerte('Alerte 1')); voir(await attendre('1,1'), 'un visage soumis doit prévenir tout de suite l\'admin et le modérateur : ' + nbs());
  for (const q of ['admin', 'modo']) { const m = mails(q).at(-1) ?? ''; voir(/1 chose à valider/.test(m) && /- 1 visage à vérifier/.test(m) && /\/#compte\/moderation/.test(m) && !/bob|Alerte 1/.test(m) && m.split('@').length === 2, 'e-mail : ' + m); }
  await oui('signaler', api('v3', 'signaler', { id: 900, motif: 'choquant', texte: 'texte du membre' })); voir(await attendre('1,1') && await heure() && nbs() === '1,1', 'deux e-mails dans la même heure : ' + nbs());
  await plusTard(); voir(nbs() === '2,2' && /2 choses à valider/.test(mails('admin').at(-1)) && /- 1 création signalée/.test(mails('modo').at(-1)) && !/texte du membre/.test(mails('admin').at(-1)), 'une heure après, le reste part, groupé : ' + nbs());
  await plusTard(); voir(nbs() === '2,2', 'sans rien de nouveau, un e-mail repart');
  // chacun coupe les siens
  for (const q of ['admin', 'modo']) voir((await api(q, 'moi')).j.alertes === true, 'le réglage des e-mails est mal montré'); voir((await api('bob', 'moi')).j.alertes === undefined, 'un membre voit le réglage des e-mails');
  await non('un membre règle les e-mails', api('bob', 'alertes', { oui: true }), 403); await non('réglage illisible', api('modo', 'alertes', { oui: 1 }), 400);
  await oui('couper', api('modo', 'alertes', { oui: false })); await oui('signaler', api('v4', 'signaler', { id: 900, motif: 'casse' })); await plusTard(); voir(nbs() === '3,2' && (await api('modo', 'moi')).j.alertes === false && (await api('admin', 'moi')).j.alertes === true, 'le modérateur a coupé les siens, pas l\'admin : ' + nbs());
  await oui('remettre', api('modo', 'alertes', { oui: true })); await oui('couper', api('admin', 'alertes', { oui: false })); await oui('signaler', api('v5', 'signaler', { id: 900, motif: 'casse' })); await plusTard(); voir(nbs() === '3,3', 'l\'admin a coupé les siens, pas le modérateur : ' + nbs()); await oui('remettre', api('admin', 'alertes', { oui: true }));
  // un moderateur n'est pas prevenu pour ses creations ; rien a valider, rien ne part ; l'admin ne se previent pas lui-meme
  sql(`UPDATE visages SET statut='prive' WHERE id=${n1}; UPDATE visages SET statut='public' WHERE id=900; DELETE FROM signalements; INSERT INTO reglages VALUES('alerte_due',1,1)`); await plusTard(); voir(nbs() === '3,3', 'tout est traité : rien ne doit partir, ' + nbs());
  sql("INSERT INTO visages SELECT 950, 2, json, 'attente', 1 FROM visages WHERE id=900; INSERT INTO reglages VALUES('alerte_due',1,1)"); await plusTard(); voir(nbs() === '4,3', 'le modérateur est prévenu pour son propre visage : ' + nbs());
  await oui('signaler', api('admin', 'signaler', { id: 900, motif: 'casse' })); await plusTard(); voir(nbs() === '4,3' && mails('bob').length === deja.bob, 'l\'admin se prévient lui-même, ou un membre reçoit un e-mail : ' + nbs());
  // ---- les membres ----
  const mb = async (cherche, p) => (await oui('membres', api('admin', 'membres', { cherche, p }))), vise = async n => { const { id, pseudo } = (await mb(n + '@mokto.test')).membres[0]; return { id, pseudo }; };
  for (const a of ['membres', 'membre-bloquer', 'membre-supprimer']) for (const qui of ['modo', 'bob']) await non(qui + ' : ' + a, api(qui, a, { id: 4, pseudo: 'bob', oui: true }), 403);
  const tousM = await mb(''); voir(tousM.total === sql('SELECT COUNT(*) n FROM comptes')[0].n && tousM.membres.find(m => m.pseudo === 'admin').role === 'admin' && tousM.membres.find(m => m.pseudo === 'modo').role === 'moderateur', 'membres : liste ou rôles faux');
  voir((await mb('BOB')).membres.some(m => m.email === 'bob@mokto.test') && (await mb('v10@MOKTO')).total === 1 && (await mb('%')).total === 0 && !(await mb('', 1)).membres.length, 'membres : recherche ou pages fausses');
  const v10 = await vise('v10'), v11 = await vise('v11'); await non('se bloquer', api('admin', 'membre-bloquer', { ...await vise('admin'), oui: true }), 409); await non('se supprimer par la liste', api('admin', 'membre-supprimer', await vise('admin')), 409);
  await non('bloquer avec un vieux pseudo', api('admin', 'membre-bloquer', { ...v10, pseudo: 'autre', oui: true }), 409); await non('bloquer sans dire oui ou non', api('admin', 'membre-bloquer', v10), 400);
  await oui('nommer', api('admin', 'role', { email: 'v10@mokto.test', role: 'moderateur' })); const dv = await neuf('v10', sien('Du bloqué')); await accepter(dv);
  await oui('bloquer', api('admin', 'membre-bloquer', { ...v10, oui: true })); await non('un bloqué agit', api('v10', 'mes'), 401); voir((await publics('?v=0')).includes(dv), 'bloquer ne doit pas retirer les créations');
  const mv10 = (await mb('v10@')).membres[0]; voir(mv10.bloque === 1 && mv10.role === 'membre' && mv10.visages === 1, 'un modérateur bloqué garde son rôle, ' + JSON.stringify(mv10)); await non('nommer un bloqué', api('admin', 'role', { email: 'v10@mokto.test', role: 'moderateur' }), 409);
  const filtre = async (filtre, tri, cherche = '') => (await oui('filtre ' + filtre, api('admin', 'membres', { cherche, filtre, tri }))), noms = l => l.membres.map(m => m.id);
  const fb = await filtre('bloques'), fa = await filtre('auteurs', 'visages'), fs = await filtre('sans'), ft = await filtre('tous', 'anciens');
  voir(fb.total === 1 && fb.membres[0].id === v10.id && (await filtre('bloques', undefined, 'bob')).total === 0 && (await filtre('moderateurs')).membres.every(m => m.role === 'moderateur'), 'membres : filtre des bloqués ou des modérateurs faux');
  voir(fa.total + fs.total === ft.total && fs.membres.every(m => !m.visages) && fa.membres.every((m, i, l) => m.visages && (!i || l[i - 1].visages >= m.visages)), 'membres : filtre ou tri par visages faux');
  voir(noms(ft).join() === noms(await filtre('tous', 'recents')).reverse().join(), 'membres : tri par date faux'); for (const x of [{ filtre: 'toString' }, { tri: 'c.email' }, { filtre: 1 }]) await non('filtre inconnu', api('admin', 'membres', x), 400);
  const entrer = async () => api(null, 'entrer', { email: 'v10@mokto.test', code: (await oui('code', api(null, 'code', { email: 'v10@mokto.test' }))).essai });
  await non('un bloqué se connecte', entrer(), 403, /bloqué/); await oui('débloquer', api('admin', 'membre-bloquer', { ...v10, oui: false })); await oui('se connecter une fois débloqué', entrer());
  await oui('supprimer un membre', api('admin', 'membre-supprimer', v10)); voir((await mb('v10@')).total === 0 && !(await publics()).includes(dv) && (await mb('v11@')).membres[0]?.id === v11.id, 'supprimer un membre : il reste, ou un autre est parti');
  // ---- voir et retirer ses creations, motif du blocage ----
  for (const a of ['membre-creations', 'membre-retirer']) await non('un modo : ' + a, api('modo', a, { ...v11, motif: 'autre' }), 403);
  const [w1, w2, w3] = [await neuf('v11', sien('W1')), await neuf('v11', sien('W2')), (await oui('garder', api('v11', 'garder', { visage: sien('W brouillon') }))).id]; await accepter(w1); await oui('signaler', api('bob', 'signaler', { id: w1, motif: 'choquant' }));
  const idV11 = v11.id; sql(`INSERT INTO humeurs(compte,code,num,json,statut,maj) SELECT ${idV11}, 'zz' || s, n, '{"nom":"H"}', s, 1 FROM (SELECT 'public' s, NULL n UNION SELECT 'attente', NULL UNION SELECT 'prive', NULL UNION SELECT 'officielle', 50); INSERT INTO coques(compte,code,json,statut,maj) VALUES(${idV11},'zzcoque1','{}','public',1);`);
  const cr = await oui('voir ses créations', api('admin', 'membre-creations', v11)); voir(cr.visages.map(x => x.id).sort((a, b) => a - b).join() === [w1, w2].join() && cr.humeurs.length === 3 && cr.coques.length === 1, 'voir ses créations : un brouillon se voit, ou il en manque');
  await oui('voir les siennes', api('admin', 'membre-creations', await vise('admin'))); await non('retirer les siennes', api('admin', 'membre-retirer', { ...await vise('admin'), motif: 'autre' }), 409); await non('retirer sans motif', api('admin', 'membre-retirer', v11), 400, /motif/);
  voir((await mb('v11@')).membres[0].creations === 5, 'membres : nombre de créations faux'); const autres = sql(`SELECT GROUP_CONCAT(id || statut) s FROM visages WHERE compte<>${idV11}`)[0].s;
  voir((await oui('tout retirer', api('admin', 'membre-retirer', { ...v11, motif: 'autre', texte: 'spam' }))).retires === 5, 'tout retirer : mauvais nombre');
  const apresR = sql(`SELECT (SELECT GROUP_CONCAT(statut) FROM (SELECT statut FROM visages WHERE compte=${idV11} ORDER BY id)) v, (SELECT GROUP_CONCAT(statut) FROM (SELECT statut FROM humeurs WHERE compte=${idV11} ORDER BY statut)) h, (SELECT statut FROM coques WHERE compte=${idV11}) c, (SELECT COUNT(*) FROM moderations WHERE compte=1 AND motif='autre : spam') + (SELECT COUNT(*) FROM c_moderations WHERE motif='autre : spam') n, (SELECT COUNT(*) FROM signalements WHERE visage=${w1}) s, (SELECT COUNT(*) FROM evenements WHERE type='retrait' AND ref IN (${w1},${w2})) e, (SELECT COUNT(DISTINCT genre) FROM refus WHERE compte=${idV11}) r`)[0];
  voir(apresR.v === 'retire,retire,prive' && apresR.h === 'officielle,prive,retire,retire' && apresR.c === 'retire' && apresR.n === 5 && apresR.s === 0 && apresR.e === 2 && apresR.r === 3, 'tout retirer : état faux, ' + JSON.stringify(apresR));
  voir(sql(`SELECT GROUP_CONCAT(id || statut) s FROM visages WHERE compte<>${idV11}`)[0].s === autres, 'tout retirer touche les créations des autres'); voir((await ligne('mes', 'v11', w1)).retrait === 'autre : spam', 'l\'auteur ne voit pas pourquoi tout est retiré'); await non('soumettre à nouveau un visage retiré', api('v11', 'soumettre', { id: w1, regles: 3, remix: 'oui' }), 403);
  await oui('remettre', api('admin', 'moderer', { id: w1, faire: 'public' })); voir((await publics()).includes(w1), 'un visage retiré en lot ne se remet pas');
  await oui('bloquer avec un motif', api('admin', 'membre-bloquer', { ...v11, oui: true, motif: 'spam <b>' })); voir((await mb('v11@')).membres[0].motif === 'spam b', 'le motif du blocage manque'); await non('motif lu par un modo', api('modo', 'membres', {}), 403);
  await oui('débloquer', api('admin', 'membre-bloquer', { ...v11, oui: false })); await oui('bloquer sans motif', api('admin', 'membre-bloquer', { ...v11, oui: true })); voir((await mb('v11@')).membres[0].motif === null, 'un ancien motif revient');
  } else if (PARTIE === 'defi') {
  const J = 86400, n = Math.floor(Date.now() / 1000), df = async (titre, debut, fin, plus) => api('admin', 'defi', { titre, theme: 'Un thème', debut, fin, ...plus }), defis = async () => (await oui('defis', api('admin', 'defis'))), pub = async () => (await oui('défi', api(null, 'defi')));
  voir(JSON.stringify(await pub()) === '{"courant":null,"gagnant":null}', 'un défi existe déjà');
  for (const q of ['bob', 'modo']) { await non('créer un défi', api(q, 'defi', { titre: 'Pirate', theme: '', debut: n, fin: n + J }), 403); await non('voir les défis', api(q, 'defis'), 404); }
  for (const [m, x] of [['à l\'envers', [n + J, n]], ['trop long', [n, n + 93 * J]], ['déjà fini', [n - 3 * J, n - J]], ['sans date', [n, 'x']]]) await non('un défi ' + m, df('Raté', ...x), 400); await non('sans titre', df(' ', n, n + J), 400);
  const doubles = await Promise.all([1, 2, 3].map(() => df('Hiver', n - 10 * J, n + 10 * J))); voir(doubles.filter(r => r.code === 200).length === 1, 'trois défis au même moment, ' + doubles.map(r => r.code)); await non('chevauchement', df('Bis', n + 9 * J, n + 20 * J), 409); await oui('le suivant, collé au premier', df('Printemps', n + 10 * J, n + 20 * J));
  const H = (await defis()).find(d => d.titre === 'Hiver').id, P = (await defis()).find(d => d.titre === 'Printemps').id, c = (await pub()).courant; voir(c.id === H && c.visages === 0, 'défi en cours');

  // s'inscrire : a la soumission seulement
  const E = { defi: H }, [f1, f2, f3, sans, cache, moche] = await Promise.all([['ana', E], ['bob', E], ['v0', E], ['v1', {}], ['v2', E], ['v3', E]].map(([q, e], i) => neuf(q, sien('D' + i), e))); voir((await pub()).courant.visages === 0, 'un visage soumis se voit dans le défi avant la modération');
  for (const i of [f1, f2, f3, sans, cache]) await accepter(i); await oui('refuser', api('modo', 'moderer', { id: moche, faire: 'refuse', motif: 'casse' }));
  const vus = (await oui('visages du défi', api(null, 'defi-visages'))).map(v => v.id); voir((await pub()).courant.visages === 4 && vus.length === 4 && !vus.includes(sans) && !vus.includes(moche), 'visages du défi : ' + vus);
  let p = (await oui('provenance', api('v3', 'provenance', { id: moche, visage: sien('D5') }))).defi; voir(p?.inscrit === true && p.titre === 'Hiver', 'un visage refusé doit garder son inscription'); await oui('soumettre sans le défi', api('v3', 'soumettre', { id: moche, regles: 3, remix: 'oui' })); p = (await api('v3', 'provenance', { id: moche, visage: sien('D5') })).j.defi; voir(p.inscrit === false, 'on ne peut pas se désinscrire');
  await oui('modifier', api('v1', 'garder', { id: sans, visage: sien('D3 bis') })); voir((await api('v1', 'provenance', { id: sans, visage: sien('D3 bis') })).j.defi === null, 'une nouvelle version se voit proposer le défi'); await non('une nouvelle version entre dans le défi', api('v1', 'soumettre', { id: sans, regles: 3, remix: 'oui', ...E }), 400, /fini/);
  const autre = (await oui('garder', api('v4', 'garder', { visage: sien('Trop tôt') }))).id; await non('un défi pas commencé', api('v4', 'soumettre', { id: autre, regles: 3, remix: 'oui', defi: P }), 400);
  const wl = base.find(b => b.tags?.includes('Pop culture')), pop = (await oui('garder', api('v4', 'garder', { visage: { ...B('Boulon'), nom: 'Star', tags: wl.tags } }))).id; await non('un personnage connu', api('v4', 'soumettre', { id: pop, regles: 3, remix: 'non', ...E }), 400, /connu/);

  // l'interrupteur : l'admin seul. Coupe, rien ne se voit ni ne s'inscrit, et tout revient
  for (const q of ['modo', 'bob']) await non('couper les défis', api(q, 'reglage', { cle: 'defis', valeur: false }), 403); await non('une valeur inconnue', api('admin', 'reglage', { cle: 'defis', valeur: 0 }), 400);
  const nv = (await oui('garder', api('v5', 'garder', { visage: sien('Coupé') }))).id, prd = async () => (await api('v5', 'provenance', { id: nv, visage: sien('Coupé') })).j.defi; voir((await prd())?.id === H && (await api('admin', 'moi')).j.defis === true, 'les défis ne sont pas actifs au départ');
  await oui('couper', api('admin', 'reglage', { cle: 'defis', valeur: false })); voir(JSON.stringify(await pub()) === '{"courant":null,"gagnant":null}' && !(await api(null, 'defi-visages')).j.length && await prd() === null && (await api('admin', 'moi')).j.defis === false, 'les défis coupés se voient encore'); await non('s\'inscrire à un défi coupé', api('v5', 'soumettre', { id: nv, regles: 3, remix: 'oui', ...E }), 400, /fini/);
  await oui('remettre', api('admin', 'reglage', { cle: 'defis', valeur: true })); voir((await pub()).courant.visages === 4, 'couper les défis perd des inscriptions');

  // les votes : ceux d'avant le debut et d'apres la fin ne comptent pas
  const aime = (qui, id, o) => api(qui, 'aimer', { id, oui: o }); for (const [id, l] of [[f1, ['v5', 'v6', 'v7']], [f2, ['v5', 'v6', 'v7']], [f3, ['v5', 'v6']], [sans, ['v5', 'v6', 'v7', 'v8']], [cache, ['v5', 'v6', 'v7', 'v8']]]) for (const q of l) await oui('voter', aime(q, id));
  sql(`UPDATE aimes SET cree=${n - 11 * J} WHERE visage=${f3}; INSERT INTO aimes SELECT ${f3}, id, ${n - 11 * J} FROM comptes WHERE pseudo IN ('v8','v9','v10','v11');`);
  await oui('retirer de la galerie', api('v2', 'retirer', { id: cache })); voir((await pub()).gagnant === null, 'un gagnant avant la fin');
  // la fin arrive : rien ne change plus, meme si la premiere visite est un vote ou un retrait
  sql(`UPDATE defis SET fin=${n - 1} WHERE id=${H}; UPDATE aimes SET cree=${n - 5} WHERE cree>${n - J};`); await Promise.all([aime('v9', f2), aime('v5', f1, false), aime('v10', f2), api(null, 'defi')]);
  let h = (await defis()).find(d => d.id === H); voir(h.clos && !h.gagnant && h.egalite.length === 2 && h.egalite.every(e => e.votes === 3) && (await pub()).gagnant === null, 'égalité : ' + JSON.stringify(h)); voir(!JSON.stringify(h).includes('@'), 'la liste des défis montre un e-mail');
  const gele = sql(`SELECT visage, votes FROM participations WHERE defi=${H} ORDER BY visage`); voir(gele.find(g => g.visage === f3).votes === 0 && gele.find(g => g.visage === cache).votes === null, 'votes comptés : ' + JSON.stringify(gele));
  await non('un modo tranche', api('modo', 'defi-gagnant', { id: H, visage: f1 }), 403); await non('choisir un visage qui n\'est pas premier', api('admin', 'defi-gagnant', { id: H, visage: f3 }), 400); await oui('trancher', api('admin', 'defi-gagnant', { id: H, visage: f1 })); await non('trancher deux fois', api('admin', 'defi-gagnant', { id: H, visage: f2 }), 409);
  let g = (await pub()).gagnant; voir(g?.id === f1 && g.titre === 'Hiver' && g.visage.auteur === 'ana' && !JSON.stringify(g).includes('@'), 'gagnant : ' + JSON.stringify(g)?.slice(0, 80)); await oui('un défi fini se renomme, sans changer de dates', df('Hiver 1', n, n + 5 * J, { id: H })); voir((await defis()).find(d => d.id === H).fin === n - 1, 'un défi fini a rouvert');

  // un seul premier : il gagne sans personne. Et sans aucun vote, personne ne gagne
  sql(`UPDATE defis SET debut=${n - 1}, fin=${n + 5 * J} WHERE id=${P};`); const s1 = await neuf('v6', sien('Seul'), { defi: P }), s2 = await neuf('v7', sien('Second'), { defi: P }); await accepter(s1); await accepter(s2); for (const q of ['v8', 'v9']) await oui('voter', aime(q, s1)); await oui('voter', aime('v8', s2));
  sql(`UPDATE defis SET fin=${n + 1} WHERE id=${P}; UPDATE aimes SET cree=${n} WHERE visage IN (${s1},${s2});`); await new Promise(r => setTimeout(r, 1100)); g = (await pub()).gagnant; voir(g?.id === s1 && g.titre === 'Printemps', 'le premier ne gagne pas tout seul : ' + g?.id);
  await oui('retirer le gagnant', api('modo', 'moderer', { id: s1, faire: 'retire', motif: 'choquant' })); voir((await pub()).gagnant?.id === f1, 'un visage retiré reste en page d\'accueil'); await oui('effacer le gagnant', api('v6', 'effacer', {})); h = (await defis()).find(d => d.id === P); voir(h && !h.gagnant && h.egalite.length === 1 && h.egalite[0].visage === s2, 'gagnant effacé : l\'admin doit pouvoir nommer le suivant, ' + JSON.stringify(h));
  await oui('créer', df('Vide', n + 60, n + J)); const V = (await defis()).find(d => d.titre === 'Vide').id; sql(`UPDATE defis SET debut=${n - 1}, fin=${n} WHERE id=${V};`); h = (await defis()).find(d => d.id === V); voir(h.clos && !h.gagnant && !h.egalite.length, 'un défi sans vote a un gagnant');
  sql(`UPDATE defis SET fin=${n - 32 * J} WHERE id=${H};`); voir((await pub()).gagnant === null, 'un gagnant reste plus d\'un mois en page d\'accueil');
  for (const q of ['modo', 'bob']) await non('supprimer un défi', api(q, 'defi-supprimer', { id: V }), 403); await oui('supprimer', api('admin', 'defi-supprimer', { id: H })); voir(sql(`SELECT (SELECT COUNT(*) FROM participations WHERE defi=${H}) n, (SELECT statut FROM visages WHERE id=${f1}) s`)[0].s === 'public', 'supprimer un défi retire ses visages');
  } else {
  for (const v of [sien('À bob'), { ...B('Potiron'), nom: 'Remix de bob', source: { nom: 'Mokto', auteur: 'Mokto' }, tags: undefined }]) await accepter(await neuf('bob', v));
  const miens = async qui => (await oui('mes badges', api(qui, 'mes-badges'))).gagnes.map(b => b.badge + (b.palier || '')), lot = b => sql(`SELECT COUNT(*) n FROM badges WHERE ${b}`)[0].n, compte = n => NOMS.indexOf(n) + 1;
  let mb = await miens('bob'); voir(['esquisse', 'facon', 'pionnier'].every(x => mb.includes(x)) && !mb.includes('souffle'), 'bob a publié un visage et un remix : ' + mb);
  mb = await miens('v5'); voir(mb.join() === 'pionnier', 'un compte sans rien a un badge de trop : ' + mb); await non('badges sans compte', api(null, 'mes-badges'), 401);
  await Promise.all([1, 2, 3, 4].map(() => api('v5', 'badges-locaux', { badges: ['souffle', 'regarde', 'souffle', 'corps', 'adopte', 'pionnier', 'nimporte'] })));      // ce que le navigateur avait garde, envoye plusieurs fois
  mb = await miens('v5'); voir(mb.length === 3 && mb.includes('souffle') && mb.includes('regarde'), 'récupérer ses badges locaux : ' + mb); voir(lot(`compte=${compte('v5')}`) === 3 && sql(`SELECT COUNT(*) n FROM evenements WHERE type='badge' AND compte=${compte('v5')}`)[0].n === 3, 'un badge ou son historique est en double');
  // les confettis sur la carte : chaque badge attend les siens, et ceux d'un compte ne touchent pas un autre
  const aFeter = async q => (await oui('mes badges', api(q, 'mes-badges'))).gagnes.filter(b => !b.fete).length, deBob = await aFeter('bob'); voir(await aFeter('v5') === 3 && deBob > 0, 'un badge neuf doit attendre ses confettis');
  await non('fêter sans compte', api(null, 'badges-fetes', {}), 401); await oui('fêter', api('v5', 'badges-fetes', {})); voir(await aFeter('v5') === 0 && await aFeter('bob') === deBob && (await miens('v5')).length === 3, 'fêter ses badges');
  await oui('encore', api('v5', 'badges-locaux', { badges: ['souffle'] })); voir(await aFeter('v5') === 0, 'un badge est fêté deux fois');
  await non('récupérer sans compte', api(null, 'badges-locaux', { badges: ['souffle'] }), 401);

  const cible = await neuf('bob', sien('Adopté')); await accepter(cible); const prive = (await oui('garder', api('bob', 'garder', { visage: sien('Pas publié') }))).id, flashs = id => sql(`SELECT COUNT(*) n FROM flashs WHERE visage=${id}`)[0].n;
  await non('flash sans compte', api(null, 'flash', { visages: [cible] }), 401); await oui('flash de l\'auteur', api('bob', 'flash', { visages: [cible] })); voir(flashs(cible) === 0 && (await miens('bob')).includes('souffle'), 'le flash de l\'auteur est compté, ou ne donne pas Premier souffle');
  await Promise.all([1, 2, 3].map(() => api('v0', 'flash', { visages: [cible, cible, prive, 999999, 'x', -1] }))); voir(flashs(cible) === 1 && flashs(prive) === 0, 'un flash doit compter une fois par compte, et pour un visage publié');
  for (let i = 1; i < 9; i++) await oui('flash', api('v' + i, 'flash', { visages: [cible] })); mb = await oui('mes badges', api('bob', 'mes-badges')); voir(mb.avancee.adopte === 9 && !mb.gagnes.some(b => b.badge === 'adopte'), 'Adopté avant 10 comptes, ' + JSON.stringify(mb.avancee));
  await oui('flash', api('v9', 'flash', { visages: [cible] })); voir(lot(`compte=${compte('bob')} AND badge='adopte' AND palier=1`) === 1, 'Adopté ne vient pas au dixième compte, sans que l\'auteur revienne'); await oui('flash', api('v10', 'flash', { visages: [cible] })); voir(lot(`compte=${compte('bob')} AND badge='adopte'`) === 1, 'Adopté en double');
  sql(`INSERT INTO comptes(id,email,pseudo,cree) WITH RECURSIVE n(i) AS (SELECT 1000 UNION ALL SELECT i+1 FROM n WHERE i<1088) SELECT i, 'f'||i||'@mokto.test', 'f', 1 FROM n; INSERT INTO flashs SELECT ${cible}, id, 1 FROM comptes WHERE id>=1000;`);
  mb = await miens('bob'); voir(mb.includes('adopte2') && !mb.includes('adopte3'), '100 comptes donnent l\'argent, pas l\'or : ' + mb);
  const gens = sql("SELECT COUNT(*) n FROM evenements WHERE type='flash' AND compte IS NOT NULL")[0].n; voir(gens === 0, 'l\'historique dit qui a mis un visage sur sa carte');

  const arc = (codes, base) => { const v = sien('Arc'), m = { tpl: 'Rond', reglages: {} }; if (base) v.yeux[0].modele = base; v.yeux[0].humeurs = Object.fromEntries(codes.map(c => [c, m])); return v; }, quatre = ['content', 'fache', 'surpris', 'dodo'];
  const p3 = await neuf('v1', arc(quatre.slice(1))); await accepter(p3); voir((await oui('mes badges', api('v1', 'mes-badges'))).avancee.palette === 3 && !(await miens('v1')).includes('palette'), 'Palette complète avec 3 humeurs sur 4');
  const pareil = await neuf('v2', arc(quatre, { tpl: 'Rond', reglages: {} })); await accepter(pareil); voir(!(await miens('v2')).includes('palette'), 'Palette complète avec les mêmes yeux partout');
  const p4 = await neuf('v3', arc(quatre)); voir(!(await miens('v3')).includes('palette'), 'Palette complète avant la publication'); await accepter(p4); voir((await miens('v3')).includes('palette'), 'Palette complète ne vient pas');
  const hu = await oui('garder une humeur', api('v4', 'h-garder', { humeur: { nom: 'Rêveur', haut: 20 } })); await oui('soumettre', api('v4', 'h-soumettre', { id: hu.id, regles: 3, accord: true })); voir(!(await miens('v4')).includes('canonise'), 'Canonisé trop tôt'); await oui('rendre officielle', api('admin', 'h-fusionner', { id: hu.id, code: 'reveur' })); voir(lot(`compte=${compte('v4')} AND badge='canonise'`) === 1, 'Canonisé ne vient pas');
  voir((await miens('v3')).includes('palette'), 'une nouvelle humeur officielle fait perdre Palette complète');

  // la photo : un JPEG sans bloc EXIF, vue par la moderation seulement, effacee une fois jugee
  const jpeg = (...blocs) => Buffer.concat([Buffer.from([0xFF, 0xD8, 0xFF, 0xE0, 0, 4, 1, 1]), ...blocs.map(x => Buffer.from(x)), Buffer.from([0xFF, 0xDA, 0, 2, 9, 9, 9, 0xFF, 0xD9])]).toString('base64');
  for (const [m, image] of [['avec EXIF', jpeg([0xFF, 0xE1, 0, 4, 69, 120])], ['avec un commentaire', jpeg([0xFF, 0xFE, 0, 4, 1, 1])], ['qui n\'en est pas une', Buffer.from('<script>').toString('base64')], ['vide', ''], ['trop lourde', 'A'.repeat(400004)]]) await non('photo ' + m, api('v6', 'photo', { image }), 400);
  await oui('photo', api('v6', 'photo', { image: jpeg() })); await non('un membre voit les photos', api('bob', 'photos'), 404); let ph = (await oui('photos', api('modo', 'photos')))[0]; voir(ph.pseudo === 'v6' && !('compte' in ph) && !JSON.stringify(ph).includes('@'), 'photo : ' + Object.keys(ph));
  await non('un membre accepte une photo', api('bob', 'photo-moderer', { id: ph.id, oui: true }), 403); await non('refuser sans motif', api('modo', 'photo-moderer', { id: ph.id }), 400, /motif/); await oui('refuser', api('modo', 'photo-moderer', { id: ph.id, motif: 'floue' }));
  voir((await oui('mes badges', api('v6', 'mes-badges'))).photo.motif === 'floue' && !(await miens('v6')).includes('corps'), 'le motif du refus de la photo ne se voit pas'); await oui('nouvelle photo', api('v6', 'photo', { image: jpeg() })); await non('accepter une photo remplacée', api('modo', 'photo-moderer', { id: ph.id, oui: true }), 409);
  ph = (await api('modo', 'photos')).j[0]; await oui('accepter', api('modo', 'photo-moderer', { id: ph.id, oui: true })); voir((await miens('v6')).includes('corps') && sql('SELECT COUNT(image) n FROM photos')[0].n === 0, 'Il a un corps ne vient pas, ou l\'image reste');
  await oui('photo du modo', api('modo', 'photo', { image: jpeg() })); const pm = (await api('admin', 'photos')).j[0]; await non('un modo juge sa propre photo', api('modo', 'photo-moderer', { id: pm.id, oui: true }), 409); await oui('retirer sa photo', api('modo', 'photo-retirer', {})); voir(sql("SELECT COUNT(*) n FROM photos WHERE statut='attente'")[0].n === 0, 'une photo retirée reste');

  // enlever un badge : l'admin seul, et il ne revient pas
  for (const q of ['bob', 'modo']) await non('enlever un badge', api(q, 'badge-enlever', { id: compte('bob'), badge: 'adopte', palier: 1 }), 403); await non('chercher les badges', api('modo', 'badges-de?pseudo=bob'), 404);
  const bd = (await oui('chercher', api('admin', 'badges-de?pseudo=BOB')))[0]; voir(bd.compte === compte('bob') && !JSON.stringify(bd).includes('@'), 'badges-de'); await oui('enlever', api('admin', 'badge-enlever', { id: bd.compte, badge: 'adopte', palier: 1 })); voir(!(await miens('bob')).includes('adopte1') && !(await miens('bob')).includes('adopte1'), 'un badge enlevé revient tout seul');
  await oui('rendre', api('admin', 'badge-enlever', { id: bd.compte, badge: 'adopte', palier: 1, rendre: true })); voir((await miens('bob')).includes('adopte1'), 'un badge rendu ne revient pas');

  // Pionnier : la date de fin de la beta
  const entrer = async m => { const c = (await oui('code', api(null, 'code', { email: m }))).essai; await oui('entrer', api(null, 'entrer', { email: m, code: c })); return sql(`SELECT (SELECT COUNT(*) FROM badges WHERE compte=c.id AND badge='pionnier') n FROM comptes c WHERE email='${m}'`)[0].n; };
  voir(await entrer('tot@mokto.test') === 1, 'un compte créé pendant la bêta n\'est pas Pionnier'); await non('un modo règle la bêta', api('modo', 'reglage', { cle: 'fin_beta', valeur: null }), 403); await non('date invalide', api('admin', 'reglage', { cle: 'fin_beta', valeur: 12 }), 400);
  const hier = Math.floor(Date.now() / 1000) - 86400; await oui('finir la bêta', api('admin', 'reglage', { cle: 'fin_beta', valeur: hier })); voir(await entrer('tard@mokto.test') === 0, 'un compte créé après la bêta est Pionnier'); voir(lot("badge='pionnier'") === sql('SELECT COUNT(*) n FROM comptes')[0].n - 1, 'avancer la date enlève des Pionniers, ou en oublie');
  await oui('repousser la date', api('admin', 'reglage', { cle: 'fin_beta', valeur: hier + 2 * 86400 })); voir(await entrer('tard@mokto.test') === 1, 'repousser la date ne donne pas Pionnier'); voir((await api('bob', 'moi')).j.finBeta === undefined, 'la date de fin se voit sans être admin');

  // le profil : cache tant que le compte n'a pas repondu, et quand il le demande
  voir((await api('bob', 'moi')).j.profil === null && !(await api(null, 'visage?id=' + cible)).j.profil, 'un profil est visible sans accord'); await non('profil sans réponse claire', api('bob', 'profil', { public: 1 }), 400);
  const ad = (await oui('montrer son profil', api('bob', 'profil', { public: true }))).adresse, pf = await oui('profil', api(null, 'profil?a=' + ad)), pv = (await oui('visages du profil', api(null, 'profil-visages?a=' + ad)));
  voir(pf.pseudo === 'bob' && pf.visages === pv.length && pv.every(v => v.statut === 'public') && pf.flashs === 100 && pf.badges.some(b => b.badge === 'adopte' && b.palier === 2), 'profil : ' + JSON.stringify(pf) + pv.length); voir(!/@|"id"|"compte"|email/.test(JSON.stringify(pf)) && !JSON.stringify(pv).includes('@'), 'le profil montre trop de choses');
  voir((await api(null, 'visage?id=' + cible)).j.profil === ad, 'la fiche ne mène pas au profil'); voir((await oui('cacher', api('bob', 'profil', { public: false }))).adresse === ad, 'l\'adresse du profil change');
  const cache = await api(null, 'profil?a=' + ad), rien = await api(null, 'profil?a=zzzzzzzz'); voir(cache.code === 404 && JSON.stringify(cache) === JSON.stringify(rien), 'un profil caché se distingue d\'un profil inconnu'); for (const q of ['modo', 'v0', null]) { await non('profil caché', api(q, 'profil?a=' + ad), 404); await non('visages d\'un profil caché', api(q, 'profil-visages?a=' + ad), 404); }
  const cv = (await api(null, 'visage?id=' + cible)).j; voir(cv.visage.auteur === 'bob' && !cv.profil, 'un profil caché : ses visages restent, avec son pseudo, sans lien'); sql(null, 'schema.sql'); voir((await api(null, 'profil?a=' + ad)).code === 404, 'une mise en ligne rouvre un profil');
  await oui('effacer son compte', api('v0', 'effacer', {})); voir(flashs(cible) === 99 && sql(`SELECT (SELECT COUNT(*) FROM badges WHERE compte=${compte('v0')}) + (SELECT COUNT(*) FROM evenements WHERE compte=${compte('v0')}) n`)[0].n === 0, 'un compte effacé laisse des flashs, des badges ou un historique');
  }
} catch (e) { soucis.push(e.stack); } finally { if (serveur) { const f = new Promise(ok => serveur.on('exit', ok)); serveur.kill(); await Promise.race([f, new Promise(r => setTimeout(r, 5000))]); } try { rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch { /* Windows garde parfois un fichier ouvert */ } }
if (soucis.length) { console.error('Ratés, ' + PARTIE + ' :\n- ' + soucis.join('\n- ')); process.exit(1); } console.log(`Essais du serveur, ${PARTIE} : ${nb} contrôles, tout passe.`); process.exit(0);

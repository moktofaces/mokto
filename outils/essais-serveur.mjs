// Le serveur pour de vrai (wrangler dev), sur une base neuve et jetable : galerie, votes, droits, remix. npm run essais. Ne touche ni a la base locale, ni a celle en ligne.
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('..', import.meta.url)));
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
  sql(null, 'schema.sql'); sql('DELETE FROM aimes WHERE visage=3'); sql(null, 'schema.sql');
  const etat = sql('SELECT (SELECT COUNT(*) FROM visages) n, (SELECT GROUP_CONCAT(statut) FROM (SELECT statut FROM visages ORDER BY id)) s, (SELECT COUNT(*) FROM aimes WHERE visage=2) a2, (SELECT COUNT(*) FROM aimes WHERE visage=3) a3, (SELECT GROUP_CONCAT(visage) FROM valides) v, (SELECT COUNT(*) FROM votes) anciens')[0];
  voir(etat.n === 5 && etat.s === 'prive,public,public,refuse,retire', 'reprise : un visage ou son statut a changé, ' + JSON.stringify(etat));
  voir(etat.a2 === 12 && etat.v === '2' && etat.anciens === 14, 'reprise : 12 « pour » doivent donner 12 « J\'aime » et le label');
  voir(etat.a3 === 0, 'reprise : elle ne doit se faire qu\'une fois, sinon un « J\'aime » retiré revient');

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

  // ---- historique et compte efface ----
  await oui('effacer son compte', api('ana', 'effacer', {})); const ev = sql("SELECT type, COUNT(*) n, COUNT(compte) c FROM evenements GROUP BY type"), de_ = t => ev.find(e => e.type === t) ?? { n: 0 };
  for (const t of ['soumission', 'publication', 'refus', 'vote', 'vote retire', 'validation']) voir(de_(t).n > 0, 'historique : rien pour « ' + t + ' »');
  voir(de_('vote').c === 0 && de_('vote').n === 12, 'historique : un vote ne doit pas dire qui a voté, et compte une fois, ' + JSON.stringify(de_('vote'))); voir(sql('SELECT COUNT(*) n FROM evenements WHERE compte=3')[0].n === 0, 'historique : un compte effacé y reste');
  voir((await api(null, 'humeurs')).code === 200 && (await api('bob', 'c-attente')).code === 200 && (await api('bob', 'h-attente')).code === 200, 'les humeurs ou les coques ne répondent plus');
} catch (e) { soucis.push(e.stack); } finally { if (serveur) { const f = new Promise(ok => serveur.on('exit', ok)); serveur.kill(); await Promise.race([f, new Promise(r => setTimeout(r, 5000))]); } try { rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch { /* Windows garde parfois un fichier ouvert */ } }
if (soucis.length) { console.error('Ratés :\n- ' + soucis.join('\n- ')); process.exit(1); } console.log(`Essais du serveur : ${nb} contrôles, tout passe.`); process.exit(0);

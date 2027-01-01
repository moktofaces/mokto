// Contrôles avant de publier : npm run verifier, ou npm run verifier -- v0.3.0 pour une étiquette. Ne modifie rien.
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { gunzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { moteurCarte } from './moteur-carte.mjs';
import { essais, lireCsv } from './essais.mjs';
import { lireTable, TABLE, TAILLE_TABLE } from '../public/carte-memoire.js';
process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const texte = f => readFileSync(f, 'utf8').replace(/\r/g, ''), soucis = [], voir = (ok, m) => { if (!ok) soucis.push(m); };
const version = texte('VERSION').trim(), etiquette = process.argv[2];

if (etiquette) voir(etiquette === 'v' + version, `l'étiquette ${etiquette} ne correspond pas à VERSION (${version})`);
voir(JSON.parse(texte('package.json')).version === version, 'package.json et VERSION donnent deux versions différentes');
voir(texte('CHANGELOG.md').includes('\n## ' + version), `CHANGELOG.md ne parle pas de la ${version}`);

// La carte et le site doivent avoir le même moteur.
voir(texte('sources-firmware/moteur.h') === texte('moteur/src/MoktoFaces.h'), 'moteur.h et MoktoFaces.h diffèrent : npm run firmware -- tout');
const octets = texte('sources-firmware/moteur_js.h').match(/MOTEUR_JS\[\] PROGMEM = \{([\d,]+)\}/);
voir(octets && gunzipSync(Buffer.from(octets[1].split(',').map(Number))).toString('utf8') === moteurCarte(), 'moteur_js.h ne correspond plus à moteur.js ou à public/yeux/ : npm run firmware -- tout');
for (const p of ['esp32', 'esp32s3', 'esp32c3', 'esp32c6']) voir(readFileSync(`public/firmware/${p}.bin`).includes(version + '+'), `${p}.bin n'est pas compilé en ${version} : npm run firmware -- tout`);

// Le découpage de la mémoire : partitions.csv, le site, les firmwares et la taille des programmes doivent concorder.
const csv = lireCsv(texte('sources-firmware/partitions.csv')), place = csv.find(x => x.nom === 'app0')?.taille, nb = (f, r) => Number(texte(f).match(r)?.[1]);
voir(csv.filter(x => x.type === 0).length === 2 && csv.filter(x => x.type === 0).every(x => x.taille === place), 'partitions.csv : il faut deux emplacements de programme de même taille');
voir(nb('outils/firmware.mjs', /PLACE_APP = (0x[0-9A-Fa-f]+)/) === place, 'PLACE_APP (outils/firmware.mjs) ne correspond pas à partitions.csv');
voir(nb('public/moteur.js', /PLACE = (0x[0-9A-Fa-f]+)/) === csv.find(x => x.nom === 'visages')?.taille, 'PLACE (public/moteur.js) ne correspond pas à partitions.csv');
voir(!/0x(210000|310000|F8000|78000)\b/i.test(texte('public/app.js')), 'app.js ne doit pas connaître d\'adresse : elles viennent de la table de la carte (carte-memoire.js)');
const marges = [];
for (const p of ['esp32', 'esp32s3', 'esp32c3', 'esp32c6']) {
  const a = new Uint8Array(readFileSync(`public/firmware/${p}.bin`)), t = a.subarray(TABLE, TABLE + TAILLE_TABLE), taille = a.length - 0x10000;
  voir(JSON.stringify(lireTable(t)) === JSON.stringify(csv), `${p}.bin n'a pas le découpage de partitions.csv : npm run firmware -- tout`);
  voir(taille <= place, `${p}.bin : programme trop gros, ${taille} octets sur ${place}`); marges.push(`${p} ${taille} octets, reste ${place - taille}`);
  // otadata : un envoi complet par USB doit toujours redémarrer sur app0. Premier secteur : numéro 1, sans état, avec sa somme ; second : plus petit, donc ignoré.
  const o = new DataView(a.buffer, a.byteOffset + 0xE000, 0x2000), somme = s => { let c = 0; for (let i = 0; i < 4; i++) { c ^= o.getUint8(s + i); for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ c >>> 1 : c >>> 1; } return ~c >>> 0; }, valable = s => ![0, 0xFFFFFFFF].includes(o.getUint32(s, true)) && o.getUint32(s + 28, true) === somme(s);
  voir(o.getUint32(0, true) === 1 && o.getUint32(24, true) === 0xFFFFFFFF && valable(0) && !valable(4096), `${p}.bin ne redémarre pas sur app0`);
}
// Toute route passe par la porte ; un contenu brut est lu avant elle, il lui faut donc garde<...>.
const ino = texte('sources-firmware/mokto.ino'), porte = ino.indexOf('web.addMiddleware(porte)');
voir(porte > 0 && porte < ino.indexOf('web.begin()'), 'mokto.ino : la porte (web.addMiddleware(porte)) manque');
for (const [l] of ino.matchAll(/web\.on\([^\n]*/g)) for (const m of l.split('web.on(').slice(1)) voir(!/^"[^"]+", HTTP_\w+, \w+, (?!garde<)/.test(m), 'mokto.ino : contenu brut reçu sans garde<...> : web.on(' + m.slice(0, 60));
voir(!/web\.(onFileUpload|addHandler|serveStatic|removeMiddleware)\b/.test(ino), 'mokto.ino : une route contourne la porte');
const sansCarte = essais(); soucis.push(...sansCarte.soucis);

// Les langues : chaque traduction garde les valeurs {} et les balises <1> du francais, et chaque langue proposee a son fichier et son e-mail.
for (const l of Object.keys(new Function('return ' + texte('public/langue.js').match(/LANGUES = (\{.*?\})/)[1])())) {
  voir(new RegExp('^  ' + l + ': c => ', 'm').test(texte('serveur/index.js')), `serveur/index.js : pas d'e-mail de connexion en « ${l} »`); if (l === 'fr') continue;
  let m = {}; new Function('Langue', texte(`public/langues/${l}.js`))({ charger: x => { m = x; } }); const trous = s => (s.match(/<\/?\d+\/?>|\{\}/g) ?? []).sort().join();
  for (const [k, v] of Object.entries(m)) voir(v && trous(k) === trous(v), `langues/${l}.js : « ${k.slice(0, 60)} » n'a pas les mêmes {} ou <1> que sa traduction`);
  voir(Object.keys(m).length > 1000, `langues/${l}.js est presque vide`); voir(texte('public/sw.js').includes(`'langues/${l}.js'`), `sw.js ne garde pas langues/${l}.js`);
}

// Les styles de bouche : autant de noms que de formes, et la même borne partout. Une borne oubliée ferait refuser un visage par le serveur.
{
  const nbS = nb('public/moteur.js', /STYLES = (\d+)/), noms = f => texte(f).match(/const (?:STYLES_B|BOUCHES) = (\[[\s\S]*?\]);/)?.[1], app = new Function('return ' + noms('public/app.js'))(), rec = new Function('return ' + noms('public/recette.js'))();
  voir(nb('sources-firmware/moteur.h', /int STYLES = (\d+)/) === nbS, 'STYLES : moteur.h et moteur.js ne connaissent pas le même nombre de bouches');
  voir(nb('serveur/index.js', /style: n\(m\.style, 0, (\d+)\)/) === nbS - 1, 'serveur/index.js n\'accepte pas les mêmes bouches que moteur.js');
  voir(app.length === nbS && JSON.stringify(app.map(b => b[0])) === JSON.stringify(rec), 'STYLES_B (app.js) et BOUCHES (recette.js) doivent nommer les mêmes bouches, dans l\'ordre de moteur.js');
  const POILS = [...(texte('sources-firmware/moteur.h').match(/uint32_t POILS = ([^;]+)/)?.[1] ?? '').matchAll(/<< (\d+)/g)].map(m => m[1]).join(), POIL = texte('public/moteur.js').match(/POIL = \[([\d, ]+)\]/)?.[1].replace(/ /g, '');
  voir(POILS && POILS === POIL, 'POIL (moteur.js) et POILS (moteur.h) diffèrent');
}

// Les coques : même liste dans le moteur, la recette, l'atelier 3D et la borne du serveur, et chaque forme de l'atelier existe.
{
  const lis = (f, r) => { const m = texte(f).match(r)?.[1]; return m ? new Function('return ' + m)() : []; }, K = lis('public/moteur.js', /const COQUES = (\[.*?\]);/), A = lis('public/coques/editeur.js', /const FORMES = (\[.*?\]),/);
  voir(K.length > 0 && JSON.stringify(K) === JSON.stringify(lis('public/recette.js', /F\.COQUES \?\? (\[.*?\]);/)), 'COQUES (moteur.js) et la liste de recette.js doivent nommer les mêmes coques, dans le même ordre');
  voir(nb('serveur/index.js', /coque: \{ type: n\(k\.type \?\? 0, 0, (\d+)\)/) === K.length - 1, 'serveur/index.js n\'accepte pas les mêmes coques que moteur.js');
  const E = lis('public/coques/editeur.js', /const ECRANS = (\{[\s\S]*?\});/), B = lis('public/coques/editeur.js', /const MESURES = (\{.*?\});\n/), R = lis('serveur/coques.js', /const MATERIEL = (\{.*?\});\n/);
  voir(Object.keys(E).length > 0 && JSON.stringify(Object.keys(E)) === JSON.stringify(R.ecran?.[0]), 'ECRANS (editeur.js) et MATERIEL (serveur/coques.js) ne connaissent pas les mêmes écrans');
  voir(Object.entries(B.ecran ?? {}).length > 0 && Object.entries(B.ecran).every(([k, [, a, b]]) => JSON.stringify(R.ecran?.[1]?.[k]) === JSON.stringify([a, b])) && Object.values(E).every(([, m]) => Object.entries(m).every(([k, v]) => v >= B.ecran?.[k]?.[1] && v <= B.ecran[k][2])), 'les bornes des mesures d\'écran diffèrent entre l\'atelier et le serveur');
  voir(A.length === K.length && A.every(f => texte('public/coques/personnages.js').includes(`\n  ${f}: () =>`)), 'FORMES (editeur.js) : il faut une forme de personnages.js par coque, dans l\'ordre de moteur.js');
}

const js = ['demarrer.mjs', 'serveur/index.js', 'serveur/ressemblance.js', 'serveur/remix.js', 'serveur/badges.js', 'serveur/defi.js', 'serveur/alertes.js', 'serveur/partage.js', ...['public', 'public/yeux', 'public/coques', 'public/lecteur', 'outils'].flatMap(d => readdirSync(d).filter(f => /\.m?js$/.test(f)).map(f => d + '/' + f))];
for (const f of js) voir(!spawnSync(process.execPath, ['--check', f]).status, 'erreur de syntaxe dans ' + f);
JSON.parse(texte('public/galerie/base.json'));

// Chaque template d'yeux doit se dessiner avec tous ses réglages extrêmes, et tenir sur la carte : 16 calques par œil, 256 arêtes pour deux yeux.
const { MODELES, Calques, CarteYeux } = new Function(['calques', 'carte', 'modeles'].map(f => texte(`public/yeux/${f}.js`)).join('\n') + '\nreturn { MODELES, Calques, CarteYeux };')();
voir(new Set(MODELES.map(t => t.nom)).size === MODELES.length, 'modeles.js : deux templates ont le même nom');
for (const t of MODELES) {
  const choix = t.params.filter(p => p.type === 'choix').reduce((l, p) => l.flatMap(r => p.options.map(o => ({ ...r, [p.id]: o }))), [{}]);
  for (const c of choix) for (const bout of [null, 'min', 'max']) {
    const r = { ...c }; if (bout) for (const p of t.params) if (p.type === 'nombre') r[p.id] = p[bout]; else if (p.type === 'oui') r[p.id] = bout === 'max';
    try { const M = Calques.preparer(Calques.resoudre(t, r, '#808080').modele); voir(CarteYeux.aretes(M) * 2 <= CarteYeux.MAXARETES, `yeux « ${t.nom} » : trop d'arêtes pour la carte, avec ${JSON.stringify(r)}`); } catch (e) { soucis.push(`yeux « ${t.nom} », avec ${JSON.stringify(r)} : ${e.message}`); }
  }
}

// les regles de publication : la meme version partout, et un texte change demande une nouvelle version (les anciennes empreintes restent ici)
{
  const TEXTES = { 1: '40cc02ed290cc76914b80e808a6832da7afc5333b264aae3a5ecfff7fa7e17e5', 2: 'e7e0a65d075476b7314fbf7e74f07b2c1ba02ab16ae62aeec21ae32ee03c5b97', 3: '6e2b4b98867cfdc42780eaa56881d3508798d3a1632479d108488169c673e99d' }, h = texte('public/index.html'), t = h.match(/<div id="regles">[\s\S]*?(?=<\/div>)/)?.[0] ?? '', v = +h.match(/Règles de publication \(version (\d+)\)/)?.[1];
  for (const f of ['public/app.js', 'serveur/index.js']) voir(+texte(f).match(/const REGLES = (\d+);/)?.[1] === v, `${f} : REGLES n'est pas la version ${v} d'index.html`);
  voir(createHash('sha256').update(t).digest('hex') === TEXTES[v], 'règles de publication : le texte a changé, il faut une nouvelle version (index.html, app.js, serveur/index.js, verifier.mjs)');
}
// les pages publiques : chaque personnage original et chaque modele d'yeux a son texte, un titre et une description de bonne taille, et des liens qui menent quelque part
try {
  const { VISAGES, YEUX, simple } = await import('./textes.mjs'), noms = JSON.parse(texte('public/galerie/base.json')).filter(d => !(d.tags ?? []).includes('Pop culture')).map(d => d.nom), titres = new Set();
  for (const n of noms) voir(VISAGES[n], `textes.mjs : ${n} n'a pas de description`); for (const n of ['Classique', ...MODELES.map(t => t.nom)]) voir(YEUX[n], `textes.mjs : les yeux ${n} n'ont pas de description`);
  const { existsSync } = await import('node:fs'), pages = ['/', '/lecteur/', '/coques/', '/visages/', '/yeux/', '/guide/', '/integrer/', '/en/', ...noms.map(n => `/visages/${simple(n)}/`), ...Object.keys(YEUX).map(n => `/yeux/${simple(n)}/`)], plan = texte('public/sitemap.xml');
  for (const p of pages) {
    const h = texte(`public${p}index.html`), t = h.match(/<title>(.*?)<\/title>/)?.[1] ?? '', d = h.match(/<meta name="description" content="([^"]*)"/)?.[1].replace(/&#\d+;/g, "'") ?? '';
    voir(t.length > 15 && t.length < 90 && !titres.has(t), `${p} : titre absent, trop long ou en double`); titres.add(t); voir(d.length > 40 && d.length < 175, `${p} : description de ${d.length} caractères`); voir(h.includes(`rel="canonical" href="https://moktofaces.com${p}"`), `${p} : adresse canonique`); voir(plan.includes(`<loc>https://moktofaces.com${p}</loc>`), `${p} : absente de sitemap.xml`);
    for (const [, l] of p === '/' || p === '/coques/' || p === '/lecteur/' ? [] : h.matchAll(/(?:href|src)="(\/[^"#?]*)["#?]/g)) if (!l.startsWith('/v/')) voir(existsSync('public' + l + (l.endsWith('/') ? 'index.html' : '')), `${p} : lien cassé vers ${l}`);
    for (const [, j] of h.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)) JSON.parse(j);
  }
} catch (e) { soucis.push('pages publiques : ' + e.message); }
// le lecteur : le fichier genere marche sans page autour de lui, et la page hors ligne a tout ce qu'il lui faut
try {
  let vu = null; const g = { HTMLElement: class {}, customElements: { get: () => null, define: (n, c) => { vu = [n, c]; } } }; new Function('globalThis', ...Object.keys(g), texte('public/lecteur/mokto-lecteur.js'))(g, ...Object.values(g));
  voir(vu?.[0] === 'mokto-visage' && g.MoktoLecteur?.ETATS.includes('ecoute'), 'lecteur : <mokto-visage> n\'est pas défini'); voir(g.MoktoLecteur?.formes('Bonjour, ça va ?').length > 5, 'lecteur : un texte ne donne pas de formes de bouche');
} catch (e) { soucis.push('lecteur : ' + e.message + ' (lance « node outils/apercu.mjs »)'); }
for (const f of ['lecteur/', 'lecteur/page.js', 'lecteur/mokto-lecteur.js']) voir(texte('public/sw.js').includes(`'${f}'`), `sw.js : ${f} manque hors ligne`);

if (soucis.length) { console.error('À corriger avant de publier :\n- ' + soucis.join('\n- ')); process.exit(1); }
console.log(`Mokto ${version} : tout est cohérent (${js.length} scripts, 4 firmwares).\nProgrammes : ${marges.join(' ; ')}.` + (sansCarte.carte ? '' : '\nPas de compilateur C++ ici : les contrôles de la carte (controles.h) ne sont pas essayés.'));

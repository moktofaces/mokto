// Contrôles avant de publier : npm run verifier, ou npm run verifier -- v0.3.0 pour une étiquette. Ne modifie rien.
import { readFileSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { gunzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { moteurCarte } from './moteur-carte.mjs';
import { chargerRecette } from './ia.mjs';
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

// Le guide pour les IA suit le site, et ses exemples passent sans remarque.
const Recette = chargerRecette();
voir(texte('docs/recette-ia.md') === Recette.consignes(), 'docs/recette-ia.md ne correspond plus au site : npm run ia');
for (const [, r] of Recette.EXEMPLES()) try { const { notes } = Recette.lire('Voici :\n```json\n' + JSON.stringify(r) + '\n```'); voir(!notes.length, `guide IA, exemple ${r.nom} : ${notes.join(' ')}`); } catch (e) { voir(false, `guide IA, exemple ${r.nom} : ${e.message}`); }

const js = ['demarrer.mjs', 'serveur/index.js', 'serveur/ressemblance.js', 'serveur/partage.js', ...['public', 'public/yeux', 'public/coques', 'outils'].flatMap(d => readdirSync(d).filter(f => /\.m?js$/.test(f)).map(f => d + '/' + f))];
for (const f of js) voir(!spawnSync(process.execPath, ['--check', f]).status, 'erreur de syntaxe dans ' + f);
JSON.parse(texte('public/galerie/base.json'));

if (soucis.length) { console.error('À corriger avant de publier :\n- ' + soucis.join('\n- ')); process.exit(1); }
console.log(`Mokto ${version} : tout est cohérent (${js.length} scripts, 4 firmwares).`);

// Rassemble le moteur du site pour que le serveur dessine les images de partage (serveur/partage.js).
// Lance tout seul par wrangler avant "npm start" et la publication (wrangler.jsonc, "build"). Le resultat n'est pas dans git.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('..', import.meta.url)));
// seulement si le contenu change : demarrer.mjs surveille public/, et reecrire un fichier identique relancerait le serveur local en boucle
const ecrire = (f, s) => { if (!existsSync(f) || readFileSync(f, 'utf8') !== s) writeFileSync(f, s); };
const sources = ['moteur.js', 'yeux/calques.js', 'yeux/carte.js', 'yeux/modeles.js', 'yeux/dessin.js', 'yeux/pont.js'].map(f => readFileSync('public/' + f, 'utf8'));
// dans une fonction : rien ne tourne tant qu'aucune image n'est demandee
ecrire('serveur/moteur.genere.js', '// Genere par outils/apercu.mjs, ne pas modifier.\nexport default () => {\nconst module = undefined;\n' + sources.join('\n') + '\nreturn Mokto;\n};\n');
// Le lecteur a integrer ailleurs : le meme moteur et public/lecteur/lecteur.js, en un seul fichier qui n'ajoute que MoktoLecteur a la page. Pas dans git non plus.
ecrire('public/lecteur/mokto-lecteur.js', '/* Mokto ' + readFileSync('VERSION', 'utf8').trim() + ', https://moktofaces.com. Genere par outils/apercu.mjs, ne pas modifier. Source : https://github.com/moktofaces/mokto\n * This Source Code Form is subject to the terms of the Mozilla Public License, v. 2.0. If a copy of the MPL was not distributed with this file, You can obtain one at https://mozilla.org/MPL/2.0/.\n * Sauf les dessins de coque (COQUES et coque()) : Mokto, CC BY-NC-SA 4.0. Le fichier entier peut etre distribue dans un produit commercial tant qu\'aucune coque de Mokto n\'y est montree. */\n(() => {\nconst module = undefined;\n' + sources.join('\n') + '\n' + readFileSync('public/lecteur/lecteur.js', 'utf8') + '\n})();\n');
// La version affichee par le site, et celle du programme de la carte, lue dans le firmware lui-meme.
const programme = readFileSync('public/firmware/esp32c3.bin').toString('latin1').match(/(\d+\.\d+\.\d+)\+\d{4}\.\d\d\.\d\d-\d{4}/)?.[1] ?? '';
ecrire('public/version.json', JSON.stringify({ site: readFileSync('VERSION', 'utf8').trim(), programme }) + '\n');
// Les pages pour les moteurs de recherche et les IA
await import('./pages.mjs');

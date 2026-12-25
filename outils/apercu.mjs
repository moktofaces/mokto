// Rassemble le moteur du site pour que le serveur dessine les images de partage (serveur/partage.js).
// Lance tout seul par wrangler avant "npm start" et la publication (wrangler.jsonc, "build"). Le resultat n'est pas dans git.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const sources = ['moteur.js', 'yeux/calques.js', 'yeux/modeles.js', 'yeux/dessin.js', 'yeux/pont.js'].map(f => readFileSync('public/' + f, 'utf8'));
// dans une fonction : rien ne tourne tant qu'aucune image n'est demandee
writeFileSync('serveur/moteur.genere.js', '// Genere par outils/apercu.mjs, ne pas modifier.\nexport default () => {\nconst module = undefined;\n' + sources.join('\n') + '\nreturn Mokto;\n};\n');

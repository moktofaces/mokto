// Le texte d'une version, pris dans CHANGELOG.md, pour la page « Releases » de GitHub : node outils/notes.mjs v0.5.1
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const v = (process.argv[2] ?? '').replace(/^v/, ''), l = readFileSync(fileURLToPath(new URL('../CHANGELOG.md', import.meta.url)), 'utf8').replace(/\r/g, '').split('\n');
const a = l.findIndex(x => x.startsWith('## ' + v + ',')), b = l.findIndex((x, i) => i > a && x.startsWith('## '));
if (!v || a < 0) { console.error('CHANGELOG.md ne parle pas de la ' + (v || 'version demandée')); process.exit(1); }
console.log(l.slice(a + 1, b < 0 ? undefined : b).join('\n').trim() + `

## Installer

Le plus simple : [moktofaces.com](https://moktofaces.com/#selection), avec Chrome ou Edge et un câble USB. Le site envoie le programme et tes visages.

Les fichiers ci-dessous sont le programme seul, un par puce. Sans visages, l'écran reste noir : le site les envoie ensuite. À écrire à l'adresse 0 : \`esptool write-flash 0x0 mokto-${v}-esp32c3.bin\``);

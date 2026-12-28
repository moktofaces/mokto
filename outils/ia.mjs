// Écrit docs/recette-ia.md, le guide que les IA lisent pour créer un visage : npm run ia. Le texte vient de public/recette.js.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ici = f => fileURLToPath(new URL('../' + f, import.meta.url));
// les scripts de la page, sans navigateur
export function chargerRecette() {
  const sources = ['moteur.js', 'yeux/calques.js', 'yeux/carte.js', 'yeux/modeles.js', 'yeux/dessin.js', 'yeux/pont.js', 'recette.js'].map(f => readFileSync(ici('public/' + f), 'utf8'));
  return new Function('window', 'module', sources.join('\n') + '\nreturn window.Recette;')({});
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  writeFileSync(ici('docs/recette-ia.md'), chargerRecette().consignes());
  console.log('docs/recette-ia.md est à jour.');
}

// Le script que la carte sert à sa page : le moteur, puis ce qu'il faut pour les yeux en calques.
// Sans les templates ni les dessins : sur la carte, ces yeux sont déjà résolus.
import { readFileSync } from 'node:fs';
export const moteurCarte = () => ['moteur.js', 'yeux/calques.js', 'yeux/carte.js', 'yeux/pont.js'].map(f => readFileSync('public/' + f, 'utf8').replace(/\r/g, '')).join('\n');

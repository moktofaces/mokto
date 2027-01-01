// npm run video -- verticale | paysage | tuto-yeux | affiches | turbo | douce | arcade | yeux   (le site doit tourner : npm start)
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
const ici = import.meta.dirname, T = ici + '/travail', quoi = process.argv[2], env = { ...process.env };
env.NODE_PATH ||= execFileSync('npm', ['root', '-g'], { shell: true }).toString().trim();
const lance = (c, ...a) => new Promise((ok, non) => spawn(c, a, { cwd: ici, env, stdio: 'inherit' }).on('error', non).on('exit', n => n ? non(Error(`${c} ${a.join(' ')} : échec`)) : ok()));
const noeud = (...a) => lance('node', ...a), film = (images, son, nom, volume = 'volume=-1dB') => lance('ffmpeg', '-y', '-loglevel', 'error', '-framerate', '30', '-i', `${T}/${images}`, '-i', `${T}/${son}`, '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', '-af', volume, '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', `${T}/${nom}`);
const VERSIONS = { turbo: 16.125, douce: 29, arcade: 24.9, yeux: 26.5 };      // les versions courtes, et leur duree
if (!['verticale', 'paysage', 'tuto-yeux', 'affiches', ...Object.keys(VERSIONS)].includes(quoi)) { console.log('npm run video -- verticale | paysage | tuto-yeux | affiches | turbo | douce | arcade | yeux'); process.exit(1); }
if (!await fetch('http://localhost:8787/lecteur/').then(r => r.ok, () => false)) { console.log('Lance d\'abord le site dans une autre fenêtre : npm start'); process.exit(1); }
mkdirSync(T + '/geo', { recursive: true });
if (!existsSync(T + '/geo/Mokto.json')) await noeud('extraire.cjs');
if (quoi === 'affiches') await noeud('affiches.cjs');
if (quoi === 'verticale') { await noeud('verticale.cjs', 'film'); await lance('python3', 'musique.py', T + '/m.wav'); await film('im/%04d.jpg', 'm.wav', 'mokto-verticale.mp4'); }
if (quoi === 'paysage') {
  for (const p of ['galerie', 'editeur', 'atelier']) await noeud('ecran.cjs', p);
  await noeud('barres.cjs'); await noeud('paysage.cjs', 'film'); await lance('python3', 'monter.py'); await film('fin/%05d.jpg', 'mp.wav', 'mokto-paysage.mp4');
}
if (quoi === 'tuto-yeux') {
  if (!existsSync(T + '/geo/Mokto Yeux.json')) await noeud('extraire.cjs', 'Mokto Yeux');
  for (const p of ['regard', 'duo']) await noeud('ecran.cjs', p);
  await noeud('barres.cjs', 'regard', 'duo'); await noeud('paysage.cjs', 'film', '10,9,11,7,8,12'); await lance('python3', 'monter.py', 'yeux'); await film('fin/%05d.jpg', 'mp.wav', 'mokto-tutoriel-yeux.mp4', 'volume=3dB,alimiter=limit=0.8:level=false');
}
if (VERSIONS[quoi]) { await lance('python3', 'musiques.py', quoi, `${T}/${quoi}.wav`, VERSIONS[quoi]); for (const f of ['vertical', 'paysage']) { await noeud('versions.cjs', 'film', quoi, f); await film(`${quoi}-${f}/%04d.jpg`, quoi + '.wav', `mokto-${f}-${quoi}.mp4`); } }
console.log('Prêt, dans outils/video/travail/');

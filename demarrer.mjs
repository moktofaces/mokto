// "npm start" : prepare la base locale puis lance Mokto sur http://localhost:8787
import { existsSync, copyFileSync, watch, utimesSync } from 'node:fs';
import { spawnSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const w = 'node_modules/wrangler/bin/wrangler.js';
if (+process.versions.node.split('.')[0] < 22) { console.error('Il faut Node.js 22 ou plus récent : https://nodejs.org'); process.exit(1); }
if (!existsSync(w)) { console.error('Lance d\'abord : npm install'); process.exit(1); }
if (!existsSync('.dev.vars')) copyFileSync('dev.vars.exemple', '.dev.vars');
const r = spawnSync(process.execPath, [w, 'd1', 'execute', 'mokto', '--local', '--file=schema.sql', '--yes'], { encoding: 'utf8', env: { ...process.env, CI: '1' } });
if (r.status) { console.error(r.stdout, r.stderr); process.exit(1); }
console.log('\n  Mokto : http://localhost:8787   (Chrome ou Edge)\n  Administrateur en local : admin@mokto.test\n  Pour arrêter : Ctrl+C\n');
const p = spawn(process.execPath, [w, 'dev', '--port', '8787', '--infer-origin-from-routes=false'], { stdio: 'inherit' });
p.on('exit', c => process.exit(c ?? 0)); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => p.kill(s));
// wrangler garde l'ETag d'un fichier modifié : le navigateur resterait sur l'ancien, même rechargé. Toucher sa config le fait recalculer.
let attente; watch('public', { recursive: true }, (_, f) => { if (f === 'version.json') return; clearTimeout(attente); attente = setTimeout(() => { const d = new Date(); try { utimesSync('wrangler.jsonc', d, d); } catch { /* fichier occupé : à la prochaine modification */ } }, 400); });

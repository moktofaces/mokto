// Appli hors ligne : reseau d'abord, copie locale sinon. Les firmwares sont gardes pour flasher sans internet.
const CACHE = 'mokto-119';
const FICHIERS = ['./', 'langue.js', 'langues/en.js', 'langues/es.js', 'badges.js', 'app.js', 'carte-memoire.js', 'moteur.js', 'yeux/calques.js', 'yeux/carte.js', 'yeux/modeles.js', 'yeux/dessin.js', 'yeux/pont.js', 'recette.js', 'esptool.js', 'manifest.webmanifest', 'icone-192.png', 'icone-512.png', 'galerie/base.json', 'polices/pixelify-sans-latin-600-normal.woff2', 'polices/dm-sans-latin-400-normal.woff2', 'polices/dm-sans-latin-600-normal.woff2', 'firmware/esp32.bin', 'firmware/esp32s3.bin', 'firmware/esp32c3.bin', 'firmware/esp32c6.bin', 'coques/', 'coques/editeur.js', 'coques/editeur-calcul.js', 'coques/solide.js', 'coques/commun.js', 'coques/personnages.js', 'coques/poignees.js', 'coques/manifold.js', 'coques/manifold.wasm', 'coques/three.min.js', 'lecteur/', 'lecteur/page.js', 'lecteur/mokto-lecteur.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('mokto-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (/^\/(v|visages|guide|integrer|en)\//.test(u.pathname) || /^\/yeux\/([^.]*$|.*\/)/.test(u.pathname)) return;      // liens partages et pages publiques : toujours par le reseau, jamais a la place de l'accueil
  if (u.pathname.includes('/api/') && !/\/api\/(galerie|humeurs)$/.test(u.pathname)) return;    // rien de personnel dans la copie locale
  const cle = e.request.mode === 'navigate' ? (u.pathname.includes('/coques') ? 'coques/' : u.pathname.includes('/lecteur') ? 'lecteur/' : './') : e.request;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(cle, k))); } return r; }).catch(async () => await caches.match(cle) || Response.error()));
});

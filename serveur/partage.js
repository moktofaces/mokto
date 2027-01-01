// Partage : /v/k7x2p9ab (un visage de la communaute, table liens) ou /v/Totoro (un personnage Mokto) ouvre sa fiche, avec un titre et une image pour les messageries.
// La meme adresse suivie de .png est cette image : le personnage dans sa coque, dessine ici avec le meme moteur que le site.
import charger from './moteur.genere.js';
import { VISAGES, simple } from '../outils/textes.mjs';
let moteur; const F = () => moteur ??= charger();
const VERSION = 1;                        // a augmenter quand le dessin change : les images gardees en cache sont refaites
const L = 1200, H = 630, E = 240 / 112, GX = Math.round(L / 2 - 100 * E), GY = Math.round(H / 2 - 107 * E), FOND = [255, 203, 46];

// ---- formes simples de la coque (F.coque) : trace -> polygones -> pixels ----
function polygones(d) {
  const mots = d.match(/[a-zA-Z]|-?\d*\.?\d+(?:e-?\d+)?/g) ?? [], r = []; let i = 0, c = '', x = 0, y = 0, p = [], mx = 0, my = 0, avant = '';      // mx, my : dernier point de controle, pour T
  const n = () => +mots[i++], courbe = f => { for (let k = 1; k <= 14; k++) p.push(f(k / 14)); };
  while (i < mots.length) {
    if (/[a-zA-Z]/.test(mots[i])) c = mots[i++];
    const rel = c === c.toLowerCase(), ox = rel ? x : 0, oy = rel ? y : 0, C = c.toUpperCase();
    if (C === 'Z') { if (p.length) { r.push(p); [x, y] = p[0]; p = [[x, y]]; } continue; }
    if (C === 'M') { if (p.length > 1) r.push(p); x = ox + n(); y = oy + n(); p = [[x, y]]; c = rel ? 'l' : 'L'; }
    else if (C === 'L') { x = ox + n(); y = oy + n(); p.push([x, y]); }
    else if (C === 'H') { x = ox + n(); p.push([x, y]); }
    else if (C === 'V') { y = oy + n(); p.push([x, y]); }
    else if (C === 'Q' || C === 'T') { const a = x, b = y, suite = 'QT'.includes(avant || ' '), u = C === 'Q' ? ox + n() : suite ? 2 * x - mx : x, v = C === 'Q' ? oy + n() : suite ? 2 * y - my : y; mx = u; my = v; x = ox + n(); y = oy + n(); const X = x, Y = y; courbe(t => [(1 - t) ** 2 * a + 2 * t * (1 - t) * u + t * t * X, (1 - t) ** 2 * b + 2 * t * (1 - t) * v + t * t * Y]); }
    else if (C === 'A') {                  // arcs de cercle seulement
      let q = n(); n(); n(); const grand = n(), sens = n(), a = x, b = y; x = ox + n(); y = oy + n();
      const dx = x - a, dy = y - b, l = Math.hypot(dx, dy); if (!l) continue; q = Math.max(q, l / 2);
      const h = Math.sqrt(q * q - l * l / 4) * (grand === sens ? -1 : 1), cx = (a + x) / 2 - h * dy / l, cy = (b + y) / 2 + h * dx / l, a0 = Math.atan2(b - cy, a - cx); let da = Math.atan2(y - cy, x - cx) - a0;
      if (sens && da < 0) da += 2 * Math.PI; if (!sens && da > 0) da -= 2 * Math.PI; courbe(t => [cx + q * Math.cos(a0 + da * t), cy + q * Math.sin(a0 + da * t)]);
    } else return r;                       // trace inconnu : on garde ce qui est deja lu
    avant = C;
  }
  if (p.length > 1) r.push(p); return r;
}
const ellipse = (cx, cy, rx, ry) => [Array.from({ length: 72 }, (_, i) => [cx + rx * Math.cos(i * Math.PI / 36), cy + ry * Math.sin(i * Math.PI / 36)])];
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
function remplir(im, polys, [r, g, b]) {
  const seg = []; let y0 = H, y1 = 0;
  for (const p of polys) for (let i = 0; i < p.length; i++) { const [a, c] = p[i], [u, v] = p[(i + 1) % p.length], A = GX + a * E, C = GY + c * E, U = GX + u * E, V = GY + v * E; if (C === V) continue; seg.push(C < V ? [C, V, A, (U - A) / (V - C), 1] : [V, C, U, (A - U) / (C - V), -1]); y0 = Math.min(y0, C, V); y1 = Math.max(y1, C, V); }
  const cv = new Float32Array(L + 1), S = 4;
  for (let y = Math.max(0, Math.floor(y0)); y < Math.min(H, Math.ceil(y1)); y++) {
    cv.fill(0); let a = L, z = 0;
    for (let s = 0; s < S; s++) {
      const Y = y + (s + .5) / S, t = seg.filter(q => Y >= q[0] && Y < q[1]).map(q => [q[2] + (Y - q[0]) * q[3], q[4]]).sort((m, n) => m[0] - n[0]);
      for (let i = 0, w = 0, de = 0; i < t.length; i++) {
        if (!w) de = t[i][0]; w += t[i][1]; if (w) continue;
        const x0 = Math.max(0, de), x1 = Math.min(L, t[i][0]), i0 = Math.floor(x0), i1 = Math.floor(x1); if (x1 <= x0) continue; a = Math.min(a, i0); z = Math.max(z, i1);
        if (i0 === i1) cv[i0] += x1 - x0; else { cv[i0] += i0 + 1 - x0; for (let x = i0 + 1; x < i1; x++) cv[x]++; cv[i1] += x1 - i1; }
      }
    }
    for (let x = a; x <= z && x < L; x++) if (cv[x]) { const k = Math.min(1, cv[x] / S), o = y * (L * 3 + 1) + 1 + x * 3; im[o] += (r - im[o]) * k; im[o + 1] += (g - im[o + 1]) * k; im[o + 2] += (b - im[o + 2]) * k; }
  }
}
function dessiner(visage) {
  const M = F(), v = M.verifier(visage); if (!v) return;
  const im = new Uint8Array((L * 3 + 1) * H);      // une ligne de PNG : un octet de filtre (0), puis rouge, vert, bleu
  for (let x = 0; x < L; x++) im.set(FOND, 1 + x * 3); for (let y = 1; y < H; y++) im.copyWithin(y * (L * 3 + 1), 0, L * 3 + 1);
  for (const [, forme, a] of M.coque(v.coque).matchAll(/<(path|circle|ellipse|rect) ([^>]*)\/>/g)) {
    const q = Object.fromEntries([...a.matchAll(/([a-z]+)="([^"]*)"/g)].map(m => [m[1], m[2]])), n = k => +q[k];
    remplir(im, forme === 'path' ? polygones(q.d) : forme === 'circle' ? ellipse(n('cx'), n('cy'), n('r'), n('r')) : forme === 'ellipse' ? ellipse(n('cx'), n('cy'), n('rx'), n('ry'))
      : polygones(`M${n('x') + n('rx')} ${q.y}h${n('width') - 2 * n('rx')}a${q.rx} ${q.rx} 0 0 1 ${q.rx} ${q.rx}v${n('height') - 2 * n('rx')}a${q.rx} ${q.rx} 0 0 1 -${q.rx} ${q.rx}h${2 * n('rx') - n('width')}a${q.rx} ${q.rx} 0 0 1 -${q.rx} -${q.rx}v${2 * n('rx') - n('height')}a${q.rx} ${q.rx} 0 0 1 ${q.rx} -${q.rx}Z`), rgb(q.fill));
  }
  // l'ecran rond, a sa taille reelle : 240 pixels
  const cv = { getContext: () => ({ createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData() {} }) };
  const A = new M.Acteur(cv); A.charger(M.ouvrir(v)); A.figer(0); const px = (A.yc?.length ? A.ec.im : A.im).data, X = Math.round(GX + 100 * E) - 120, Y = Math.round(GY + 115 * E) - 120;
  for (let y = 0; y < 240; y++) for (let x = 0; x < 240; x++) { const k = Math.max(0, Math.min(1, 120 - Math.hypot(x - 119.5, y - 119.5))); if (!k) continue; const o = (Y + y) * (L * 3 + 1) + 1 + (X + x) * 3, i = (y * 240 + x) * 4; for (let c = 0; c < 3; c++) im[o + c] += (px[i + c] - im[o + c]) * k; }
  return im;
}

// ---- PNG ----
const CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ n >>> 1 : n >>> 1; return n; });
function bloc(nom, d) {
  const r = new Uint8Array(12 + d.length), v = new DataView(r.buffer); v.setUint32(0, d.length); r.set([...nom].map(c => c.charCodeAt()), 4); r.set(d, 8);
  let c = -1; for (let i = 4; i < 8 + d.length; i++) c = CRC[(c ^ r[i]) & 255] ^ c >>> 8; v.setUint32(8 + d.length, ~c); return r;
}
// im : une ligne = un octet de filtre (0), puis rouge, vert, bleu
export async function png(im, l, h) {
  const z = new Uint8Array(await new Response(new Blob([im]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer()), t = new Uint8Array(13), v = new DataView(t.buffer); v.setUint32(0, l); v.setUint32(4, h); t.set([8, 2], 8);
  return new Blob([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), bloc('IHDR', t), bloc('IDAT', z), bloc('IEND', new Uint8Array())], { type: 'image/png' });
}
export async function image(visage) { const im = dessiner(visage); return im && png(im, L, H); }

// ---- le visage demande : { nom, auteur, json } s'il est en ligne, sinon rien ----
async function trouver(env, url, ref) {
  if (/^[a-z0-9]{8}$/.test(ref)) {
    const r = await env.DB.prepare("SELECT v.json, c.pseudo FROM visages v JOIN comptes c ON c.id=v.compte WHERE v.id=(SELECT visage FROM liens WHERE code=?) AND v.statut='public'").bind(ref).first();
    return r && { nom: JSON.parse(r.json).nom, auteur: r.pseudo, json: r.json };
  }
  const [l, r] = await Promise.all([env.ASSETS.fetch(new URL('/galerie/base.json', url)).then(x => x.json()), env.DB.prepare("SELECT json FROM retouches WHERE genre='base' AND ref=?").bind(ref).first('json')]);
  const d = l.find(x => x.nom === ref), t = r ? JSON.parse(r) : {}; return d && !t.cache ? { nom: t.nom ?? d.nom, auteur: 'Mokto', json: JSON.stringify(d) } : null;
}
// les creations publiees, pour les moteurs de recherche. Les personnages connus n'y sont pas : aucune licence n'est donnee dessus.
async function plan(env, url) {
  const l = (await env.DB.prepare("SELECT l.code, v.maj FROM visages v JOIN liens l ON l.visage=v.id WHERE v.statut='public' AND NOT EXISTS (SELECT 1 FROM json_each(v.json,'$.tags') WHERE value='Pop culture') ORDER BY v.maj DESC LIMIT 5000").all()).results;
  const x = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">' + l.map(r => { const a = `${url.origin}/v/${r.code}`; return `<url><loc>${a}</loc>${r.maj ? `<lastmod>${new Date(r.maj * 1000).toISOString().slice(0, 10)}</lastmod>` : ''}<image:image><image:loc>${a}.png</image:loc></image:image></url>`; }).join('\n') + '</urlset>\n';
  return new Response(x, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600', 'X-Content-Type-Options': 'nosniff' } });
}
export async function partage(rq, env, ctx) {
  const url = new URL(rq.url), png = url.pathname.endsWith('.png'); let ref; try { ref = decodeURIComponent(url.pathname.slice(3, png ? -4 : undefined)); } catch { ref = ''; }
  if (rq.method !== 'GET' && rq.method !== 'HEAD') return new Response(null, { status: 405 });
  if (ref === 'sitemap.xml') return plan(env, url);
  const v = ref && ref.length <= 60 ? await trouver(env, url, ref) : null;
  if (png) {
    if (!v) return new Response('Visage introuvable', { status: 404, headers: { 'Cache-Control': 'no-store' } });
    // gardee en cache sous l'empreinte du dessin ; la base est relue a chaque fois, donc un visage retire n'a plus d'image
    const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v.json)))].map(x => x.toString(16).padStart(2, '0')).join('');
    const cle = `${url.origin}/v/cache-${VERSION}-${h}`; let r = await caches.default.match(cle);
    if (!r) {
      const b = await image(JSON.parse(v.json)); if (!b) return new Response('Visage illisible', { status: 404 });
      r = new Response(await b.arrayBuffer(), { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=2592000' } }); ctx.waitUntil(caches.default.put(cle, r.clone()));
    }
    return new Response(r.body, { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=3600', 'X-Content-Type-Options': 'nosniff' } });
  }
  const page = await env.ASSETS.fetch(new URL('/', url)), adresse = `${url.origin}/v/${encodeURIComponent(ref)}`;
  const e = s => s.replace(/[&<>"]/g, c => '&#' + c.charCodeAt() + ';'), d = v ? JSON.parse(v.json) : {}, tags = d.tags ?? [], connu = tags.includes('Pop culture'), dela = v?.auteur === 'Mokto' && VISAGES[ref];
  const s = d.source, dapres = s?.nom && s.auteur ? `d'après « ${s.nom} » de ${s.auteur}` : '';      // un remix cite son original partout ou il se montre
  const titre = v ? `${v.nom}, par ${v.auteur}` : 'Mokto', texte = dela || (v ? `${v.nom}, un visage animé${tags.length ? ' (' + tags.join(', ').toLowerCase() + ')' : ''} créé par ${v.auteur}${dapres ? ', ' + dapres + ',' : ''} pour écran rond et ESP32. Regarde-le bouger, mets-le sur ta carte ou pars de lui pour dessiner le tien.` : "Ce visage n'est plus publié. Viens voir les autres.");
  const meta = { 'og:site_name': 'Mokto', 'og:type': 'website', 'og:title': titre, 'og:description': texte, ...(v ? { 'og:url': adresse, 'og:image': adresse + '.png', 'og:image:width': L, 'og:image:height': H, 'og:image:alt': titre } : {}) };
  // un personnage de Mokto a sa propre page (outils/pages.mjs) : c'est elle que les moteurs gardent. Un personnage connu ne s'y montre pas.
  const canon = dela ? `${url.origin}/visages/${simple(ref)}/` : adresse, objet = { '@context': 'https://schema.org', '@type': 'ImageObject', name: titre, contentUrl: adresse + '.png', creditText: v?.auteur + (dapres && ', ' + dapres), creator: { '@type': 'Person', name: v?.auteur } };
  const tete = `<base href="/"><meta name="description" content="${e(texte)}">` + Object.entries(meta).map(([k, x]) => `<meta property="${k}" content="${e(String(x))}">`).join('') + (v ? `<link rel="canonical" href="${canon}"><meta name="twitter:card" content="summary_large_image">` : '') + (!v || connu ? '<meta name="robots" content="noindex">' : dela ? '' : '<script type="application/ld+json">' + JSON.stringify(objet).replace(/</g, '\\u003c') + '</script>');
  const oter = { element(x) { x.remove(); } }, r = new HTMLRewriter().on('head', { element(x) { x.prepend(tete, { html: true }); } }).on('title', { element(x) { x.setInnerContent(v ? titre + ' · Mokto' : 'Mokto'); } });
  for (const q of ['head > meta[name="description"]', 'head > meta[property]', 'head > meta[name="twitter:card"]', 'head > link[rel="canonical"]', 'head > link[hreflang]', 'head > script[type="application/ld+json"]']) r.on(q, oter);      // ceux de l'accueil
  const h = Object.fromEntries(['Content-Security-Policy', 'X-Frame-Options', 'Referrer-Policy', 'Strict-Transport-Security'].flatMap(k => page.headers.has(k) ? [[k, page.headers.get(k)]] : []));      // ceux de public/_headers
  return new Response(r.transform(page).body, { status: v ? 200 : 404, headers: { ...h, 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' } });
}

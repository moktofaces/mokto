// Les pages publiques, pour les moteurs de recherche et les IA : une par personnage et par modele d'yeux, le guide de montage, une page en anglais,
// plus sitemap.xml et llms.txt. Du HTML simple, avec de vraies images : l'appli, elle, dessine tout en JavaScript sur une seule adresse.
// Lance par outils/apercu.mjs. Rien de tout cela n'est dans git. Les images ne sont refaites que si le moteur ou les visages ont change.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { VISAGES, YEUX, simple } from './textes.mjs';
import { corps as integrer, SOUCIS } from './integrer.mjs';
const SITE = 'https://moktofaces.com', DEPOT = 'https://github.com/moktofaces/mokto', LIC = 'https://creativecommons.org/licenses/by-nc-sa/4.0/deed.fr', lire = f => readFileSync(f, 'utf8');
const e = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt() + ';'), ld = o => '<script type="application/ld+json">' + JSON.stringify({ '@context': 'https://schema.org', ...o }).replace(/</g, '\\u003c') + '</script>';
const court = s => s.length <= 158 ? s : s.slice(0, 155).replace(/\s+\S*$/, '') + '…';
const ecrire = (f, s) => { if (!existsSync(f) || lire(f) !== s) { mkdirSync(f.replace(/\/[^/]*$/, ''), { recursive: true }); writeFileSync(f, s); } };

const { image, png } = await import('../serveur/partage.js'), M = (await import('../serveur/moteur.genere.js')).default();
const base = JSON.parse(lire('public/galerie/base.json')), persos = base.filter(d => VISAGES[d.nom] && !(d.tags ?? []).includes('Pop culture'));
const modeles = [{ nom: 'Classique', genre: 'Humains' }, ...M.TEMPLATES].map(t => ({ nom: t.nom, genre: t.genre, fond: /^#[0-9a-f]{6}$/i.test(t.fond ?? '') ? t.fond : '#3b2566', slug: simple(t.nom) }));
const vide = base.map(d => d.devant).sort((a, b) => a.length - b.length)[0];      // aucun pixel devant les yeux
for (const m of modeles) m.visage = { ...base[0], nom: 'Yeux ' + m.nom, tags: [], pal: base[0].pal.map(() => m.fond), devant: vide, bouche: null, coque: { type: 0, couleur: m.fond, accent: '#ffcb2e' }, yeux: [-1, 1].map(c => ({ x: 60 + c * 27, y: 60, rx: 20, ry: 23, cote: c, ri: 12, fente: 0, lueur: 0, blanc: '#fff6dc', iris: '#ee4438', paup: m.fond, trt: '#21123a', ...(m.nom === 'Classique' ? {} : { modele: { tpl: m.nom, reglages: {} } }) })) };

// ---- les images : la bande des cinq humeurs, et le grand portrait ----
const HUM = ['neutre', 'content', 'fâché', 'surpris', 'endormi'], C = 240, G = 16, toile = { getContext: () => ({ createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData() {} }) };
async function bande(visage) {
  const L = 5 * C + 6 * G, H = C + 2 * G, w = L * 3 + 1, im = new Uint8Array(w * H); for (let y = 0; y < H; y++) for (let x = 0; x < L; x++) im.set([255, 246, 220], y * w + 1 + x * 3);
  const A = new M.Acteur(toile); A.charger(M.ouvrir(M.verifier(visage)));
  for (let h = 0; h < 5; h++) { A.figer(h); const p = (A.yc?.length ? A.ec.im : A.im).data, X = G + h * (C + G); for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) { const k = Math.max(0, Math.min(1, 120 - Math.hypot(x - 119.5, y - 119.5))); if (!k) continue; const o = (y + G) * w + 1 + (X + x) * 3, i = (y * C + x) * 4; for (let c = 0; c < 3; c++) im[o + c] += (p[i + c] - im[o + c]) * k; } }
  return Buffer.from(await (await png(im, L, H)).arrayBuffer());
}
const marque = 'public/visages/.empreinte', empreinte = createHash('sha256').update([lire('serveur/moteur.genere.js'), lire('serveur/partage.js'), lire('public/galerie/base.json'), lire('outils/pages.mjs')].join('')).digest('hex'), refaire = !existsSync(marque) || lire(marque) !== empreinte;
if (refaire) {
  for (const d of persos) { const o = 'public/visages/' + simple(d.nom); mkdirSync(o, { recursive: true }); writeFileSync(`${o}/${simple(d.nom)}.png`, Buffer.from(await (await image(d)).arrayBuffer())); writeFileSync(`${o}/${simple(d.nom)}-humeurs.png`, await bande(d)); writeFileSync(o + '/visage.json', JSON.stringify(d)); }
  for (const m of modeles) { const o = 'public/yeux/' + m.slug; mkdirSync(o, { recursive: true }); writeFileSync(`${o}/yeux-${m.slug}.png`, await bande(m.visage)); writeFileSync(o + '/visage.json', JSON.stringify(m.visage)); }
}

// ---- le gabarit ----
const og = SITE + '/visages/mokto/mokto.png', routes = [];
function page(adresse, { titre, texte, img = og, corps, donnees = [], langue = 'fr', alt = '', visage, prio, imgs = [], traduite }) {
  const u = SITE + adresse; routes.push({ u, prio, imgs }); const en = langue === 'en';
  ecrire('public' + adresse + 'index.html', `<!doctype html>
<html lang="${langue}"><head><meta charset="utf-8">${traduite ? '<script src="/langue.js"></script>' : ''}<meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(titre)}</title>
<meta name="description" content="${e(texte)}"><link rel="canonical" href="${u}">${alt}
<meta property="og:site_name" content="Mokto"><meta property="og:type" content="website"><meta property="og:locale" content="${en ? 'en_US' : 'fr_FR'}"><meta property="og:title" content="${e(titre)}"><meta property="og:description" content="${e(texte)}"><meta property="og:url" content="${u}"><meta property="og:image" content="${img}"><meta name="twitter:card" content="summary_large_image"><meta name="robots" content="max-image-preview:large">
<link rel="icon" href="/icone-192.png"><link rel="stylesheet" href="/pages.css">${donnees.map(ld).join('')}${visage ? '<script src="/lecteur/mokto-lecteur.js" defer></script>' : ''}</head>
<body><header><a class="nom" href="/">Mokto</a><nav aria-label="Menu"><a href="/visages/">${en ? 'Faces' : 'Visages'}</a><a href="/yeux/">${en ? 'Eyes' : 'Yeux'}</a><a href="/guide/${en ? '?langue=en' : ''}">${en ? 'Build guide' : 'Guide'}</a><a href="/lecteur/${en ? '?langue=en' : ''}">${en ? 'Talking demo' : 'Mokto parle'}</a><a class="go" href="/${en ? '?langue=en' : ''}">${en ? 'Open the app' : 'Ouvrir l\'appli'}</a>${traduite ? '<select class="langue" aria-label="Langue / Language" hidden></select>' : ''}</nav></header>
<main>${corps}</main>
<footer><p>${en ? 'Mokto is free and open source.' : 'Mokto est gratuit et open source.'} <a href="${DEPOT}">GitHub</a> · <a href="/#legal">${en ? 'Terms' : 'Conditions'}</a> · <a href="mailto:contact@moktofaces.com">contact@moktofaces.com</a>${en ? ' · <a href="/?langue=fr" hreflang="fr">Français</a>' : ' · <a href="/en/" hreflang="en">English</a>'}</p></footer>${traduite ? '<script src="/langue.js"></script>' : ''}</body></html>
`);
}
const fil = (...l) => ({ '@type': 'BreadcrumbList', itemListElement: [['Mokto', '/'], ...l].map(([n, a], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: SITE + a })) });
const miettes = (...l) => `<p class="fil"><a href="/">Mokto</a>${l.map(([n, a]) => ' › ' + (a ? `<a href="${a}">${e(n)}</a>` : e(n))).join('')}</p>`;
const vis = d => `/visages/${simple(d.nom)}/`, oeil = m => `/yeux/${m.slug}/`;
const vigV = d => `<a class="vig" href="${vis(d)}"><img src="${vis(d)}${simple(d.nom)}.png" width="1200" height="630" loading="lazy" alt="${e(d.nom)}, visage animé Mokto"><b>${e(d.nom)}</b></a>`;
const vigY = m => `<a class="vig y" href="${oeil(m)}"><span><img src="${oeil(m)}yeux-${m.slug}.png" width="1296" height="272" loading="lazy" alt="Yeux animés ${e(m.nom)}"></span><b>${e(m.nom)}</b></a>`;
const jouer = (json, coque) => `<div class="joue"><mokto-visage id="v" src="${json}"${coque ? ' coque' : ''}></mokto-visage><div class="l" role="group" aria-label="Son humeur">${[['neutre', 'Neutre'], ['content', 'Content'], ['fache', 'Fâché'], ['surpris', 'Surpris'], ['dodo', 'Dodo']].map(([c, n]) => `<button onclick="v.humeur='${c}'">${n}</button>`).join('')}</div></div>`;
const licence = (nom, url) => ({ '@type': 'ImageObject', contentUrl: url, name: nom, creditText: 'Mokto', creator: { '@type': 'Organization', name: 'Mokto', url: SITE + '/' }, copyrightNotice: 'Mokto', license: LIC, acquireLicensePage: SITE + '/#legal' });
const LISTE = (nom, texte, l) => ({ '@type': 'CollectionPage', name: nom, description: texte, mainEntity: { '@type': 'ItemList', numberOfItems: l.length, itemListElement: l.map(([n, a], i) => ({ '@type': 'ListItem', position: i + 1, name: n, url: SITE + a })) } });

// ---- les visages ----
const yeuxDe = d => modeles.find(m => m.nom === (d.yeux[0]?.modele?.tpl ?? 'Classique')) ?? modeles[0], coque = d => M.COQUES[d.coque.type], GENRES = ['Mignons', 'Animaux', 'Monstres', 'Robots', 'Fêtes', 'Héros', 'Pixel art'];
for (const d of persos) {
  const s = simple(d.nom), a = vis(d), y = yeuxDe(d), img = `${SITE}${a}${s}.png`, titre = `${d.nom} : visage animé pour écran rond et ESP32 | Mokto`, proches = persos.filter(x => x !== d).map(x => [x, (x.tags ?? []).filter(t => d.tags?.includes(t)).length]).sort((p, q) => q[1] - p[1]).slice(0, 6).map(x => x[0]);
  page(a, { titre, texte: court(VISAGES[d.nom]), img, prio: .8, visage: 1, imgs: [img, `${SITE}${a}${s}-humeurs.png`],
    donnees: [fil(['Visages', '/visages/'], [d.nom, a]), { ...licence(d.nom + ', visage animé Mokto', img), description: VISAGES[d.nom] }],
    corps: `${miettes(['Visages', '/visages/'], [d.nom])}<div class="duo">${jouer('visage.json', 1)}<div><h1>${e(d.nom)}</h1><p class="gros">${e(VISAGES[d.nom])}</p>
<ul class="faits"><li><b>Catégories</b> ${(d.tags ?? []).map(e).join(', ')}</li><li><b>Yeux</b> <a href="${oeil(y)}">${e(y.nom)}</a></li><li><b>Coque à imprimer</b> ${e(coque(d))}</li><li><b>Écran</b> rond GC9A01, 240 × 240</li></ul>
<div class="l"><a class="bt go" href="/v/${encodeURIComponent(d.nom)}">Le mettre sur ma carte</a><a class="bt" href="/lecteur/?v=${encodeURIComponent(d.nom)}">Le faire parler</a><a class="bt" href="/coques/">Imprimer sa coque</a></div></div></div>
<h2>Ses cinq humeurs</h2><img class="bande" src="${s}-humeurs.png" width="1296" height="272" alt="${e(d.nom)} en cinq humeurs : ${HUM.join(', ')}"><p>De gauche à droite : ${HUM.join(', ')}. D'autres s'ajoutent depuis le site, et tu peux créer les tiennes.</p>
<h2>L'utiliser</h2><p>${e(d.nom)} s'affiche sur un écran rond de 1,28 pouce relié à une carte ESP32. Le site l'envoie par USB depuis Chrome ou Edge, sans rien programmer : <a href="/guide/">le guide de montage</a> part de zéro. Il peut aussi animer une page web ou un assistant, avec une bouche qui suit la voix.</p>
<p class="note">${e(d.nom)} est une création de Mokto, gratuite pour un usage personnel en citant Mokto (<a href="${LIC}" rel="license">CC BY-NC-SA 4.0</a>). Pas de vente sans accord.</p>
<h2>Dans le même esprit</h2><div class="grille">${proches.map(vigV).join('')}</div>` });
}
{ const t = `${persos.length} visages animés gratuits pour écran rond et ESP32 : animaux, monstres, robots, personnages mignons et de fête. Chacun bouge, cligne des yeux et change d'humeur.`;
  page('/visages/', { titre: 'Visages animés pour écran rond ESP32 (GC9A01) | Mokto', texte: court(t), prio: .9, donnees: [fil(['Visages', '/visages/']), LISTE('Visages animés Mokto', t, persos.map(d => [d.nom, vis(d)]))],
    corps: `${miettes(['Visages'])}<h1>Visages animés pour écran rond</h1><p class="gros">${e(t)}</p><p>Touche un visage pour le voir bouger, puis envoie-le sur ta carte par USB. Les créations de la communauté sont dans <a href="/#visages">la galerie de l'appli</a>, et tu peux <a href="/#editeur">dessiner le tien</a>.</p>${GENRES.map(g => { const l = persos.filter(d => (d.tags ?? [])[0] === g); return l.length ? `<h2>${g}</h2><div class="grille">${l.map(vigV).join('')}</div>` : ''; }).join('')}` }); }

// ---- les yeux ----
for (const m of modeles) {
  const a = oeil(m), img = `${SITE}${a}yeux-${m.slug}.png`, avec = persos.filter(d => yeuxDe(d) === m), freres = modeles.filter(x => x !== m && x.genre === m.genre).slice(0, 8);
  page(a, { titre: `Yeux animés « ${m.nom} » pour écran rond et ESP32 | Mokto`, texte: court(`Yeux ${m.nom} animés : ${YEUX[m.nom]}`), img, prio: .7, visage: 1, imgs: [img],
    donnees: [fil(['Yeux', '/yeux/'], [m.nom, a]), { ...licence('Yeux animés ' + m.nom, img), description: YEUX[m.nom] }],
    corps: `${miettes(['Yeux', '/yeux/'], [m.nom])}<div class="duo">${jouer('visage.json')}<div><h1>Yeux « ${e(m.nom)} »</h1><p class="gros">${e(YEUX[m.nom])}</p><ul class="faits"><li><b>Genre</b> ${e(m.genre)}</li><li><b>Réglages</b> couleurs, taille et forme, dans l'éditeur</li><li><b>Écran</b> rond GC9A01, un ou deux</li></ul>
<div class="l"><a class="bt go" href="/#yeux">Les poser sur mon visage</a><a class="bt" href="/guide/">Monter un écran</a></div></div></div>
<h2>Selon l'humeur</h2><img class="bande" src="yeux-${m.slug}.png" width="1296" height="272" alt="Yeux ${e(m.nom)} : ${HUM.join(', ')}"><p>De gauche à droite : ${HUM.join(', ')}. Avec deux écrans, chaque œil a le sien.</p>
${avec.length ? `<h2>Les personnages qui les portent</h2><div class="grille">${avec.map(vigV).join('')}</div>` : ''}<h2>${m.genre === 'Pixel' ? 'Pour aller avec' : 'D\'autres yeux du même genre'}</h2><div class="grille">${(freres.length ? freres : modeles.slice(1, 5)).map(vigY).join('')}</div>` });
}
{ const t = `${modeles.length} modèles d'yeux animés gratuits pour écran rond et ESP32 : réalistes, robots, chat, dragon, manga, kawaii, pixel… Ils regardent, clignent et changent avec l'humeur.`, g = [...new Set(modeles.map(m => m.genre))];
  page('/yeux/', { titre: 'Yeux animés pour écran rond ESP32 (GC9A01) | Mokto', texte: court(t), img: `${SITE}/yeux/kawaii/yeux-kawaii.png`, prio: .9, donnees: [fil(['Yeux', '/yeux/']), LISTE('Yeux animés Mokto', t, modeles.map(m => [m.nom, oeil(m)]))],
    corps: `${miettes(['Yeux'])}<h1>Yeux animés pour écran rond</h1><p class="gros">${e(t)}</p><p>Un seul écran pour les deux yeux, ou deux écrans avec un œil sur chacun. Les couleurs et les formes se règlent dans <a href="/#editeur">l'éditeur</a>.</p>${g.map(x => `<h2>${x}</h2><div class="grille">${modeles.filter(m => m.genre === x).map(vigY).join('')}</div>`).join('')}` }); }

// ---- le guide : celui de l'appli (section « montage » d'index.html), sur sa propre adresse ----
{ const s = lire('public/index.html').match(/<section id="montage" hidden>([\s\S]*?)<\/section>/)[1].replace(/<style>[\s\S]*?<\/style>/g, '').replace(/<a class="retour"[\s\S]*?<\/a>/, '').replace(/<h2>[\s\S]*?<\/h2>/, '').replace(/<div class="vues"[^>]*><\/div>/g, '').replace(/ Les images sont simulées[^<]*/, '').replace(/<h3/g, '<h2').replace(/<\/h3>/g, '</h2>').replace(/href="#/g, 'href="/#').replace(/href="coques\//g, 'href="/coques/').replace(/<details>/g, '<details open>');
  const t = 'Brancher un écran rond GC9A01 sur un ESP32-C3 et y afficher un visage animé : pièces, câblage broche par broche, envoi par USB sans programmer, dépannage.';
  const faq = [...s.matchAll(/<details open><summary>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/g)].map(x => [x[1], x[2]].map(y => y.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()));
  page('/guide/', { titre: 'Brancher un écran rond GC9A01 sur ESP32-C3 : guide et visage animé', texte: court(t), prio: .9, traduite: 1,
    donnees: [fil(['Guide', '/guide/']), { '@type': 'TechArticle', headline: 'Brancher un écran rond GC9A01 sur ESP32-C3 et y afficher un visage animé', description: t, inLanguage: 'fr', image: og, author: { '@type': 'Organization', name: 'Mokto', url: SITE + '/' } }, { '@type': 'FAQPage', mainEntity: faq.map(([q, r]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: r } })) }],
    corps: `${miettes(['Guide'])}<div class="guide"><h1>Écran rond GC9A01 et ESP32-C3 : le guide</h1>${s}</div>` }); }

// ---- le tuto d'integration ----
{ const titre = 'Ajouter un visage animé à un site ou un assistant IA : le tuto', t = 'Ajoute un visage animé qui parle à ton site, ton appli ou ton assistant IA : deux fichiers, trois lignes, des exemples à copier. Gratuit et open source.';
  page('/integrer/', { titre, texte: court(t), prio: .8, visage: true, donnees: [fil(['Mokto parle', '/lecteur/'], ['Tuto d\'intégration', '/integrer/']), { '@type': 'TechArticle', headline: titre, description: t, inLanguage: 'fr', image: og, author: { '@type': 'Organization', name: 'Mokto', url: SITE + '/' } }, { '@type': 'FAQPage', mainEntity: SOUCIS.map(([q, r]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: r } })) }],
    corps: miettes(['Mokto parle', '/lecteur/'], ['Tuto d\'intégration']) + integrer(DEPOT, persos.length) }); }

// ---- en anglais ----
const alt = `<link rel="alternate" hreflang="fr" href="${SITE}/"><link rel="alternate" hreflang="en" href="${SITE}/en/"><link rel="alternate" hreflang="x-default" href="${SITE}/en/">`;
{ const t = `Free animated faces and robot eyes for ESP32 and round GC9A01 displays. ${persos.length} characters, ${modeles.length} eye styles, a web editor and flasher, 3D printable shells. No coding.`;
  page('/en/', { langue: 'en', alt, titre: 'Mokto: animated faces and robot eyes for ESP32 round displays', texte: court(t), prio: .9, imgs: [og], donnees: [{ '@type': 'WebApplication', name: 'Mokto', url: SITE + '/', description: t, applicationCategory: 'DesignApplication', operatingSystem: 'Chrome, Edge', offers: { '@type': 'Offer', price: 0, priceCurrency: 'EUR' }, sameAs: DEPOT }],
    corps: `<h1>Animated faces and robot eyes for round displays</h1><p class="gros">${e(t)}</p><p>Pick a face, plug in your board, click send. The app is available in English and Spanish.</p><div class="l"><a class="bt go" href="/?langue=en">Open Mokto</a><a class="bt" href="${DEPOT}">Source on GitHub</a><a class="bt" href="/lecteur/?langue=en">Talking face demo</a></div>
<h2>What you need</h2><ul><li>An ESP32-C3 SuperMini, ESP32, ESP32-S3 or ESP32-C6 board</li><li>One round 1.28" GC9A01 display, 240 × 240, or two for one eye on each</li><li>Eight female to female jumper wires, a USB data cable, Chrome or Edge</li></ul>
<h2>Wiring: GC9A01 to ESP32-C3 SuperMini</h2><table><thead><tr><th>Display</th><th>Board</th><th>Role</th></tr></thead><tbody>${[['VCC', '3V3', 'power, never 5V'], ['GND', 'GND', 'ground'], ['SCL', '4', 'clock'], ['SDA', '6', 'data'], ['DC', '3', 'data or command'], ['CS', '7', 'select (5 for the second display)'], ['RST', '10', 'reset'], ['BL', '3V3', 'backlight, optional']].map(r => '<tr>' + r.map(c => `<td>${c}</td>`).join('') + '</tr>').join('')}</tbody></table>
<h2>A face for your AI assistant</h2><p>The web player is a single file with no dependency. The mouth follows the sound, the eyes follow the pitch of the voice, and there are states for listening, thinking, speaking, done and error. It is open source under MPL 2.0, so you can ship it in any product. <a href="${DEPOT}/blob/main/docs/lecteur.md">Documentation (French)</a>.</p>
<h2>Faces</h2><div class="grille">${persos.slice(0, 4).concat(persos.slice(10, 18), persos.filter(d => ['Igloo', 'Pixou', 'Zibulon', 'Tisonnin'].includes(d.nom))).map(d => vigV(d).replace('visage animé Mokto', 'animated face by Mokto')).join('')}</div><p><a href="/visages/">See all ${persos.length} faces</a></p>
<h2>Eyes</h2><div class="grille">${['Robot', 'Kawaii', 'Chat', 'Dragon', 'Galaxie', 'Manga', 'Pixel', 'Brasier'].map(n => vigY(modeles.find(m => m.nom === n)).replace('Yeux animés', 'Animated eyes')).join('')}</div><p><a href="/yeux/">See all ${modeles.length} eye styles</a></p>
<h2>Licence</h2><p>The code is open source (AGPL-3.0, and MPL 2.0 for the web player). Mokto characters and shells are CC BY-NC-SA 4.0: free for personal use with credit, not for sale. For commercial use, write to <a href="mailto:contact@moktofaces.com">contact@moktofaces.com</a>.</p>` }); }

// ---- le plan du site, et le resume pour les IA ----
for (const [a, prio] of [['/', 1], ['/lecteur/', .8], ['/coques/', .8]]) routes.push({ u: SITE + a, prio, imgs: [] });
writeFileSync('public/sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n' + routes.sort((a, b) => b.prio - a.prio).map(r => `<url><loc>${r.u}</loc>${r.imgs.map(i => `<image:image><image:loc>${i}</image:loc></image:image>`).join('')}</url>`).join('\n') + '\n</urlset>\n');
writeFileSync('public/llms.txt', `# Mokto

> Mokto (moktofaces.com) est un site gratuit et open source pour créer des visages et des yeux animés, et les afficher sur un écran rond GC9A01 (240 × 240, 1,28 pouce) relié à une carte ESP32. Mokto is a free, open source web app to design animated faces and robot eyes and flash them to an ESP32 with a round GC9A01 display, with no coding.

- ${persos.length} personnages originaux, ${modeles.length} modèles d'yeux, ${M.COQUES.length} coques à imprimer en 3D, plus les créations de la communauté.
- Cartes : ESP32-C3 SuperMini (conseillée et essayée), ESP32, ESP32-S3, ESP32-C6. Un ou deux écrans. Envoi par USB depuis Chrome ou Edge, puis par wifi.
- Un lecteur web, \`<mokto-visage>\`, donne un visage à un assistant IA, un site ou une appli : la bouche suit le son, les yeux suivent l'intonation. Sans dépendance, licence MPL 2.0.
- Licences : code AGPL-3.0 (lecteur et moteur de dessin MPL 2.0). Personnages et coques CC BY-NC-SA 4.0 : usage personnel gratuit en citant Mokto, pas de vente sans accord (contact@moktofaces.com).
- Projet en bêta.

## Pages
- [L'appli](${SITE}/) : galerie, éditeur, envoi sur la carte
- [Visages](${SITE}/visages/) : tous les personnages originaux
- [Yeux](${SITE}/yeux/) : tous les modèles d'yeux
- [Guide de montage](${SITE}/guide/) : pièces, câblage GC9A01 vers ESP32-C3, dépannage
- [Mokto parle](${SITE}/lecteur/) : le visage qui suit la voix
- [Tuto d'intégration](${SITE}/integrer/) : mettre un visage animé dans un site, une appli ou un assistant IA, avec du code à copier
- [Coques 3D](${SITE}/coques/) : l'atelier des coques à imprimer
- [English](${SITE}/en/) : overview and wiring in English

## Docs
- [Code source](${DEPOT})
- [Intégrer un visage](${DEPOT}/blob/main/docs/lecteur.md)
- [Commander un Mokto par le wifi](${DEPOT}/blob/main/docs/acces.md)

## Personnages
${persos.map(d => `- [${d.nom}](${SITE}${vis(d)}) : ${VISAGES[d.nom]}`).join('\n')}

## Yeux
${modeles.map(m => `- [${m.nom}](${SITE}${oeil(m)}) : ${YEUX[m.nom]}`).join('\n')}
`);
if (refaire) writeFileSync(marque, empreinte);
export const bilan = { persos: persos.map(d => d.nom), modeles: modeles.map(m => m.nom), pages: routes.length };

{
const F = Mokto, N = F.N, U = F.U, $ = i => document.getElementById(i), MAX = 24;
const el = (t, p = {}, ...c) => { const e = Object.assign(document.createElement(t), p); e.append(...c); return e; };
const lire = (k, d) => { try { return JSON.parse(localStorage.getItem('mokto.' + k) ?? localStorage.getItem('frim.' + k)) ?? d; } catch { return d; } };
const ecrire = (k, v) => { let ok = true; try { localStorage.setItem('mokto.' + k, JSON.stringify(v)); } catch { ok = false; } if (k === 'cfg' || k === 'carte3' || k === 'hcarte') synchro(); return ok; };
const cle = d => d.nom + '|' + d.auteur + '|' + d.fond.length + d.fond.slice(0, 900) + d.devant.slice(0, 300) + JSON.stringify([d.pal, d.yeux, d.bouche, d.coque, d.grain ?? 1]);
let tm; const dire = s => { const m = $('msg'); m.textContent = s; m.hidden = false; m.hidePopover?.(); m.showPopover?.(); clearTimeout(tm); tm = setTimeout(() => { m.hidden = true; m.hidePopover?.(); }, 5000); };      // popover : passe devant une fenetre ouverte (la fiche)
const choix = (boite, noms, sel, f) => (typeof boite === 'string' ? $(boite) : boite).replaceChildren(...noms.map((n, i) => { const b = el('button', { textContent: n, onclick: () => f(i) }); b.setAttribute('aria-pressed', i === sel); return b; }));

// ---------- menu a recherche : une fenetre avec un champ, des genres et des tuiles. l : [{ nom, cat, mots, sous, vig, ici, f }], vig fait la vignette quand la tuile arrive a l'ecran ----------
const plat = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(), catsM = {};
function menuRecherche({ titre, quoi, l, plus = [], large }) {
  const d = $('menu-c') ?? document.body.appendChild(el('dialog', { id: 'menu-c', className: 'choix-yeux', onclick: e => { if (e.target === d) d.close(); } }));
  const cats = ['Tous', ...new Set(l.map(x => x.cat).filter(Boolean))], b = el('div', { className: 'tuiles2' + (large ? '' : ' serre'), role: 'group', ariaLabel: titre }), vide = el('p', { className: 'note', textContent: 'Rien ne correspond à ta recherche.' });
  const ch = el('input', { type: 'search', placeholder: 'Chercher ' + quoi, ariaLabel: 'Chercher ' + quoi, autocomplete: 'off' }), tg = el('div', { className: 'l tags', role: 'group', ariaLabel: 'Genre' }), n = el('span', { className: 'note', role: 'status' }); let cat = cats.includes(catsM[titre]) ? catsM[titre] : 'Tous';
  const vu = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; vu.unobserve(e.target); const v = e.target.vig?.(); if (v) e.target.firstChild.replaceChildren(v); }), { root: d, rootMargin: '200px' });
  const tuiles = l.map(x => { const t = el('button', { onclick: () => { d.close(); x.f(); } }, el('i', { className: 'mv' }), el('span', { textContent: x.nom }), ...(x.sous ? [el('small', { textContent: x.sous })] : [])); t.setAttribute('aria-pressed', !!x.ici); t.vig = x.vig; t.cle = plat([x.nom, x.cat, x.mots, x.sous].filter(Boolean).flatMap(s => [s, Langue.T(s)]).join(' ')); t.cat = x.cat; return t; });
  const voir = () => {
    const m = plat(ch.value).split(/\s+/).filter(Boolean), r = tuiles.filter(t => (m.length || cat === 'Tous' || t.cat === cat) && m.every(w => t.cle.includes(w)));      // une recherche regarde dans tous les genres
    b.replaceChildren(...r); r.forEach(t => { if (!t.firstChild.firstChild) vu.observe(t); }); vide.hidden = r.length > 0; n.textContent = r.length + ' sur ' + l.length;
    tg.replaceChildren(...cats.map(c => { const k = el('button', { textContent: c, onclick: () => { cat = catsM[titre] = c; ch.value = ''; voir(); } }); k.setAttribute('aria-pressed', !m.length && c === cat); return k; })); tg.hidden = cats.length < 3;
  };
  ch.oninput = voir; ch.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); if (ch.value.trim()) b.firstChild?.click(); } };
  d.onclose = () => vu.disconnect(); d.replaceChildren(el('div', { className: 'm-tete' }, el('div', { className: 'e-ligne' }, el('h2', { textContent: titre }), el('button', { className: 'rondb', ariaLabel: 'Fermer', textContent: '✕', onclick: () => d.close() })), el('div', { className: 'm-ch' }, ch, n), ...plus, tg), b, vide);
  if (!d.open) d.showModal(); voir(); d.scrollTop = 0; if (matchMedia('(pointer:fine)').matches) ch.focus(); else b.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'center' });      // au doigt, pas de clavier qui cache tout
}
const boutonMenu = (texte, f) => el('button', { className: 'avec menu-b', ariaHasPopup: 'dialog', onclick: f }, dessin('loupe'), texte);

// ---------- pictos : un dessin, et son nom pour les lecteurs d'ecran et au survol ----------
const TRACES = { loupe: 'M10.5 4a6.5 6.5 0 1 0 .01 0M15.5 15.5 21 21', plus: 'M12 4v16M4 12h16', doux: 'M3 18c9 0 9-12 18-12', sec: 'M3 18h9V6h9', rebond: 'M3 19C6 2 9 2 11 12q2-9 4-2 2-5 6-2', tremble: 'M2 12l3-6 3 12 3-12 3 12 3-12 3 12 2-6', boucle: 'M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.3L4 15M4 20v-5h5', fois1: 'M4 12h13M12 6l6 6-6 6M21 5v14', gauche: 'M20 12H5M11 6l-6 6 6 6', droite: 'M4 12h15M13 6l6 6-6 6',
  main: 'M5 3l14 8-6 2-2.5 6ZM13 13l6 6', double: 'M4 4h11v11H4ZM9 15v5h11V9h-5M14.5 12v5M12 14.5h5', monter: 'M12 20V5M6 11l6-6 6 6', descendre: 'M12 4v15M6 13l6 6 6-6', 
  trait: 'M4 19Q7 5 20 5M4 19h.01M20 5h.01', rond: 'M12 3.5a8.5 8.5 0 1 0 .01 0', carre: 'M4 5h16v14H4Z', triangle: 'M12 4l9 16H3Z', etoile: 'M12 3l2.8 6 6.4.7-4.8 4.4 1.4 6.4L12 17.3l-5.8 3.2 1.4-6.4L2.8 9.7 9.2 9Z', coeur: 'M12 20C2 13 3 5 8 5q3 0 4 3 1-3 4-3c5 0 6 8-4 15Z', plein: 'M12 3.5a8.5 8.5 0 1 0 .01 0M6 12h12M7.5 8h9M7.5 16h9', echange: 'M4 8h14l-4-4M20 16H6l4 4', ok: 'M4 12.5l5.5 5.5L20 6.5', simple: 'M8 4h8v16H8Z', rosace: 'M12 12V3M12 12l7.8-4.5M12 12l7.8 4.5M12 12v9M12 12l-7.8 4.5M12 12 4.2 7.5',
  annuler: 'M8 5 3.5 9.5 8 14M4 9.5h10a5.5 5.5 0 0 1 0 11H9', retablir: 'M16 5l4.5 4.5L16 14M20 9.5H10a5.5 5.5 0 0 0 0 11h5', crayon: 'M4 20l1-5L16 4l4 4L9 19ZM13.5 6.5l4 4', gomme: 'M9 20 3.5 14.5 14 4l6.5 6.5L11 20ZM8.5 9.5l6.5 6.5M8 20h12', pot: 'M4 12 12 4l7 7-7.5 7.5ZM9 7 6.5 3.5M4.5 11.5h14M20.5 15.5q-2 3 0 4.5q2-1.5 0-4.5', pipette: 'M13 7l4 4M4 20l1-4 9-9 3 3-9 9ZM15 5l1.5-1.5 4 4L19 9',
  miroir: 'M12 3v18M9 7v10H3ZM15 7v10h6Z', derriere: 'M4 4h11v5M4 4v11h5M9 9h11v11H9Z', devant: 'M9 9V4h11v11h-5M4 9h11v11H4Z', oeil: 'M2 12q10-13 20 0q-10 13-20 0ZM12 9a3 3 0 1 0 .01 0', cube: 'M12 3l8 4.5v9L12 21l-8-4.5v-9ZM4 7.5l8 4.5 8-4.5M12 12v9', photo: 'M3 7h4l2-3h6l2 3h4v13H3ZM12 9.5a4 4 0 1 0 .01 0', neuf: 'M6 3h8l5 5v13H6ZM14 3v5h5M12.5 11.5v6M9.5 14.5h6', lire: 'M7 4l13 8-13 8Z', stop: 'M6 6h12v12H6Z', poubelle: 'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6', hasard: 'M4 4h16v16H4ZM8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01' };
const dessin = n => { const i = el('i', { className: 'pi' }); i.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + TRACES[n] + '"/></svg>'; return i; };      // traces ci-dessus seulement
const picto = (n, nom, p = {}, texte) => { const b = el('button', { ariaLabel: nom, ...p }, dessin(n), ...(texte ? [texte] : [])); b.classList.add(texte ? 'avec' : 'seul'); return b; };
const pictos = (boite, l, sel, f) => $(boite).replaceChildren(...l.map(([n, nom, texte], i) => { const b = picto(n, nom, { onclick: () => f(i) }, texte); b.setAttribute('aria-pressed', i === sel); return b; }));
// ---------- info-bulle : le nom d'un bouton en image, au survol, au clavier, et au toucher ----------
let bq; const bulle = e => { const b = e.target.closest?.('button.seul, button.nuance, #pal button, .vig'), z = $('bulle'); clearTimeout(bq); if (!b) { z.hidden = true; return; } z.textContent = b.ariaLabel || ''; z.hidden = !z.textContent; const r = b.getBoundingClientRect(), l = z.offsetWidth, h = z.offsetHeight; z.style.left = Math.max(8, Math.min(document.documentElement.clientWidth - l - 8, r.left + r.width / 2 - l / 2)) + 'px'; z.style.top = (r.top > h + 12 ? r.top - h - 8 : r.bottom + 8) + 'px'; if (e.pointerType === 'touch') bq = setTimeout(() => z.hidden = true, 1500); };
addEventListener('pointerover', bulle); addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) bulle(e); }); addEventListener('scroll', () => $('bulle').hidden = true, { passive: true }); addEventListener('click', e => { if (e.detail) bq = setTimeout(() => $('bulle').hidden = true, 900); });
const demander = (b, t) => { b.dataset.sur = 1; b.textContent = b.ariaLabel = t; b.className = 'go'; };
const LISTE = { Modifier: 'crayon', Supprimer: 'poubelle' };
// les boutons d'une carte. Une boite « l.menu = true » : le premier reste, les autres vont dans le menu « ... ». [nom, action, classe, { icone, note, coche }]
const boutonsDe = l => l.map(([n, f, k]) => LISTE[n] ? picto(LISTE[n], n, { className: k || '', onclick: f }) : el('button', { textContent: n, className: k || '', onclick: f }));
const enMenu = (nom, l, info) => Object.assign(l, { menu: true, nom, info });
function actions(l) {
  if (!l.menu || l.length < 2) return el('div', { className: 'l actions' }, ...boutonsDe(l));
  const [un, ...reste] = l, b = el('button', { className: 'seul pts', ariaLabel: 'Plus d\'actions pour ' + l.nom, textContent: '⋯', onclick: () => ouvrirActions(b, reste, l.info) }); b.setAttribute('aria-haspopup', 'dialog'); b.setAttribute('aria-expanded', 'false');
  return el('div', { className: 'actions une' }, ...boutonsDe([un]), b);
}
function ouvrirActions(b, l, info) {
  $('menu-a')?.remove(); const m = el('div', { id: 'menu-a', popover: 'auto', ariaLabel: b.ariaLabel }); m.setAttribute('role', 'dialog');
  m.append(...l.map(([n, f, k, o = {}]) => {
    const t = el('span', {}, n, ...(o.note ? [el('small', { textContent: o.note })] : [])), x = el('button', { className: k || '', onclick: e => { const avant = x.dataset.sur; f(e); if (x.dataset.sur === avant) m.hidePopover(); } }, ...(o.coche === undefined ? [dessin(o.icone ?? LISTE[n])] : []), t, ...(o.coche === undefined ? [] : [el('i', { className: 'inter' })]));
    if (o.coche !== undefined) { x.setAttribute('role', 'switch'); x.setAttribute('aria-checked', o.coche); } return x;
  }), ...(info ? [el('p', { textContent: info })] : []));
  m.addEventListener('toggle', e => { b.setAttribute('aria-expanded', e.newState === 'open'); if (e.newState !== 'open') m.remove(); }); b.after(m); $('bulle').hidden = true; m.showPopover();
  const r = b.getBoundingClientRect(), L = document.documentElement.clientWidth; m.style.left = Math.max(8, Math.min(L - m.offsetWidth - 8, r.right - m.offsetWidth)) + 'px'; m.style.top = Math.max(8, r.bottom + m.offsetHeight + 8 < innerHeight ? r.bottom + 6 : r.top - m.offsetHeight - 6) + 'px'; m.querySelector('button').focus({ focusVisible: false, preventScroll: true }); m.dataset.y = scrollY;
}
addEventListener('scroll', () => { const m = $('menu-a'); if (m && Math.abs(scrollY - m.dataset.y) > 4) m.hidePopover(); }, { passive: true });      // le doigt a vraiment fait defiler
const MINES = { neutre: '😐', content: '😊', fache: '😠', surpris: '😲', dodo: '😴' }, mine = h => (MINES[h.code] ? MINES[h.code] + ' ' : '') + h.nom;

// ---------- animation : seuls les visages visibles sont dessines, dans un temps limite par passage ----------
const acteurs = new Map(), calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
const noterVue = (k, marge) => new IntersectionObserver(l => { l.forEach(e => { const a = acteurs.get(e.target); if (a) a[k] = e.isIntersecting; }); if (calme) reveiller(); }, { rootMargin: marge });
const oeilPage = noterVue('vu', '0px'), oeilPres = noterVue('pres', '250px');      // pres : bientot a l'ecran, on le prepare avant qu'il arrive
// d : un visage, ou une fonction qui le donne. Un nouveau canvas attend d'etre a l'ecran, ou presque (preparerUn) ; l'humeur peut deja etre choisie.
function animer(cv, d) {
  let a = acteurs.get(cv); if (!a) { a = new F.Acteur(cv); a.t = performance.now(); a.pc += a.t; a.passe = 0; acteurs.set(cv, a); oeilPage.observe(cv); oeilPres.observe(cv); }
  a.aCharger = d; if (a.v) preparerUn(a); else if (calme) reveiller(); a.figer(a.humeur); return a;
}
function preparerUn(a) { const d = typeof a.aCharger === 'function' ? a.aCharger() : a.aCharger; a.aCharger = null; a.charger(d.fond instanceof Uint8Array ? d : F.ouvrir(d)); }
// un personnage : la coque 3D autour, l'ecran au milieu
function perso(cv, d) {
  let b = cv.parentElement; if (!b?.classList.contains('perso')) { b = el('div', { className: 'perso' }); cv.replaceWith(b); b.append(el('i'), cv); }
  b.firstChild.innerHTML = '<svg viewBox="0 0 200 210" aria-hidden="true">' + F.coque(d.coque) + '</svg>'; return b;      // couleurs et type deja verifies
}
const oublier = boite => boite.querySelectorAll('canvas').forEach(c => { oeilPage.unobserve(c); oeilPres.unobserve(c); acteurs.delete(c); });
// Un passage toutes les 40 ms, BUDGET ms de dessin au plus (un visage au moins). D'abord ceux qui attendent leur premier dessin, puis chacun son tour :
// le plus ancien en tete. Sur un appareil lent, les visages bougent moins souvent mais la page reste fluide. Sous une fenetre ouverte, rien ne bouge.
const BUDGET = 16; let der = 0, reveil = 0;
function passage(t) {
  const fin = performance.now() + BUDGET, devant = [...document.querySelectorAll('dialog[open]')].pop(), l = [...acteurs.values()], reste = () => performance.now() < fin; let fait = 0;
  for (const a of [...l.filter(a => a.aCharger && a.vu), ...l.filter(a => a.aCharger && !a.vu && a.pres)]) { if (fait && !reste()) return true; fait++; try { preparerUn(a); a.dessiner(); } catch (e) { console.warn('visage illisible :', e); } }
  if (calme) return false;
  const quand = a => (a.maitre ?? a).passe, tour = l.filter(a => a.vu && a.v && (!devant || devant.contains(a.cv))).map(a => [quand(a), a]).sort((x, y) => x[0] - y[0]);
  for (const [, a] of tour) { if (fait && !a.maitre && !reste()) break; fait++; a.passe = t; a.animer(t); }      // deux ecrans : le second suit toujours le premier
  return false;
}
const boucle = t => { if (t - der > 40) der = passage(t) ? 0 : t; requestAnimationFrame(boucle); };
function reveiller() { if (!reveil) reveil = requestAnimationFrame(t => { reveil = 0; if (passage(t)) reveiller(); }); }      // sans animation : seulement quand un visage attend
if (!calme) requestAnimationFrame(boucle);

// remix : un visage parti d'un autre garde le nom et l'auteur de celui-ci (site seulement, la carte l'ignore ; meme regle dans serveur/index.js)
// categories d'un visage : celles choisies par l'auteur (meme liste dans serveur/index.js), plus celles qui se deduisent du visage
F.TAGS = ['Monstres', 'Animaux', 'Robots', 'Héros', 'Pop culture', 'Fêtes', 'Mignons', 'Pixel art'];
const lireTags = l => Array.isArray(l) ? [...new Set(l.filter(t => F.TAGS.includes(t)))].slice(0, 4) : [];
function tagsDe(d) {
  const t = new Set(d.tags ?? []), k = d.coque?.type, m = (d.yeux ?? []).map(o => o.modele?.tpl), genre = g => F.TEMPLATES.some(x => x.genre === g && m.includes(x.nom));
  if (k === 3 || genre('Robots')) t.add('Robots'); if ([2, 8, 9, 10, 11, 22, 23, 24, 25, 26, 27, 28].includes(k) || genre('Animaux')) t.add('Animaux'); if ([4, 5, 7].includes(k)) t.add('Fêtes'); if (m.includes('Pixel') || d.grain > 1) t.add('Pixel art');
  return t;
}
{ const v0 = F.verifier; F.verifier = d => { const r = v0(d), s = d?.source; if (r) { const t = lireTags(d?.tags); if (t.length) r.tags = t; } if (r && s && typeof s === 'object') { const t = v => String(v ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 24), nom = t(s.nom), auteur = t(s.auteur); if (nom) r.source = { ...(Number.isInteger(s.id) && s.id > 0 ? { id: s.id } : {}), nom, auteur: auteur || 'Anonyme' }; } return r; }; }
const dapres = d => d.source ? 'd\'après « ' + d.source.nom + ' » de ' + d.source.auteur : '';
// ---------- donnees ----------
// la selection garde le numero des visages de la communaute (vid), pour dire a leur auteur qu'ils sont partis sur une carte
const deCarte = x => { const v = F.verifier(x); if (v && Number.isInteger(x.vid)) v.vid = x.vid; return v; };
let base = [], com = [], mes = lire('mes', []).map(F.verifier).filter(Boolean), carte = lire('carte3', []).map(deCarte).filter(Boolean), courant = null, humeur = 0, depot = null, moi = null, ident = null;
const dansCarte = d => carte.findIndex(c => cle(c) === cle(d));

// ---------- galerie ----------
let vueH = null;                                    // la fiche montre un visage (courant) ou une humeur de la communaute (vueH)
function ouvrirFiche() { if (!$('fiche').open) $('fiche').showModal(); }
// partage : chaque visage en ligne a son adresse, /v/k7x2p9ab ou /v/Boulon (serveur/partage.js)
const adresseDe = d => heberge ? null : d.id ? d.info?.statut === 'public' && d.info.code ? location.origin + '/v/' + d.info.code : null : d.ref && !d.cache ? location.origin + '/v/' + encodeURIComponent(d.ref) : null;
const partager = d => tenter(async () => {
  const url = adresseDe(d); if (!url) return;
  if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ title: d.nom + ', par ' + d.auteur, url }); } catch (e) { if (e.name !== 'AbortError') throw e; } return; }      // telephone : la fenetre de partage habituelle
  try { await navigator.clipboard.writeText(url); } catch { prompt(Langue.T('Copie ce lien :'), url); return; }      // presse-papier refuse par le navigateur
  const b = $('partage'); b.classList.add('ok'); b.querySelector('span').textContent = 'Lien copié'; clearTimeout(tpart); tpart = setTimeout(finPartage, 2500); dire('Lien copié. Colle-le où tu veux.');
});
let tpart; const finPartage = () => { $('partage').classList.remove('ok'); $('partage').querySelector('span').textContent = 'Partager'; };
$('partage').onclick = () => partager(courant);
// la page du lecteur : il bouge avec le son, et s'emporte. Les personnages connus n'y vont pas (aucune licence n'est donnee dessus), ni la creation d'un autre s'il n'a pas donne son accord.
let mesIds = null;      // les numeros de mes visages : deux comptes peuvent avoir le meme pseudo
const aMoi = d => !!moi && (d.id && mesIds ? mesIds.has(d.id) : d.auteur === moi.pseudo), accepte = d => !!d.info?.visage?.parle;
function majParler() { const d = courant; $('f-parler').hidden = !!vueH || !d || (d.tags ?? []).includes('Pop culture') || (!!d.id && !aMoi(d) && !accepte(d)); }
// un remix ne s'emporte que si l'original le peut aussi
async function peutParler(d) {
  const s = d.source; if (!s || (d.id && !aMoi(d))) return;      // celui d'un autre : le serveur l'a controle quand il a donne son accord
  if (!s.id) { const o = base.find(x => x.ref === s.nom || x.nom === s.nom); if (!o || (o.tags ?? []).includes('Pop culture')) throw new Error('il part de « ' + s.nom + ' », un personnage connu : aucun droit n\'est donné dessus'); return; }
  const o = recus([await api('visage?id=' + s.id)].filter(Boolean))[0]; if (!o || !(aMoi(o) || accepte(o))) throw new Error('« ' + s.nom + ' », dont il part, est de ' + s.auteur + ', qui n\'a pas accepté cette utilisation');
}
$('f-parler').onclick = () => tenter(async () => {
  await peutParler(courant);
  try { const { nom, auteur, pal, fond, devant, grain, yeux, coque, bouche, zoom, tags } = F.verifier(courant); sessionStorage.setItem('mokto.lecteur', JSON.stringify({ nom, auteur: courant.auteur ?? auteur, pal, fond, devant, grain, yeux, coque, bouche, zoom, tags: courant.tags ?? tags, source: courant.source, mien: courant.auteur !== 'Mokto' && (!courant.id || aMoi(courant)) })); } catch { return dire('Ce navigateur bloque la mémoire du site : le visage n\'a pas pu passer.'); }
  location.href = 'lecteur/';
});
let lienVu = null; { const m = /^\/v\/(.+)$/.exec(location.pathname); if (m) { try { lienVu = decodeURIComponent(m[1]); } catch { lienVu = ' '; } history.replaceState(null, '', '/' + location.hash); } }
const ouvrirLien = () => tenter(async () => {
  const r = lienVu; if (r === null) return; lienVu = null;
  const d = /^[a-z0-9]{8}$/.test(r) ? recus([await api('visage?code=' + r)].filter(Boolean))[0] : base.find(x => x.ref === r && !x.cache);
  if (d) montrer(d, 1); else dire('Ce visage n\'est plus publié. En voici d\'autres.');
});
function montrer(d, ouvrir) {
  vueH = null; $('z-hum').hidden = false; $('aut').hidden = false;
  courant = d; perso($('grand'), d); $('modele').hidden = !d.coque.modele; if (d.coque.modele) $('modele').href = d.coque.modele; $('rap').hidden = true; $('signaler').hidden = !d.id || !!window.claude?.use; $('nom').translate = !d.id; $('nom').textContent = d.nom; $('aut').replaceChildren(d.info?.profil && !heberge ? el('a', { href: '#profil/' + d.info.profil, textContent: 'par ' + d.auteur }) : 'par ' + d.auteur); $('aut').append(...votes(d.info)); majAime();
  const a = animer($('grand'), vu(d)); a.humeur = humeur; if (calme) a.figer(humeur); majAjout(); majModif(); $('ajout-yeux').hidden = !yeuxG; $('f-yeux').hidden = $('f-plus').hidden = false; $('f-yeux').setAttribute('aria-pressed', yeuxG);
  $('partage').hidden = !adresseDe(d); majParler(); finPartage(); majCoeur(); majFicheX(d); if (ouvrir) ouvrirFiche();
}
// ---- la galerie des yeux : les modeles de base et les tiens, sur fond noir ; on voit les visages qui les ont, ou on les pose sur son visage ----
function grilleYeux(m) {
  const d0 = base[0]; if (!d0) return; const tous = [...base, ...com];
  const l = yeuxTrouves(m); oublier($('g-yeux2')); $('etat-yeux').hidden = l.length > 0;
  $('g-yeux2').replaceChildren(...l.map(t => {
    const nom = t.m ? (t.m.tpl === F.DESSINE ? 'Dessinés au crayon' : t.m.tpl) : 'Classique', n = tous.filter(d => nomYeux(d) === nom).length, cv = el('canvas', { ariaHidden: 'true' });
    const d = () => yeuxSeuls({ ...d0, yeux: d0.yeux.map(o => { const e = { ...o, blanc: '#ffffff', iris: '#3a9be0' }; delete e.modele; delete e.humeurs; return t.m ? { ...e, modele: structuredClone(t.m) } : e; }) });
    const k = el('div', { className: 'carte g yeux-c' }, el('div', { className: 'h-yeux' }, cv), el('div', { className: 'bas' }, el('button', { className: 'voir', textContent: t.nom, onclick: () => ouvrirOeil(t, d(), nom, n) })));
    const a = animer(cv, d); a.humeur = 0; return k;
  }));
}
const yeuxTrouves = m => [...yeuxBase(), ...yeuxMiens()].filter(t => !m || (t.nom + ' ' + Langue.T(t.nom)).toLowerCase().includes(m));
function ouvrirOeil(t, d, nom, n) {                   // la fiche d'une paire d'yeux
  $('o-nom').textContent = t.nom; $('o-sous').textContent = t.sous[0].toUpperCase() + t.sous.slice(1) + (n ? ', sur ' + n + ' visage' + (n > 1 ? 's' : '') : ''); $('o-voir').hidden = !n;
  $('o-voir').onclick = () => { yeuxF = nom; $('oeil').close(); location.hash = 'visages'; }; $('o-poser').onclick = () => poserYeuxEd(t);
  const a = animer($('o-cv'), d); a.humeur = 0; if (calme) a.figer(0); $('oeil').showModal();
}
$('o-fermer').onclick = () => $('oeil').close(); $('oeil').onclick = e => { if (e.target === $('oeil')) $('oeil').close(); };
function poserYeuxEd(t) {
  memo(); if (!ed.yeux.length) ed.yeux = [{ ...OEIL, x: 35, cote: -1 }, { ...OEIL, x: 85, cote: 1 }];
  for (const o of ed.yeux) { if (t.m) o.modele = structuredClone(t.m); else delete o.modele; }
  tout(); garder(); location.hash = 'editeur'; dire('Yeux « ' + t.nom + ' » posés sur ton visage. La flèche ↶ les enlève.');
}
// ---- dans la fiche : l'original d'un remix, ses yeux, ses remix, et la retouche de l'admin ----
const nomYeux = d => { const t = d.yeux?.[0]?.modele?.tpl; return !d.yeux?.length ? null : !t ? 'Classique' : t === F.DESSINE ? 'Dessinés au crayon' : t; };
let yeuxF = null;                                     // filtre de la galerie : les visages qui ont ces yeux
function majFicheX(d) {
  const s = d.source, o = s && !s.id && s.auteur === 'Mokto' ? base.find(b => b.ref === s.nom) : null;
  $('f-src').hidden = !s; if (s) $('f-src').replaceChildren('D\'après ', el('button', { className: 'lien', textContent: '« ' + s.nom + ' » de ' + s.auteur, onclick: () => tenter(async () => { const v = o ?? (s.id ? recus([await api('visage?id=' + s.id)].filter(Boolean))[0] : null); if (v) montrer(v); else dire('L\'original n\'est plus publié.'); }) }));
  const ny = nomYeux(d), cv = el('canvas', { ariaHidden: 'true' }); oublier($('f-ses-yeux'));
  $('f-ses-yeux').replaceChildren(...(ny ? [el('button', { onclick: () => { yeuxF = ny; $('fiche').close(); filtreG = 'Visages'; location.hash = 'visages'; filtrer(); } }, el('div', { className: 'h-yeux' }, cv), el('span', {}, 'Ses yeux : ' + ny, el('small', { textContent: 'voir les visages qui les ont' })))] : []));
  if (ny) { const a = animer(cv, yeuxSeuls(d)); a.humeur = humeur; if (calme) a.figer(humeur); }
  $('f-remix').hidden = true;
  if (d.id || d.ref) api(d.id ? 'remix?id=' + d.id : 'remix?base=' + encodeURIComponent(d.ref)).then(l => {
    if (courant !== d) return; const r = recus(l); $('f-remix').hidden = !r.length; $('f-remix-t').textContent = 'Ses remix (' + r.length + ')'; oublier($('f-remix-l'));
    $('f-remix-l').replaceChildren(...r.map(v => { const c = el('canvas', { className: 'rond' }); animer(c, v); return el('button', { title: v.nom + ', par ' + v.auteur, onclick: () => montrer(v) }, c, el('span', { textContent: v.nom })); }));
  }).catch(() => {});
  const i = d.info, L = i?.statut === 'public' ? { non: 'Pas de remix', oui: 'Remix sans vente', vente: 'Remix avec vente' }[i.licence] : null;
  $('f-licence').hidden = !L; $('f-licence').firstChild.textContent = L ?? '';
  majAdminF(d); majModF(d.id, d.info?.statut, 'moderer', d.auteur, d.info);
}
// accepter, refuser ou retirer un visage, publier une humeur sans attendre les votes ou la retirer, depuis sa fiche : moderateurs et admin. Le serveur refuse de toute facon les autres.
const modo = () => !!moi && ['admin', 'moderateur'].includes(moi.role);
function majModF(id, statut, action, pseudo, i) {      // i : les informations d'un visage (sa date, et si c'est une nouvelle version)
  const visage = action === 'moderer', version = i?.version ? { version: true } : {}; $('fp-t').textContent = visage ? 'Accepter : il marche et n\'est pas choquant' : 'Publier sans attendre les votes'; $('fp-pq').hidden = visage; $('fp-ok').textContent = visage ? i?.version ? 'Accepter la nouvelle version' : 'Accepter et publier' : 'Publier maintenant';
  $('fm-refus').hidden = !visage || statut !== 'attente'; $('fm-ok').hidden = $('fm-note').hidden = !!i?.version; $('fm-t').textContent = visage && statut === 'attente' ? 'Refuser ou retirer' : 'Retirer';
  $('fm-refus').onclick = () => tenter(async () => { await api(action, { id, faire: 'refuse', motif: $('fm-motif').value, texte: $('fm-texte').value, ...version }); $('fiche').close(); dire('Visage refusé.'); await apresMod(); });
  const enLigne = ['public', 'attente'].includes(statut); $('fp-z').hidden = statut !== 'attente'; $('fp-texte').value = ''; $('fp-motif').selectedIndex = 0;
  $('fp-ok').onclick = () => tenter(async () => { await api(action, { id, faire: 'public', ...(visage ? { maj: i.maj, ...version } : { motif: $('fp-motif').value, texte: $('fp-texte').value }) }); $('fiche').close(); dire(action === 'h-moderer' ? 'Humeur publiée.' : 'Visage publié.'); await apresMod(); });
  const bp = $('fm-pseudo'), dit = () => { delete bp.dataset.sur; bp.className = ''; bp.ariaLabel = null; bp.textContent = 'Refuser le pseudo « ' + pseudo + ' »'; }; dit();
  bp.onclick = () => { if (!bp.dataset.sur) return demander(bp, 'Confirmer : refuser « ' + pseudo + ' »'); tenter(async () => { const r = await api('pseudo-refuser', { id, genre: action === 'h-moderer' ? 'humeur' : 'visage', pseudo }); $('fiche').close(); dire('Pseudo remplacé par « ' + r.pseudo + ' ».'); await apresMod(); }); dit(); };
  $('f-mod').hidden = !modo() || !id || !enLigne; $('f-mod').open = false; $('fm-texte').value = '';
  $('fm-ok').onclick = () => tenter(async () => { await api(action, { id, faire: 'retire', motif: $('fm-motif').value, texte: $('fm-texte').value }); $('fiche').close(); dire('Retiré de la galerie.'); await apresMod(); });
}
const ouvrirMod = montre => { montre(); $('f-mod').open = true; $('f-mod').scrollIntoView({ block: 'nearest' }); };
const apresMod = async () => { await Promise.all([rafraichir(), majHumeurs()]); await majCompte(); if (mbVu) await chercherM(); };
const memes = (a, b) => JSON.stringify([...(a ?? [])].sort()) === JSON.stringify([...(b ?? [])].sort());
function majAdminF(d) {
  const ok = !!moi?.admin && !!(d.id || d.ref); $('f-admin').hidden = !ok; if (!ok) return;
  let tags = [...(d.tags ?? [])]; $('fa-nom').value = d.nom; $('fa-z-cache').hidden = $('fa-reset').hidden = !d.ref; $('fa-cache').checked = !!d.cache;
  $('fa-info').textContent = d.ref ? 'Visage de base « ' + d.ref + ' » : la retouche passe par-dessus le fichier, pour tout le monde. Le fichier ne change pas.' : 'Visage de la communauté, par ' + d.auteur + '.';
  const maj = () => $('fa-tags').replaceChildren(...F.TAGS.map(t => { const b = el('button', { textContent: t, onclick: () => { tags = tags.includes(t) ? tags.filter(x => x !== t) : [...tags, t].slice(-4); maj(); } }); b.setAttribute('aria-pressed', tags.includes(t)); return b; })); maj();
  $('fa-ok').onclick = () => tenter(async () => {
    const nom = $('fa-nom').value.trim();
    if (d.ref) { await api('b-retoucher', { ref: d.ref, nom, cache: $('fa-cache').checked, ...(memes(tags, d.orig.tags) ? {} : { tags }) }); await chargerRetouches(); }
    else { await api('meta', { id: d.id, nom, tags }); if (nom) d.nom = nom; if (tags.length) d.tags = tags; else delete d.tags; filtrer(); }
    montrer(d); dire('Enregistré.');
  });
  $('fa-reset').onclick = () => tenter(async () => { await api('b-retoucher', { ref: d.ref }); await chargerRetouches(); montrer(d); dire('Revenu comme dans le fichier.'); });
}
// les retouches de l'admin sur les visages de base : nom, categories, masque
async function chargerRetouches() {
  let l = []; try { l = await api('retouches'); } catch { return; }
  for (const d of base) { const r = l.find(x => x.ref === d.ref) ?? {}; d.nom = r.nom ?? d.orig.nom; d.cache = !!r.cache; const t = r.tags ?? d.orig.tags; if (t?.length) d.tags = [...t]; else delete d.tags; }
  filtrer(); ronde();
}
function montrerH(x) {
  const d = base[0]; if (!d) return; vueH = x; $('z-hum').hidden = true; $('modele').hidden = true; $('signaler').hidden = true; $('rap').hidden = true;
  $('nom').translate = true; $('nom').textContent = x.f.nom; $('aut').textContent = 'Une humeur, par ' + x.f.auteur + '. Elle marche sur tous les visages.'; $('aut').append(...votes(x)); $('modif').textContent = 'Partir de cette humeur'; $('modif').hidden = false; delete $('modif').dataset.sur; $('modif').className = ''; $('modif').ariaLabel = null;
  perso($('grand'), d); jouerH($('grand'), x.f, d); majAjout(); majCoeur(); $('partage').hidden = $('f-parler').hidden = $('ajout-yeux').hidden = $('f-yeux').hidden = $('f-plus').hidden = $('f-src').hidden = $('f-remix').hidden = $('f-admin').hidden = true; $('f-licence').hidden = $('aime').hidden = true; $('f-ses-yeux').replaceChildren(); majModF(x.id, x.statut, 'h-moderer', x.f.auteur); $('f-plus').hidden = $('signaler').hidden = !x.id || x.statut !== 'public' || !!window.claude?.use; ouvrirFiche();
}
$('fermer').onclick = () => $('fiche').close();
$('fiche').onclick = e => { if (e.target === e.currentTarget) e.currentTarget.close(); };      // clic a cote de la fiche
const nomsHum = () => F.HUMEURS.map(mine);
const majHum = () => {
  const noms = nomsHum(), prendre = i => { humeur = i; const a = acteurs.get($('grand')); a.humeur = i; if (calme) a.figer(i); majHum(); }, l = noms.map((_, i) => i).filter(i => noms.length < 9 || i < 5 || i === humeur); choix('hum', l.map(i => noms[i]), l.indexOf(humeur), i => prendre(l[i]));
  if (l.length < noms.length) $('hum').append(boutonMenu('Toutes (' + noms.length + ')', () => menuRecherche({ titre: 'Ses humeurs', quoi: 'une humeur', l: noms.map((nom, i) => ({ nom, ici: i === humeur, f: () => prendre(i) })) })));
  $('hum').append(el('a', { className: 'bt', href: '#humeurs', textContent: '+ Créer la tienne' }));
};
const majAjout = () => { const o = vueH ? enCarte(vueH.f) >= 0 : !!courant && dansCarte(courant) >= 0; $('ajout').textContent = o ? '✓ Dans ma sélection' : '+ Ma sélection'; $('ajout').title = o ? 'Touche pour la retirer' : ''; $('ajout').className = o ? '' : 'fort'; majSel(); $('envoi').hidden = !carte.length; $('nbc').hidden = !carte.length; $('nbc').textContent = carte.length; };
function vignette(d, f, extra) { const c = el('canvas', { className: 'rond' }), b = el('button', { className: 'carte', onclick: f }, c, el('span', {}, d.nom, el('small', { textContent: extra ?? d.auteur }))); perso(c, d); animer(c, d); return b; }
// carte de la galerie : la toucher ouvre la fiche, son bouton la met dans la selection ou l'en retire
const boutonsSel = new Set(), majSel = () => boutonsSel.forEach(b => b.isConnected ? b.maj() : boutonsSel.delete(b));
const SVG_COEUR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5S3 15 3 9a4.5 4.5 0 0 1 9-1.2A4.5 4.5 0 0 1 21 9c0 6-9 11.5-9 11.5z"/></svg>';
function boutonCoeur(cle, nom) {                       // garder dans ma collection ; null si l'element n'a pas d'adresse durable
  if (!cle || heberge) return []; const b = el('button', { className: 'coeur', onclick: () => aimer(cle, nom) }); b.innerHTML = SVG_COEUR;
  b.maj = () => { const o = coeurs.has(cle); b.setAttribute('aria-pressed', o); b.ariaLabel = o ? 'Retirer ' + nom + ' de tes favoris' : 'Mettre ' + nom + ' dans tes favoris'; }; b.maj(); boutonsSel.add(b); return [b];
}
// votes d'un visage ou d'une humeur publies : pouces et nombres ; rien s'il n'en a pas (visage de base, ou publie directement par la moderation)
const SVG_POUCE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10.5v10H3.5v-10zM7 10.5l4-7.5c1.7 0 2.8 1.2 2.5 2.9L12.9 9.5h5.6a2 2 0 0 1 2 2.4l-1.3 7a2 2 0 0 1-2 1.6H7"/></svg>';
const SVG_AIME = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10.5v10H3.5v-10zM7 10.5l4-7.5c1.7 0 2.8 1.2 2.5 2.9L12.9 9.5h5.6a2 2 0 0 1 2 2.4l-1.3 7a2 2 0 0 1-2 1.6H7"/></svg>';
function votes(i, court) {      // court : sur une petite carte
  if (i?.statut !== 'public') return []; if (i.aime === undefined) return i.pour || i.contre ? [pouces(i)] : [];
  const e = el('span', { className: 'votes' }), n = el('span', { className: 'pouce haut', role: 'img', ariaLabel: i.aime + ' J\'aime', title: i.aime + ' J\'aime' }); n.innerHTML = SVG_AIME; n.append(i.aime); if (i.aime) e.append(n); if (i.valide) e.append(el('span', { className: 'valide', title: 'Validé par la commu', textContent: court ? 'Validé' : 'Validé par la commu' })); return e.childNodes.length ? [e] : [];
}
// « J'aime ce visage » : une voix par compte, jamais pour soi (le serveur controle)
let mesAimes = new Set();
// « Remixer » : un visage publie dont l'auteur le permet, ou un personnage original de Mokto. Pas de bouton si l'auteur ne veut pas de remix.
const enLigneDe = d => d.info?.statut === 'public' && !d.info.version, permis = d => ['oui', 'vente'].includes(d.info?.licence);
function majModif() {
  const d = courant, autre = !heberge && !!d.id && !aMoi(d), b = $('modif'); if (vueH) return;
  b.hidden = autre && !(enLigneDe(d) && permis(d)); delete b.dataset.sur; b.className = ''; b.ariaLabel = null;
  b.textContent = !heberge && (autre || d.ref) && !connu(d) ? 'Remixer' : 'Partir de ce visage';
}
function majAime() {
  const d = courant, b = $('aime'), i = d?.info; b.hidden = !!vueH || i?.statut !== 'public' || !!i.version || heberge || aMoi(d); if (b.hidden) return;
  const o = mesAimes.has(d.id); b.setAttribute('aria-pressed', o); b.lastChild.textContent = o ? 'Tu aimes ce visage' : 'J\'aime ce visage';
}
$('aime').onclick = () => tenter(async () => {
  const d = courant; if (!moi) { $('fiche').close(); return versCompte('Connecte-toi pour dire que tu aimes ce visage.'); } $('aime').disabled = true;
  try { const r = await api('aimer', { id: d.id, oui: !mesAimes.has(d.id) }); if (r.oui) mesAimes.add(d.id); else mesAimes.delete(d.id); const neuf = r.valide && !d.info.valide; for (const c of new Set([d, ...com.filter(c => c.id === d.id)])) Object.assign(c.info, { aime: r.aime, valide: r.valide }); filtrer(); if (courant === d && !vueH) montrer(d); dire(neuf ? '« ' + d.nom + ' » est validé par la commu !' : r.oui ? 'C\'est noté, tu aimes « ' + d.nom + ' ».' : 'Ton « J\'aime » est retiré.'); } finally { $('aime').disabled = false; }
});
function pouces(i) {
  const p = (n, k) => { const e = el('span', { className: 'pouce ' + k, ariaHidden: 'true' }); e.innerHTML = SVG_POUCE; e.append(n); return e; };
  return el('span', { className: 'votes', role: 'img', ariaLabel: i.pour + ' pour, ' + i.contre + ' contre', title: i.pour + ' pour, ' + i.contre + ' contre' }, p(i.pour, 'haut'), p(i.contre, 'bas'));
}
function carteG(nom, sous, ouvrir, dedans, basculerSel, cle, bas) {
  const c = el('canvas', { className: 'rond' }), b = el('button', { className: 'sel', onclick: basculerSel });
  b.maj = () => { const o = dedans(); b.innerHTML = o ? SVG_OK : SVG_PLUS; b.setAttribute('aria-pressed', o); b.title = o ? 'Dans ta sélection' : 'Ajouter à ta sélection'; b.ariaLabel = o ? 'Retirer ' + nom + ' de ta sélection' : 'Ajouter ' + nom + ' à ta sélection'; };
  b.maj(); boutonsSel.add(b); return [el('div', { className: 'carte g' }, ...boutonCoeur(cle, nom), el('div', {}, c), el('div', { className: 'bas' }, el('button', { className: 'voir', onclick: ouvrir }, nom, ...(sous ? [el('small', { textContent: sous })] : []), ...(bas ?? [])), b)), c];
}
const SVG_PLUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v16M4 12h16"/></svg>', SVG_OK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.5l5.5 5.5L20 6.5"/></svg>';
// « yeux seuls » : le fond de couleur et la bouche disparaissent, les yeux agrandis sur fond noir (yeuxSeuls, plus bas)
let yeuxG = lire('yeuxG', false); const vu = d => yeuxG ? yeuxSeuls(d) : d;
const versionYeux = d => F.verifier(F.fermer({ ...yeuxSeuls(d), id: undefined, source: undefined, nom: (d.nom + ' · yeux').slice(0, 24), auteur: d.auteur }));
// le coeur : sur la carte dans la collection, dans la fiche pour la galerie
function grilleG(id, l) { oublier($(id)); $(id).replaceChildren(...l.map(d => { const [k, c] = carteG(d.nom, id === 'g-base' ? '' : d.auteur, () => montrer(d, 1), () => dansCarte(d) >= 0, () => basculer(d), id === 'g-gardes' && cleV(d), votes(d.info, true)); perso(c, d); animer(c, () => vu(d)); if (d.id) k.querySelector('.voir').translate = false; if (d.cache) k.classList.add('cache'); return k; })); }
function grilleH(id, l) { oublier($(id)); const d = base[0]; $(id).replaceChildren(...(d ? l : []).map(x => { const [k, c] = carteG(x.f.nom, x.f.auteur, () => montrerH(x), () => enCarte(x.f) >= 0, () => { if (enCarte(x.f) >= 0) retirerH(x.f); else poserH(x.f); }, id !== 'g-hum' && 'humeur:' + x.f.code, votes(x)); k.classList.add('hum'); perso(c, d); jouerH(c, x.f, d); return k; })); }
// ma collection : les coeurs (genre:ref) et ce qu'ils designent, charges a la connexion
let coeurs = new Set(), gardes = { base: [], visages: [], humeurs: [] }, packs = [];
const cleV = d => d.id ? 'visage:' + d.id : base.includes(d) ? 'base:' + (d.ref ?? d.nom) : null;
async function aimer(cle, nom) {
  if (!moi) { $('fiche').close(); return versCompte('Connecte-toi pour garder « ' + nom + ' » dans ta collection.'); }
  const [genre, ref] = [cle.slice(0, cle.indexOf(':')), cle.slice(cle.indexOf(':') + 1)], garder = !coeurs.has(cle);
  await tenter(async () => { await api('coeur', { genre, ref, garder }); if (garder) coeurs.add(cle); else coeurs.delete(cle); majSel(); majCoeur(); dire(garder ? '« ' + nom + ' » est dans ta collection.' : '« ' + nom + ' » est retiré de ta collection.'); chargerColl(); });
}
const cleFiche = () => vueH ? 'humeur:' + vueH.f.code : courant && cleV(courant);
function majCoeur() { const k = cleFiche(), o = !!k && coeurs.has(k); $('coeur').hidden = !k || heberge; $('coeur').setAttribute('aria-pressed', o); $('coeur').lastChild.textContent = o ? 'Dans mes favoris' : 'Favori'; }
$('coeur').onclick = () => { const k = cleFiche(); if (k) aimer(k, $('nom').textContent); };
async function chargerColl() {
  if (!moi) { coeurs = new Set(); gardes = { base: [], visages: [], humeurs: [] }; packs = []; }
  else await tenter(async () => { const [g, p] = await Promise.all([api('collection'), api('packs')]); gardes = { base: g.base, visages: recus(g.visages), humeurs: recuesH(g.humeurs) }; packs = p;
    coeurs = new Set([...g.base.map(n => 'base:' + n), ...g.visages.map(x => 'visage:' + x.id), ...g.humeurs.map(x => 'humeur:' + x.humeur.code)]); });
  majSel(); majCoeur(); majColl(); majPacks();
}
function majColl() {
  const v = [...base.filter(d => gardes.base.includes(d.nom)), ...gardes.visages], b = $('g-gardes'); oublier(b); $('ga-vide').hidden = v.length + gardes.humeurs.length > 0;
  grilleG('g-gardes', v); const h = el('div'); h.id = 'g-tmp'; document.body.append(h); grilleH('g-tmp', gardes.humeurs); b.append(...h.children); h.remove();
}
// packs : une selection enregistree, remise sur la carte en un clic
function chargerPack(k) { carte = k.visages.map(deCarte).filter(Boolean).slice(0, MAX); hcarte = fichesH(k.humeurs ?? []); ecrire('carte3', carte); ecrire('hcarte', hcarte); majCarte(); majCarteH(); location.hash = 'selection'; dire('Pack « ' + k.nom + ' » dans ta sélection. Il ne reste qu\'à l\'envoyer.'); }
function majPacks() {
  $('pk-oui').hidden = !moi; $('pk-non').hidden = !!moi || heberge; $('z-pk').hidden = heberge || !moi; $('pk-vide').hidden = packs.length > 0;
  $('pk-liste').replaceChildren(el('option', { value: '', textContent: packs.length ? 'Remplacer par un pack…' : 'Aucun pack enregistré' }), ...packs.map((k, i) => el('option', { value: i, textContent: k.nom }))); $('pk-liste').disabled = !packs.length;
  oublier($('g-packs')); $('g-packs').replaceChildren(...packs.map(k => {
    const vig = el('div', { className: 'vig' }); for (const d of k.visages.slice(0, 3)) { const v = F.verifier(d), c = el('canvas', { className: 'rond' }); if (v) { vig.append(c); perso(c, v); animer(c, v); } }
    return el('div', { className: 'pack' }, vig, el('b', {}, k.nom, el('small', { textContent: k.visages.length + (k.visages.length > 1 ? ' visages' : ' visage') + (k.humeurs?.length ? ', ' + k.humeurs.length + (k.humeurs.length > 1 ? ' humeurs en plus' : ' humeur en plus') : '') })),
      el('div', { className: 'l' }, el('button', { className: 'fort', textContent: 'Mettre dans ma sélection', onclick: () => chargerPack(k) }), el('button', { textContent: 'Supprimer', onclick: confirmer('Confirmer', () => tenter(async () => { await api('pack-supprimer', { id: k.id }); dire('Pack supprimé.'); chargerColl(); })) })));
  }));
}
$('pk-liste').onchange = e => { const k = packs[e.target.value]; e.target.value = ''; if (k) chargerPack(k); };
$('pk-garder').onclick = () => tenter(async () => {
  if (!carte.length) return dire('Ta sélection est vide : ajoute d\'abord des visages.'); const nom = $('pk-nom').value.trim() || Langue.T('Mon pack') + ' ' + (packs.length + 1), meme = packs.find(k => k.nom === nom);
  await api('pack', { id: meme?.id, nom, visages: carte, humeurs: hcarte }); $('pk-nom').value = ''; await chargerColl(); dire((meme ? 'Pack « ' + nom + ' » mis à jour.' : 'Pack « ' + nom + ' » enregistré dans ta collection.'));
});
function grille(id, l, f, extra) { oublier($(id)); $(id).replaceChildren(...l.map((d, i) => vignette(d, () => f(d, i), extra))); }
const majMes = () => { if (base.length) majPersosH(); $('z-mes').hidden = !mes.length; grille('g-mes', mes, d => { editer({ ...d }, null); location.hash = 'editeur'; }, ''); };
function basculer(d, garder) {
  const i = dansCarte(d); if (garder && i >= 0) return;
  if (i >= 0) carte.splice(i, 1); else if (carte.length >= MAX) return dire('Ta sélection est pleine : 24 visages maximum.'); else carte.push(deCarte({ ...d, vid: d.id ?? d.vid }));
  ecrire('carte3', carte); majCarte();
}
const basculerYeux = () => { yeuxG = !yeuxG; ecrire('yeuxG', yeuxG); filtrer(); if ($('fiche').open && courant && !vueH) montrer(courant); };
$('f-yeux').onclick = basculerYeux;
$('ajout-yeux').onclick = () => { const v = versionYeux(courant); if (dansCarte(v) < 0) basculer(v); dire('« ' + v.nom + ' » est dans ta sélection.'); };
$('ajout').onclick = () => { if (!vueH) return basculer(courant); if (enCarte(vueH.f) >= 0) retirerH(vueH.f); else poserH(vueH.f); };
$('modif').onclick = e => {
  if (vueH) { editerH(vueH.f); location.hash = 'humeurs'; return; }
  const b = e.currentTarget; if (lire('modifie', false) && !b.dataset.sur) return demander(b, 'Remplacer le dessin en cours ?');      // l'editeur n'a qu'un brouillon : il ne se perd pas sans le dire
  tenter(async () => {
    let c = courant; const mien = aMoi(c), remix = !heberge && !mien && !connu(c) && !!(c.id || c.ref);
    if (remix && c.id) { const v = recus([await api('visage?id=' + c.id)].filter(Boolean))[0]; if (!v || !permis(v)) { if (v && courant === c) montrer(v); throw new Error(v ? 'son auteur n\'autorise plus les remix' : 'ce visage n\'est plus publié'); } c = v; }      // son auteur a pu changer d'avis depuis que la page est ouverte
    editer({ ...c, nom: remix ? c.nom.slice(0, 18).trim() + ' remix' : c.nom, source: mien ? c.source : { id: c.id, nom: c.ref ?? c.nom, auteur: c.auteur } }, null); location.hash = 'editeur';
    if (remix) dire('C\'est ta copie. « ' + c.nom + ' » et ' + c.auteur + ' seront cités à côté de ton pseudo.');
  }).finally(() => { if (!vueH && courant) majModif(); });
};

// ---------- communaute : base partagee de la page hebergee par Claude, ou /api sur le site Mokto ----------
const api = async (a, corps) => {
  const r = await fetch('api/' + a, corps === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Mokto': '1' }, body: JSON.stringify(corps) });
  let j; try { j = await r.json(); } catch { throw new Error('serveur injoignable'); }
  if (!r.ok) { if (r.status === 401 && moi) { moi = null; majCompte(); } throw new Error(j.erreur || 'erreur inconnue'); }
  return j;
};
const tenter = async f => { try { return await f(); } catch (x) { dire('Ça n\'a pas marché : ' + (x?.message || 'erreur inconnue') + '.'); } };
const recus = l => l.map(x => { const v = F.verifier(x.visage); return v && { ...v, id: x.id, info: x }; }).filter(Boolean);
async function connecter() {
  if (window.claude?.use) {
    const db = await claude.use('db'); if (!db) throw 0;
    const q = db.collection('visages');
    q.orderBy('cree', 'desc').limit(200).onSnapshot(s => recevoir(s.docs.map(x => F.verifier(x.data())).filter(Boolean)), () => recevoir(null));
    return { envoyer: async d => { await q.doc(crypto.randomUUID()).set({ ...d, cree: Date.now() }); return 'Publié dans la galerie.'; } };
  }
  majCoques(); await rafraichir(); await majHumeurs(); await quiSuisJe().catch(() => {}); return null;
}
// deux onglets : les visages valides par la communaute, et les nouveautes (acceptes par la moderation, pas encore valides)
let suite = { 1: 0, 0: 0 }, ongletC = null;
const rafraichir = async () => { const [v, n] = await Promise.all([api('galerie?v=1'), api('galerie?v=0')]); suite = { 1: +(v.length === 24), 0: +(n.length === 24) }; recevoir(recus([...v, ...n])); };
$('plus').onclick = () => tenter(async () => { const o = ongletC, l = await api('galerie?v=' + o + '&p=' + suite[o]); suite[o] = l.length === 24 ? suite[o] + 1 : 0; const vus = new Set(com.map(c => c.id)); recevoir([...com, ...recus(l).filter(c => !vus.has(c.id))]); });
function recevoir(l) {
  if (!l) { $('etat-com').hidden = false; $('etat-com').textContent = "La galerie communautaire n'est pas joignable pour le moment. Tu peux utiliser les personnages Mokto."; return; }
  com = l; filtrer(); ronde();
}
// ---- les coques : celles de Mokto, et les recettes de la communaute (serveur/coques.js). L'atelier 3D les refabrique, ici on montre le personnage a ses couleurs. ----
let coques = [], coquesOuvertes = false;
const majCoques = async () => { try { const r = await api('coques'); coques = r.coques; coquesOuvertes = r.ouvert; } catch { return; } $('mc-ferme').hidden = coquesOuvertes; if (filtreG === 'Coques') filtrer(); };
const habiller = k => { const d = base.find(b => b.ref === k.coque.visage) ?? base[0]; return d && { ...d, nom: k.coque.nom, coque: { type: k.coque.type, couleur: k.coque.couleur, accent: k.coque.accent, modele: '' } }; };
const faitsC = c => { const n = t => c.objets.filter(o => o.type === t).length; return [Math.round(c.dim[2]) + ' mm de haut', plusieurs(n('ecran'), 'écran'), ...(n('trou') ? [plusieurs(n('trou'), 'trou ou ajout').replace('trou ou ajouts', 'trous ou ajouts')] : []), c.vider.on ? 'creuse' : 'pleine']; };
function coquesTrouvees(m) { const vues = new Set(), ok = t => !m || t.toLowerCase().includes(m); return [base.filter(d => !d.cache && !(d.orig.tags ?? []).includes('Pop culture') && !vues.has(d.coque.type) && vues.add(d.coque.type)).filter(d => ok(F.COQUES[d.coque.type] + ' ' + d.nom)), coques.filter(k => ok(k.coque.nom + ' ' + k.auteur))]; }
function carteC(d, nom, sous, f) { const c = el('canvas', { className: 'rond' }), k = el('div', { className: 'carte g' }, el('div', {}, c), el('div', { className: 'bas' }, el('button', { className: 'voir', onclick: f }, nom, ...(sous ? [el('small', { textContent: sous })] : [])))); perso(c, d); animer(c, d); return k; }
function grilleCoques(m) {
  const [formes, l] = coquesTrouvees(m); oublier($('g-formes')); oublier($('g-ccom')); $('z-ccom').hidden = !coquesOuvertes; if (!base.length) return;
  const deux = !m || 'mokto yeux deux écrans logo pixels'.includes(m) || Langue.T('Deux écrans, un œil sur chacun').toLowerCase().includes(m) ? [el('div', { className: 'carte g' }, el('div', {}, el('img', { src: 'coques/mokto-yeux.svg', alt: '', style: 'display:block;width:100%;max-width:200px;margin:auto' })), el('div', { className: 'bas' }, el('button', { className: 'voir', onclick: () => { location.href = 'coques/?p=Mokto%20Yeux'; } }, 'Mokto Yeux', el('small', { textContent: 'Deux écrans, un œil sur chacun' }))))] : [];
  $('g-formes').replaceChildren(...deux, ...formes.map(d => carteC(d, F.COQUES[d.coque.type], d.nom, () => { location.href = 'coques/?p=' + encodeURIComponent(d.ref); })));
  $('g-ccom').replaceChildren(...l.map(k => carteC(habiller(k), k.coque.nom, 'par ' + k.auteur, () => ouvrirCoque(k)))); $('etat-coques').hidden = l.length > 0; $('etat-coques').textContent = coques.length ? 'Aucune coque ne correspond à ta recherche.' : 'Encore aucune coque publiée. Fais la première dans l\'atelier 3D.';
}
function ouvrirCoque(k, retirer) {                      // sa fiche. retirer : la moderation choisit un motif
  const c = k.coque; $('fc-nom').textContent = c.nom; $('fc-sous').textContent = 'par ' + k.auteur + ', d\'après ' + c.visage; $('fc-faits').replaceChildren(...faitsC(c).map(t => el('li', { textContent: t })));
  perso($('fc-cv'), habiller(k)); animer($('fc-cv'), habiller(k)); $('fc-ouvrir').href = 'coques/?c=' + k.code; $('fc-ouvrir').hidden = k.statut !== 'public'; $('fc-signaler').hidden = k.statut !== 'public' || !!retirer;
  const choisir = (de, texte, f) => { $('fc-motif').replaceChildren(...[...$(de).options].map(o => o.cloneNode(true))); $('fc-texte').value = ''; $('fc-ok').textContent = texte; $('fc-choix').hidden = false; $('fc-ok').onclick = () => tenter(async () => { await f({ id: k.id, motif: $('fc-motif').value, texte: $('fc-texte').value }); $('f-coque').close(); }); };
  $('fc-choix').hidden = true; if (retirer) choisir('fm-motif', 'Retirer', async o => { await api('c-moderer', { ...o, faire: 'retire' }); dire('Coque retirée.'); await majCoques(); majCompte(); if (mbVu) chercherM(); });
  $('fc-signaler').onclick = () => { if (!moi) { $('f-coque').close(); return versCompte('Connecte-toi pour signaler.'); } choisir('rap-motif', 'Envoyer le signalement', async o => { await api('c-signaler', o); dire('Merci, le signalement est envoyé.'); }); };
  if (!$('f-coque').open) $('f-coque').showModal();
}
$('fc-fermer').onclick = () => $('f-coque').close();
// dans mon compte : mes coques, le vote, la moderation
async function majMesCoques() {
  const [l, at, sg, rt] = await Promise.all([api('c-mes'), api('c-attente'), modo() ? api('c-signales') : [], moi?.admin ? api('c-retires') : []]); if (!base.length) return;
  const agir = (a, c, t) => () => tenter(async () => { await api(a, c); dire(t); await majCoques(); majCompte(); }), de = l => l.map(k => ({ ...habiller(k), k })), titre = d => d.k.coque.nom;
  $('mc-vide').hidden = l.length > 0; $('mc-ferme').hidden = coquesOuvertes || !l.length;
  liste('g-mcoques', de(l), d => { const k = d.k; return enMenu(titre(d), [['Ouvrir', () => { location.href = 'coques/?m=' + k.id; }],
    ...(coquesOuvertes && k.statut === 'prive' && !(base.find(b => b.ref === k.coque.visage)?.orig.tags ?? []).includes('Pop culture') ? [['Proposer à la communauté', async () => { const r = await accepter(k.coque.nom, 'coque'); if (r) agir('c-soumettre', { id: k.id, regles: r.regles }, 'Soumise. La communauté peut voter.')(); }, '', { icone: 'monter' }]] : []),
    ...(['public', 'attente'].includes(k.statut) ? [['Retirer de la galerie', agir('c-retirer', { id: k.id }, 'La coque est de nouveau privée.'), '', { icone: 'descendre' }]] : []),
    ['Supprimer', confirmer('Confirmer la suppression', agir('c-supprimer', { id: k.id }, 'Coque supprimée.'))]], choixMod(k)); }, d => etat({ ...d.k, publie: null }, STATUTSH, 'Modifie-la nettement pour la soumettre à nouveau.'));
  const voir3d = d => ['Voir', () => ouvrirCoque(d.k)], sous = d => 'par ' + d.k.auteur + '. ' + faitsC(d.k.coque).join(', ') + (d.k.motifs ? '. Signalée : ' + d.k.motifs : '');
  $('c-z-vote').hidden = !at.length; aVoir.coques = at.length; majOnglets(); liste('c-vote', de(at), d => [voir3d(d), ['Pour', agir('c-voter', { id: d.k.id, pour: 1 }, 'Vote compté.')], ['Contre', agir('c-voter', { id: d.k.id, pour: 0 }, 'Vote compté.')]], sous);
  $('c-z-mod').hidden = !sg.length; liste('c-mod', de(sg), d => [[d.k.statut === 'attente' ? 'Publier' : 'Garder en ligne', agir('c-moderer', { id: d.k.id, faire: 'public', motif: 'verifie' }, 'Coque en ligne.'), 'fort'], ['Refuser', agir('c-moderer', { id: d.k.id, faire: 'refuse' }, 'Coque refusée.')], ['Retirer…', () => ouvrirCoque(d.k, true), 'go']], sous);
  liste('c-retires', de(rt), d => [['Remettre', agir('c-moderer', { id: d.k.id, faire: 'public' }, 'Coque remise en ligne.')]], d => 'par ' + d.k.auteur + '. Retirée par ' + (d.k.par ?? 'un ancien membre') + ' : ' + d.k.retrait);
}
// un onglet, une adresse ; « communaute » : les visages, ceux de la communaute d'abord (#humeurs est deja l'editeur d'humeurs)
const VUES = { galerie: 'Visages', visages: 'Visages', communaute: 'Visages', yeux: 'Yeux', 'galerie-humeurs': 'Humeurs', 'galerie-coques': 'Coques' }, FILTRES = ['Visages', 'Yeux', 'Humeurs', 'Coques'];
let filtreG = 'Visages', tagG = null;
function filtrer() {
  const m = $('cherche').value.trim().toLowerCase(), ok = d => (!tagG || tagsDe(d).has(tagG)) && (!yeuxF || nomYeux(d) === yeuxF) && (!m || (d.nom + ' ' + d.auteur).toLowerCase().includes(m)), l = com.filter(ok), lh = hcom.filter(x => !m || (x.f.nom + ' ' + Langue.T(x.f.nom) + ' ' + x.f.auteur).toLowerCase().includes(m)), lb = base.filter(d => ok(d) && (!d.cache || moi?.admin));
  const n = m ? [lb.length + l.length, yeuxTrouves(m).length, lh.length, coquesTrouvees(m).flat().length] : null;      // pendant une recherche, chaque onglet dit combien il en a
  choix('g-filtres', FILTRES.map((t, i) => n ? t + ' (' + n[i] + ')' : t), FILTRES.indexOf(filtreG), i => { location.hash = ['visages', 'yeux', 'galerie-humeurs', 'galerie-coques'][i]; });
  const v = filtreG === 'Visages'; $('z-visages').hidden = $('g-tags').hidden = !v; $('z-yeux').hidden = filtreG !== 'Yeux'; $('z-humeurs').hidden = filtreG !== 'Humeurs'; $('z-coques').hidden = filtreG !== 'Coques';
  $('g-tags').replaceChildren(...['Toutes', ...F.TAGS].map((t, i) => { const b = el('button', { textContent: t, onclick: () => { tagG = i ? t : null; filtrer(); } }); b.setAttribute('aria-pressed', (tagG ?? 'Toutes') === t); return b; }));
  { const y = el('button', { className: 'yeuxb', textContent: 'Yeux seuls', title: 'Sans le fond de couleur ni la bouche : les yeux sur fond noir', onclick: basculerYeux }); y.setAttribute('aria-pressed', yeuxG); $('g-tags').append(y); }
  if (yeuxF) { const b = el('button', { textContent: 'Yeux : ' + yeuxF + ' ✕', title: 'Enlever ce filtre', onclick: () => { yeuxF = null; filtrer(); } }); b.setAttribute('aria-pressed', true); $('g-tags').prepend(b); }
  const estV = d => !!d.info?.valide, lv = l.filter(estV), ln = l.filter(d => !estV(d)), oc = ongletC ?? (com.some(estV) ? 1 : 0); $('g-etat').hidden = !com.length || !!depot;
  choix('g-etat', ['Validés par la commu (' + lv.length + (suite[1] ? '+' : '') + ')', 'Nouveautés (' + ln.length + (suite[0] ? '+' : '') + ')'], oc ? 0 : 1, i => { ongletC = i ? 0 : 1; filtrer(); });
  const lc = depot ? l : oc ? lv : ln;
  if (v) { grilleG('g-base', lb); grilleG('g-com', lc); } else if (filtreG === 'Yeux') grilleYeux(m); else if (filtreG === 'Coques') grilleCoques(m); else grilleH('g-hum', lh);
  ongletC ??= com.length ? oc : null; $('plus').hidden = !suite[oc]; $('z-base').hidden = !lb.length;
  $('etat-hum').hidden = lh.length > 0; $('etat-hum').textContent = hcom.length ? 'Aucune humeur ne correspond à ta recherche.' : 'Encore aucune humeur publiée. Crée la première dans « Créer ».';
  $('etat-com').hidden = lc.length > 0; $('etat-com').textContent = com.length && !m && !tagG && !yeuxF ? oc ? 'Aucun visage validé pour l\'instant. Ouvre « Nouveautés » et dis lesquels tu aimes.' : 'Aucune nouveauté : tous les visages sont validés.' : com.length ? 'Aucun visage ne correspond' + (tagG ? ' à « ' + tagG + ' »' : ' à ta recherche') + '.' : "Encore aucun visage publié. Dessine le premier dans l'éditeur.";
}
$('cherche').oninput = filtrer;
$('signaler').onclick = () => { if (!moi) return versCompte('Connecte-toi pour signaler.'); $('rap').hidden = !$('rap').hidden; };
$('rap-ok').onclick = () => tenter(async () => { await api(vueH ? 'h-signaler' : 'signaler', { id: vueH ? vueH.id : courant.id, motif: $('rap-motif').value, texte: $('rap-texte').value }); $('rap').hidden = true; $('rap-texte').value = ''; dire('Merci, le signalement est envoyé.'); });

// ---------- humeurs : les officielles ajoutees apres les cinq premieres viennent du serveur ----------
const prendreHumeurs = r => { F.chargerHumeurs(r?.officielles, r?.alias); majHum(); };
prendreHumeurs(lire('humeurs', null));
async function majHumeurs() { try { const r = await api('humeurs'); prendreHumeurs(r); hcom = recuesH(r.communaute ?? []); filtrer(); majDepart(); const n = hcarte.length; hcarte = fichesH(hcarte); if (hcarte.length < n) ecrire('hcarte', hcarte); majCarteH(); ecrire('humeurs', { officielles: r.officielles, alias: r.alias }); } catch {} }
function listeMerge(l) {
  const recues = l.map(x => ({ ...x, f: F.verifierHumeur(x.humeur) })).filter(x => x.f); $('hm-vide').hidden = recues.length > 0; $('hm-aide').hidden = !recues.length || !moi?.admin; oublier($('g-merge'));
  const agir = (c, t, a = 'h-fusionner') => tenter(async () => { const r = await api(a, c); dire(t(r)); await majHumeurs(); majCompte(); });
  $('g-merge').replaceChildren(...recues.map(({ id, f, pour, contre, statut, motifs }) => {
    const c = el('canvas', { className: 'rond' }), nom = el('input', { id: 'hm-' + id, value: F.nomCarte(f.nom).replace(/[^a-z]/g, '').slice(0, 15), maxLength: 15, ariaLabel: 'Nom officiel, sans accent' }), vers = el('select', { id: 'hv-' + id, ariaLabel: 'Humeur officielle existante' }, ...F.HUMEURS.map(h => el('option', { value: h.code, textContent: h.nom })));
    const b = el('div', { className: 'carte' }, c, el('span', {}, f.nom, el('small', { textContent: f.code + ', par ' + f.auteur + ', ' + pour + ' pour, ' + contre + ' contre' + (statut === 'attente' ? ', en vote' : '') + (motifs ? '. Signalée : ' + motifs : '') })), ...(!moi?.admin ? [] : [nom,
      el('button', { textContent: 'Rendre officielle', className: 'fort', onclick: e => { if (!e.target.dataset.sur) { e.target.dataset.sur = 1; e.target.textContent = 'Confirmer, c\'est définitif'; return; } agir({ id, code: nom.value }, r => 'Humeur officielle numéro ' + r.num + ' : ' + r.code + '.'); } }), vers,
      el('button', { textContent: 'Rediriger', onclick: () => agir({ id, vers: vers.value }, r => 'Redirigée vers ' + r.code + '. L\'auteur garde sa version en privé.') })]), ...(statut === 'attente' ? [el('button', { textContent: 'Publier…', className: 'fort', onclick: () => ouvrirMod(() => montrerH({ id, f, statut, pour, contre })) })] : motifs ? [el('button', { textContent: 'Garder en ligne', onclick: () => agir({ id, faire: 'public' }, () => 'Humeur gardée en ligne.', 'h-moderer') })] : []), el('button', { textContent: 'Refuser', onclick: () => agir({ id, faire: 'refuse' }, () => 'Humeur refusée.', 'h-moderer') }), el('button', { textContent: 'Retirer ou pseudo…', className: 'go', onclick: () => ouvrirMod(() => montrerH({ id, f, statut, pour, contre })) }));
    if (base[0]) { const a = animer(c, base[0]); a.figer(f); } return b;
  }));
}

// ---------- compte ----------
const versCompte = m => { dire(m); location.hash = 'compte'; };
let applique = false, ts; function synchro() { if (!moi || applique) return; clearTimeout(ts); ts = setTimeout(() => api('prefs', { prefs: { cfg, carte, humeurs: hcarte } }).catch(() => {}), 1200); }
async function quiSuisJe() {
  const m = await api('moi'); moi = m.connecte ? m : null;
  if (moi) {
    if (moi.prefs) { applique = true; regler(moi.prefs.cfg); if (Array.isArray(moi.prefs.carte)) carte = moi.prefs.carte.map(deCarte).filter(Boolean).slice(0, MAX); if (Array.isArray(moi.prefs.humeurs)) hcarte = fichesH(moi.prefs.humeurs); ecrire('cfg', cfg); ecrire('carte3', carte); ecrire('hcarte', hcarte); majReglages(); majCarte(); applique = false; }
    else synchro();
    if ($('fiche').open && !vueH) montrer(courant);      // arrive par un lien : la fiche s'est ouverte avant de savoir qui je suis
  }
  majCompte();
}
const STATUTS = { prive: 'Brouillon', attente: 'Soumis', public: 'Publié', refuse: 'Refusé', retire: 'Retiré par la modération' }, STATUTSH = { prive: 'Privée', attente: 'En cours de vote', public: 'Publiée', refuse: 'Refusée', retire: 'Retirée par la modération', officielle: 'Officielle' };
// un motif de la moderation arrive sous la forme « choquant : detail » ; ou : la liste qui donne son nom complet
const motifDe = (t, ou) => { if (t === 'sans') return ['Motif non enregistré', '']; const [cle, ...detail] = (t ?? '').split(' : '); return [[...$(ou).options].find(o => o.value === cle)?.text.replace(/ \(.*/, '') ?? cle, detail.join(' : ')]; };
// ou en est ma creation : une etiquette, puis les votes, ou le motif de la moderation et quoi faire. i : { statut, pour, contre, retrait, publie }
function etat(i, noms, quoiFaire) {
  const [nom, d] = i.publie ? motifDe(i.publie, 'fp-motif') : motifDe(i.retrait, 'fm-motif');
  return [el('span', { className: 'etat ' + (i.statut ?? '') }, noms[i.statut] ?? 'Sur cet appareil'), ...(i.statut === 'attente' ? [pouces(i)] : []),
    ...(i.retrait || i.publie ? [el('span', { className: 'motif' }, ...(i.publie ? ['Choix de la modération : '] : []), el('b', { textContent: nom }), ...(d ? [el('span', { textContent: '« ' + d + ' »' })] : []))] : []), ...(['refuse', 'retire'].includes(i.statut) ? [el('span', { className: 'conseil', textContent: quoiFaire })] : [])];
}
const choixMod = i => { if (!i.publie) return ''; const [n, d] = motifDe(i.publie, 'fp-motif'); return 'Publié par la modération : ' + n + (d ? ', « ' + d + ' »' : '') + '.'; };
function liste(id, l, boutons, texte) {
  oublier($(id)); $(id).replaceChildren(...l.map(d => { const c = el('canvas', { className: 'rond' }), b = el('div', { className: 'carte' }, c, el('span', {}, d.nom, el('small', {}, ...[texte(d)].flat())), actions(boutons(d))); perso(c, d); animer(c, d); return b; }));
}
// les onglets du compte : #compte/moderation est aussi le lien de l'e-mail. Un onglet interdit, ou sans nom, ramene au premier
const PARTIES = { badges: 'z-badges', profil: 'z-profil', valider: 'z-valider', moderation: 'z-mod', membres: 'z-membres', reglages: 'z-admin' }, aVoir = { moderation: 0, humeurs: 0, coques: 0 };
function majOnglets() {
  const permis = { badges: true, profil: true, valider: true, moderation: modo(), membres: !!moi?.admin, reglages: !!moi?.admin }, [h, sous] = location.hash.slice(1).split('/'), o = h === 'compte' && Object.hasOwn(PARTIES, sous ?? '') && permis[sous] ? sous : moi?.pseudoRefuse ? 'profil' : 'badges';
  for (const a of $('c-onglets').children) { const k = a.hash.split('/')[1], b = a.querySelector('b'), n = k === 'moderation' ? aVoir.moderation : aVoir.humeurs + aVoir.coques; a.hidden = !permis[k]; if (k === o) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); $(PARTIES[k]).hidden = k !== o; if (b) { b.hidden = !n; b.textContent = n; } }
  if (o !== 'membres') { mbVu = false; oublier($('mb-l')); $('mb-l').replaceChildren(); } else if (!mbVu) { mbVu = true; chercherM(); }      // relue a chaque visite, et rien ne reste dans la page ensuite
}
// admin : les membres, les derniers inscrits d'abord
let mbVu = false, mbPage = 0, mbTour = 0;
const chercherM = (suite = false) => tenter(async () => {
  const tour = ++mbTour, p = suite ? mbPage + 1 : 0, { total, membres } = await api('membres', { cherche: $('mb-q').value.trim(), filtre: $('mb-f').value, tri: $('mb-t').value, p }); if (tour !== mbTour || !mbVu) return;      // une recherche plus recente est partie
  mbPage = p; $('mb-n').textContent = total + (total > 1 ? ' membres' : ' membre'); if (!suite) oublier($('mb-l')); $('mb-l')[suite ? 'append' : 'replaceChildren'](...membres.map(ficheM)); $('mb-plus').hidden = $('mb-l').children.length >= total;
});
function ficheM(m) {
  const qui = { id: m.id, pseudo: m.pseudo }, agir = (a, c, t) => () => tenter(async () => { const r = await api(a, { ...qui, ...c }); dire(typeof t === 'function' ? t(r) : t); if (a === 'membre-supprimer' || a === 'membre-retirer') await apresMod(); else { await chercherM(); majAdmin(); } });
  const etat = m.bloque ? 'Bloqué' : { admin: 'Administrateur', moderateur: 'Modérateur' }[m.role], b = (t, f, c = '') => el('button', { type: 'button', textContent: t, onclick: f, className: c });
  // sous les boutons, une chose a la fois : ses creations, ou ce qu'il faut remplir avant de bloquer ou de retirer. Le meme bouton referme
  const z = el('div', { className: 'sous', hidden: true }), fermer = () => { oublier(z); z.replaceChildren(); z.hidden = true; z.quoi = ''; };
  const ouvrir = (quoi, f) => () => { const deja = z.quoi === quoi; fermer(); if (!deja) { z.quoi = quoi; z.hidden = false; f(); } };
  const remplir = (champs, texte, f) => { z.replaceChildren(el('form', { onsubmit: e => { e.preventDefault(); f(); } }, ...champs, el('div', { className: 'l' }, el('button', { className: 'go', textContent: texte }), b('Annuler', fermer)))); z.querySelector('input,select').focus(); };
  const bloquer = ouvrir('bloquer', () => { const i = el('input', { maxLength: 300, autocomplete: 'off' }); remplir([el('label', {}, el('span', { textContent: 'Motif du blocage (facultatif, toi seul le vois)' }), i)], 'Confirmer : bloquer', () => agir('membre-bloquer', { oui: true, motif: i.value }, 'Membre bloqué et déconnecté.')()); });
  const retirer = ouvrir('retirer', () => {
    const s = el('select', {}, ...[...$('fm-motif').options].map(o => o.cloneNode(true))), i = el('input', { maxLength: 300, autocomplete: 'off' });
    remplir([el('p', { textContent: 'Tout ce qui est publié ou en attente sera retiré. Pour revenir en arrière, il faut remettre chaque création une par une, dans l\'onglet Modération.' }), el('label', {}, el('span', { textContent: 'Motif (l\'auteur le voit)' }), s), el('label', {}, el('span', { textContent: 'Détail (l\'auteur le voit)' }), i)],
      'Confirmer : tout retirer', () => agir('membre-retirer', { motif: s.value, texte: i.value }, r => 'Créations retirées : ' + r.retires + '.')());
  });
  const voir = ouvrir('voir', () => tenter(async () => {
    const r = await api('membre-creations', qui); if (z.quoi !== 'voir' || !z.isConnected) return;
    const v = recus(r.visages), h = recuesH(r.humeurs), k = base.length ? r.coques.map(k => ({ ...habiller(k), k })) : [], g = ['v', 'h', 'c'].map(x => el('div', { className: 'grille', id: 'mb-' + x + m.id }));
    if (!(v.length + h.length + k.length)) return z.replaceChildren(el('p', { textContent: 'Rien de publié ni de proposé.' }));
    z.replaceChildren(...[[v, 'Visages'], [h, 'Humeurs'], [k, 'Coques']].flatMap(([l, t], i) => l.length ? [el('b', { textContent: t }), g[i]] : []), ...([r.visages, r.humeurs, r.coques].some(l => l.length >= 40) ? [el('p', { className: 'note', textContent: 'Seulement les 40 plus récents de chaque sorte.' })] : []));
    if (v.length) liste(g[0].id, v, d => [['Voir', () => montrer(d, 1)]], d => STATUTS[d.info.statut]); if (h.length) listeH(g[1].id, h, x => [['Voir', () => montrerH(x)]], x => STATUTSH[x.statut]); if (k.length) liste(g[2].id, k, d => [['Voir', () => ouvrirCoque(d.k, true)]], d => STATUTSH[d.k.statut]);
  }));
  return el('div', { className: 'bloc membre' },
    el('div', {}, el('b', { textContent: m.pseudo, translate: false }), ...(etat ? [el('span', { className: 'etat', textContent: etat })] : []), el('small', { textContent: m.email, translate: false }),
      el('small', { textContent: 'Inscrit le ' + new Date(m.cree * 1000).toLocaleDateString(Langue.langue) }), el('small', { textContent: m.visages + (m.visages > 1 ? ' visages publiés' : ' visage publié') }),
      ...(m.motif ? [el('small', {}, el('span', { textContent: 'Motif du blocage :' }), ' ', el('span', { textContent: m.motif, translate: false }))] : [])),
    el('div', { className: 'actions' }, b('Voir ses créations', voir), ...(m.role === 'admin' ? [] : [
      ...(m.creations ? [b('Retirer ses créations', retirer)] : []),
      ...(m.bloque ? [b('Débloquer', agir('membre-bloquer', { oui: false }, 'Membre débloqué.'), 'fort')] : [
        m.role === 'moderateur' ? b('Retirer ce rôle', agir('role', { email: m.email, role: 'membre' }, 'Rôle retiré.')) : b('Nommer modérateur', confirmer('Confirmer : nommer modérateur', agir('role', { email: m.email, role: 'moderateur' }, 'Modérateur nommé. Il verra la modération en rechargeant la page.'))),
        b('Bloquer', bloquer)]),
      b('Supprimer', confirmer('Confirmer : tout effacer', agir('membre-supprimer', {}, 'Compte supprimé.')))])), z);
}
$('f-membres').onsubmit = e => { e.preventDefault(); chercherM(); }; $('mb-f').onchange = $('mb-t').onchange = () => chercherM(); $('mb-plus').onclick = () => chercherM(true);
async function majCompte() { majParler(); majProfil(); chargerBadges().catch(() => {});
  $('nbs').hidden = !modo(); $('c-non').hidden = !!moi; $('c-oui').hidden = !moi; $('nbm').textContent = moi ? moi.pseudo : 'Se connecter'; $('n-coll').hidden = !moi || heberge; $('sauver').textContent = 'Enregistrer';
  $(moi ? 'z-hcoll' : 'z-hloc').append($('z-hmes')); chargerColl(); majImport(); if (!moi && location.hash === '#collection') location.hash = 'compte'; majSerie(); chargerMesH(); if (!moi) { mesIds = null; return; }
  $('c-refuse').hidden = !moi.pseudoRefuse; $('c-refuse').textContent = 'La modération a refusé ton pseudo « ' + moi.pseudoRefuse + ' ». Choisis-en un autre.'; $('c-pseudo').value = moi.pseudo; $('c-mail').textContent = moi.email; $('z-hist').hidden = !moi.admin; majOnglets(); $('al-actif').checked = !!moi.alertes; if (moi.admin) { $('se-n').value = moi.seuil; $('be-d').value = moi.finBeta ? jourLocal(moi.finBeta - 1) : ''; majAdmin(); majDefis().catch(() => {}); }
  tenter(majMesCoques);
  await tenter(async () => {
    const [m, mv, ma, sg, sv, hm, ph] = await Promise.all([api('mes'), api('mes-versions'), api('mes-aimes'), modo() ? api('signales') : [], modo() ? api('versions') : [], modo() ? api('h-merge') : [], modo() ? api('photos') : []]); listeMerge(hm); majPhotos(ph); mesAimes = new Set(ma); mesIds = new Set(m.map(x => x.id)); majAime(); if (courant && !vueH) { majModif(); majParler(); }
    const ns = [...sg, ...sv, ...ph, ...hm.filter(x => x.motifs)].length; aVoir.moderation = ns; majOnglets(); $('nbs').hidden = !ns; $('nbs').textContent = ns; $('nbs').title = ns + (ns > 1 ? ' créations à modérer' : ' création à modérer');
    const nv = new Map(recus(mv).map(d => [d.id, d]));      // mes nouvelles versions, par visage
    const agir = (a, c, t) => () => tenter(async () => { const r = await api(a, c); dire(t(r)); await rafraichir(); majCompte(); });
    const ms = recus(m); $('m-vide').hidden = ms.length > 0;
    liste('g-miens', ms, d => enMenu(d.nom, [['+ Sélection', () => { basculer(d, true); location.hash = 'selection'; }], ['Modifier', () => { editer(nv.get(d.id) ?? d, d.info.statut === 'retire' ? null : d.id); location.hash = 'editeur'; }],
      ...(d.info.statut === 'public' ? [['Partager le lien', () => partager(d), '', { icone: 'droite' }]] : []),
      ...(d.info.statut === 'prive' ? [['Proposer à la communauté', async () => { await tenter(async () => { const r = await accepterVisage(d, d.id); if (r) await agir('soumettre', { id: d.id, ...r }, () => 'Soumis. La modération va le vérifier.')(); }); }, '', { icone: 'monter' }]] : []),
      ...(nv.has(d.id) ? [...(nv.get(d.id).info.statut === 'prive' ? [['Soumettre la nouvelle version', () => tenter(async () => { const n = nv.get(d.id), r = await accepterVisage(n, d.id); if (r) await agir('soumettre', { id: d.id, ...r }, () => 'Nouvelle version soumise. L\'ancienne reste en ligne en attendant.')(); }), '', { icone: 'monter' }]] : []), ['Abandonner la nouvelle version', agir('version-supprimer', { id: d.id }, () => 'Nouvelle version abandonnée.')]] : []),
      ...(d.info.statut === 'public' && !connu(d) ? [d.info.licence === 'non' ? ['Autoriser les remix…', () => tenter(async () => { const r = await accepterVisage(d, d.id, true); if (r) await agir('licence', { id: d.id, ...r }, () => 'C\'est noté. Les autres peuvent le remixer, en te citant.')(); })] : ['Fermer les remix', agir('licence', { id: d.id, remix: 'non' }, () => 'Remix fermés. Ceux déjà faits restent.')]] : []),
      ...(['public', 'attente'].includes(d.info.statut) && d.info.licence === 'non' && !(d.tags ?? []).includes('Pop culture') ? [['Utilisable par les autres', agir('parler', { id: d.id, oui: !accepte(d) }, () => accepte(d) ? 'C\'est noté. Les autres ne peuvent plus l\'emporter.' : 'Merci ! Les autres peuvent le faire parler ailleurs, en citant ton pseudo.'), '', { coche: accepte(d), note: 'Dans leur site ou leur appli, gratuitement, avec ton pseudo.' }]] : []),
      ...(['public', 'attente'].includes(d.info.statut) ? [['Retirer de la galerie', agir('retirer', { id: d.id }, () => 'Le visage est de nouveau privé.'), '', { icone: 'descendre' }]] : []),
      ['Supprimer', confirmer('Confirmer la suppression', agir('supprimer', { id: d.id }, () => 'Visage supprimé.'))]], choixMod(d.info)),
      d => { const i = d.info, w = nv.get(d.id)?.info, conseil = x => x.statut === 'refuse' ? 'Corrige-le, puis propose-le à nouveau.' : 'Tu peux en enregistrer une copie, ou écrire à contact@moktofaces.com.';
        return [...etat({ ...i, publie: null, retrait: i.statut === 'refuse' ? i.retrait ?? 'sans' : i.retrait }, i.valide && i.statut === 'public' ? { ...STATUTS, public: 'Validé par la commu' } : STATUTS, conseil(i)), ...(i.statut === 'public' ? [el('span', { className: 'conseil', textContent: i.valide ? i.aime + ' J\'aime' : i.aime + ' J\'aime sur ' + moi.seuil + ' pour être validé' })] : []),
          ...(w ? [el('span', { className: 'conseil', textContent: 'Nouvelle version :' }), ...etat(w, STATUTS, conseil(w))] : [])]; });
    const sl = [...recus(sg), ...recus(sv)]; $('s-vide').hidden = sl.length > 0;
    liste('g-mod', sl, d => d.info.statut === 'attente' ? [['Regarder et décider…', () => ouvrirMod(() => montrer(d, 1)), 'fort'], ...(d.info.version ? [['Voir celle en ligne', () => tenter(async () => { const v = recus([await api('visage?id=' + d.id)].filter(Boolean))[0]; if (v) montrer(v, 1); })]] : [])] : [['Garder en ligne', agir('moderer', { id: d.id, faire: 'public' }, () => 'Visage gardé en ligne.'), 'fort'], ['Retirer ou pseudo…', () => ouvrirMod(() => montrer(d, 1)), 'go']],
      d => 'par ' + d.auteur + '. ' + (d.info.version ? 'Nouvelle version' : STATUTS[d.info.statut]) + (d.info.motifs ? '. Signalé : ' + d.info.motifs : ''));
  });
}
// ---------- le defi du mois (serveur/defi.js) ----------
let defi = null;
const jourDe = t => new Date(t * 1000).toLocaleDateString(Langue.langue, { day: 'numeric', month: 'long' });
const finDe = d => 'Jusqu\'au ' + jourDe(d.fin - 1) + ' inclus. Visages inscrits : ' + d.visages + '.';
async function chargerDefi() {
  if (heberge) return; defi = await api('defi'); const c = defi.courant, g = defi.gagnant && recus([defi.gagnant])[0];
  $('a-defi').hidden = !c && !g; $('df-c').hidden = !c; $('df-g').hidden = !g;
  if (c) { $('df-t').textContent = c.titre; $('df-f').textContent = 'jusqu\'au ' + jourDe(c.fin - 1); }
  if (g) { oublier($('df-gi')); $('df-gi').replaceChildren(tete(g)); $('df-gn').textContent = 'Gagnant du défi : ' + g.nom + ', par ' + g.auteur; $('df-g').title = defi.gagnant.titre; $('df-g').onclick = () => montrer(g, 1); }
}
async function ouvrirDefi() {
  await chargerDefi().catch(() => {}); const c = defi?.courant; $('de-non').hidden = !!c; $('de-oui').hidden = !c; if (!c) return;
  $('de-t').textContent = c.titre; $('de-th').textContent = c.theme; $('de-f').textContent = finDe(c); let l = [], page = 0;
  const suite = async () => { const s = await api('defi-visages?p=' + page++); l = [...l, ...recus(s)]; grilleG('g-defi', l); $('de-vide').hidden = l.length > 0; $('de-plus').hidden = s.length < 24; }; $('de-plus').onclick = () => tenter(suite); await tenter(suite);
}
// admin : creer, changer, supprimer un defi, et departager les premiers
let defiId = null; const minuit = (v, plus = 0) => { const [a, m, j] = v.split('-').map(Number); return Math.floor(new Date(a, m - 1, j + plus) / 1000); };
function remplirDefi(d) {
  defiId = d?.id ?? null; $('d-quoi').textContent = d ? 'Changer le défi' : 'Nouveau défi'; $('d-annuler').hidden = !d; $('d-titre').value = d?.titre ?? ''; $('d-theme').value = d?.theme ?? ''; $('d-debut').value = d ? jourLocal(d.debut) : ''; $('d-fin').value = d ? jourLocal(d.fin - 1) : ''; $('d-debut').disabled = $('d-fin').disabled = !!d?.clos;
}
$('d-annuler').onclick = () => remplirDefi();
const agirDefi = (a, c, t) => tenter(async () => { await api(a, c); dire(t); remplirDefi(); await majDefis(); chargerDefi().catch(() => {}); });
$('f-defi').onsubmit = e => { e.preventDefault(); agirDefi('defi', { id: defiId, titre: $('d-titre').value, theme: $('d-theme').value, debut: minuit($('d-debut').value), fin: minuit($('d-fin').value, 1) }, 'Défi enregistré.'); };
const etatDefis = () => { $('d-actif').checked = moi.defis; $('d-etat').textContent = moi.defis ? 'Le défi en cours et le dernier gagnant sont visibles.' : 'Coupé : personne ne voit les défis et personne ne s\'inscrit. Rien n\'est supprimé, et un défi commencé finit quand même à sa date.'; };
$('d-actif').onchange = e => tenter(async () => { try { moi.defis = (await api('reglage', { cle: 'defis', valeur: e.target.checked })).defis; dire(moi.defis ? 'Défis activés.' : 'Défis coupés.'); chargerDefi().catch(() => {}); } finally { etatDefis(); } });
async function majDefis() {
  etatDefis();
  const t = Date.now() / 1000; $('d-liste').replaceChildren(...(await api('defis')).map(d => el('li', {}, el('b', { textContent: d.titre, translate: false }), el('p', { textContent: 'Du ' + jourDe(d.debut) + ' au ' + jourDe(d.fin - 1) + '. Visages inscrits : ' + d.inscrits + '.' }), el('p', { textContent: !d.clos ? d.debut > t ? 'À venir' : 'En cours' : d.nom ? 'Gagnant : ' + d.nom : d.egalite.length > 1 ? 'Égalité : choisis le gagnant.' : d.egalite.length ? 'Le gagnant n\'est plus en ligne. Tu peux prendre le suivant.' : 'Fini, sans gagnant' }),
    el('div', { className: 'l' }, ...d.egalite.map(p => el('button', { className: 'fort', textContent: p.nom + ', par ' + p.pseudo + ' (' + p.votes + ')', onclick: confirmer('Confirmer', () => agirDefi('defi-gagnant', { id: d.id, visage: p.visage }, 'Gagnant choisi.')) })), el('button', { textContent: 'Modifier', onclick: () => { remplirDefi(d); $('d-titre').focus(); } }), el('button', { textContent: 'Supprimer', onclick: confirmer('Confirmer', () => agirDefi('defi-supprimer', { id: d.id }, 'Défi supprimé. Ses visages restent.')) })))));
}
// ---------- badges et profil (public/badges.js, serveur/badges.js) ----------
const locaux = () => { const l = lire('badges', {}); return Badges.LISTE.filter(b => b.local && l[b.id]); };
const quand = t => new Date(t * 1000).toLocaleDateString(Langue.langue, { day: 'numeric', month: 'long', year: 'numeric' });
let bulles = 0, mesB = null;
// un badge : son dessin, son nom, et sa description dans une bulle (souris, doigt ou clavier). etat : gagne (une date, ou vrai), ou pas encore
function badge(b, gagne, ...plus) {
  const id = 'bulle' + bulles++, t = el('span', { className: 'bulle', id }, ...(gagne === undefined ? [] : [el('b', { textContent: gagne ? typeof gagne === 'number' ? 'Gagné le ' + quand(gagne) : 'Gagné' : 'À gagner' })]), el('span', { textContent: b.quoi }), ...plus); t.role = 'tooltip';
  const k = el('button', { type: 'button', className: gagne === false ? 'badge non' : 'badge', innerHTML: Badges.dessin(b), onclick: () => { k.focus(); t.scrollIntoView({ block: 'nearest' }); } }); k.setAttribute('aria-describedby', id); k.append(el('span', { textContent: b.nom }), t);
  k.onpointerenter = k.onfocus = () => { t.style.marginLeft = ''; const r = t.getBoundingClientRect(), l = document.documentElement.clientWidth; t.style.marginLeft = Math.max(0, 8 - r.left) - Math.max(0, r.right + 8 - l) + 'px'; };
  k.onkeydown = e => { if (e.key === 'Escape') k.blur(); }; return k;
}
const ou = b => b.id === 'adopte' ? [mesB.avancee.adopte, b.nombre] : b.id === 'palette' ? [mesB.avancee.palette, mesB.avancee.humeurs] : null;      // ou j'en suis, pour ceux qui se comptent
function majBadges() {
  const l = locaux(); $('bd-local').hidden = !!moi || heberge || !l.length; if (!moi) $('bd-l').replaceChildren(...l.map(b => badge(b, lire('badges', {})[b.id])));
  if (!moi || !mesB) return; const a = b => mesB.gagnes.find(x => x.badge === b.id && x.palier === b.palier), reste = Badges.LISTE.filter(b => !a(b));
  const r = l.filter(b => !a(b)); $('z-recup').hidden = !r.length; $('rb-t').textContent = r.length > 1 ? 'Tu as gagné ' + r.length + ' badges dans ce navigateur, avant de te connecter.' : 'Tu as gagné un badge dans ce navigateur, avant de te connecter.';
  $('bd-mes').replaceChildren(...[...mesB.gagnes.map(x => [Badges.trouver(x.badge, x.palier), x.cree]).filter(([b]) => b).map(([b, t]) => badge(b, t)), ...reste.filter(b => b.id !== 'pionnier').map(b => { const o = ou(b); return badge(b, false, ...(o ? [el('b', { textContent: o[0] + ' sur ' + o[1] })] : [])); })]);
  // le prochain : celui qui est le plus avance, sinon le premier de la liste
  const s = reste.filter(b => b.id !== 'pionnier').map(b => [b, ou(b)]).sort(([, x], [, y]) => (y ? y[0] / y[1] : 0) - (x ? x[0] / x[1] : 0))[0]; $('bd-suite').hidden = !s;
  if (s) { const [b, o] = s, t = el('div', { innerHTML: Badges.dessin(b) }); t.style.flex = 'none'; $('bd-suite').replaceChildren(t, el('div', {}, el('small', { textContent: 'Le prochain' }), el('br'), el('b', { textContent: b.nom }), el('p', { textContent: b.quoi }), ...(o ? [el('progress', { max: o[1], value: o[0], ariaLabel: b.nom }), el('small', { textContent: o[0] + ' sur ' + o[1] })] : []))); }
  const p = mesB.photo?.statut, eu = mesB.gagnes.some(x => x.badge === 'corps'); $('f-photo').hidden = eu || p === 'acceptee'; $('ph-l').hidden = $('ph-n').hidden = p === 'attente'; $('ph-x').hidden = p !== 'attente';
  $('ph-t').textContent = p === 'attente' ? 'Ta photo attend la modération.' : p === 'refusee' ? 'Ta photo a été refusée : ' + Langue.T(PHOTOS[mesB.photo.motif] ?? PHOTOS.autre) + '. Tu peux en envoyer une autre.' : 'Imprime une coque, monte ton Mokto dedans et envoie une photo pour gagner ce badge.';
}
const PHOTOS = { floue: 'on voit mal', 'pas-coque': 'on ne voit pas de Mokto monté', choquant: 'contenu choquant', autre: 'autre raison' };
function majProfil() {
  if (!moi) return; const p = moi.profil; $('pr-t').textContent = p?.public ? 'Il est public : tout le monde voit ton pseudo, tes badges et tes visages publiés. Jamais ton adresse e-mail.' : 'Il est caché. Tes visages publiés restent dans la galerie, avec ton pseudo.';
  $('pr-voir').hidden = !p?.public; if (p?.public) $('pr-voir').href = '#profil/' + p.adresse; $('pr-change').textContent = p?.public ? 'Cacher mon profil' : 'Le montrer à tous';
}
const choisirProfil = oui => tenter(async () => { moi.profil = await api('profil', { public: oui }); majProfil(); await rafraichir(); dire(oui ? 'Ton profil est public.' : 'Ton profil est caché.'); });
$('pr-change').onclick = () => choisirProfil(!moi.profil?.public);
// la question est posee une fois par visite, jamais pendant un envoi ni sur la page d'envoi. Sans reponse, le profil reste cache.
let profilDemande = false;
function demanderProfil() { if (profilDemande || heberge || !moi || moi.profil || occupe || location.hash === '#selection' || document.querySelector('dialog[open]')) return; profilDemande = true; const f = $('d-profil'); f.returnValue = ''; f.onclose = () => { if (moi && f.returnValue) choisirProfil(f.returnValue === 'oui'); }; f.showModal(); }
addEventListener('hashchange', () => setTimeout(demanderProfil));
// mes badges, et l'annonce de ceux qui viennent d'arriver
async function chargerBadges() {
  if (!moi) { mesB = null; majBadges(); return; }
  mesB = await api('mes-badges'); majBadges(); demanderProfil(); feter(); const n = mesB.gagnes.filter(x => !x.vu).map(x => Badges.trouver(x.badge, x.palier)).filter(Boolean); if (!n.length) return;
  annoncer(n); await api('badges-vus', {});
}
const annoncer = l => { const t = l.length > 1 ? l.length + ' badges gagnés ! Regarde dans la page Compte.' : 'Badge gagné : ' + Langue.T(l[0].nom) + ' !'; if (occupe) return setTimeout(() => annoncer(l), 1000); const m = $('msg'); if (m.hidden) dire(t); else setTimeout(() => dire(t), 5200); };      // le message en cours d'abord
const garderLocal = id => { const l = lire('badges', {}); if (l[id]) return; l[id] = Math.floor(Date.now() / 1000); ecrire('badges', l); ecrire('aFeter', true); majBadges(); annoncer([Badges.trouver(id)]); feter(); };
// des confettis sur la carte, une fois pour tous les badges qui attendent. Seulement si elle est deja connectee en direct : sinon ce sera a la prochaine connexion. Un seul essai par connexion, et un vieux programme, qui ne connait pas la commande, ne montre rien.
async function feter() {
  const d = direct, c = moi; if (!d?.pret || d.fete || occupe || !(c ? mesB?.gagnes.some(x => !x.fete) : lire('aFeter', false))) return; d.fete = true;
  try { await ordonner(d, 'fete', 1, 500); } catch { return; }
  d.fete = false; if (!c) return ecrire('aFeter', false); mesB?.gagnes.forEach(x => x.fete = 1); await api('badges-fetes', {}).catch(() => {});
}
// apres un envoi reussi. Rien n'attend le serveur, et un echec ne se voit pas : l'envoi, lui, a marche.
function apresEnvoi(visages) {
  if (heberge) return; const ids = visages.map(d => d.vid).filter(Boolean), deja = moi ? mesB?.gagnes.some(x => x.badge === 'regarde') : lire('badges', {}).regarde; $('z-regard').hidden = !!deja || serie();
  if (moi) api('flash', { visages: ids }).then(chargerBadges).catch(() => {}); else garderLocal('souffle');
}
$('rg-oui').onclick = () => { $('z-regard').hidden = true; if (moi) tenter(async () => { await api('badges-locaux', { badges: ['regarde'] }); await chargerBadges(); }); else garderLocal('regarde'); };
$('rb-oui').onclick = () => tenter(async () => { await api('badges-locaux', { badges: locaux().map(b => b.id) }); ecrire('badges', {}); ecrire('aFeter', false); await chargerBadges(); });
$('rb-non').onclick = () => { ecrire('badges', {}); ecrire('aFeter', false); majBadges(); };
// la photo est redessinee ici, en petit : le lieu, la date et l'appareil ne partent pas
async function reduire(f) {
  const i = await createImageBitmap(f, { imageOrientation: 'from-image' }).catch(() => { throw new Error('cette image ne s\'ouvre pas'); });
  for (const [m, q] of [[1000, .8], [800, .7], [600, .6]]) { const e = Math.min(1, m / Math.max(i.width, i.height)), c = el('canvas', { width: Math.max(1, Math.round(i.width * e)), height: Math.max(1, Math.round(i.height * e)) }), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height); const b = c.toDataURL('image/jpeg', q).split(',')[1]; if (b.length <= 400000) return b; }
  throw new Error('photo trop lourde');
}
$('ph-l').onclick = () => $('ph-f').click();
$('ph-f').onchange = e => tenter(async () => { const f = e.target.files[0]; if (!f) return; try { await api('photo', { image: await reduire(f) }); } finally { e.target.value = ''; } await chargerBadges(); dire('Photo envoyée. La modération va la regarder.'); });
$('ph-x').onclick = () => tenter(async () => { await api('photo-retirer', {}); await chargerBadges(); dire('Photo retirée.'); });
function majPhotos(l) {
  $('ph-vide').hidden = l.length > 0; const agir = (c, t) => tenter(async () => { await api('photo-moderer', c); dire(t); majCompte(); });
  $('ph-mod').replaceChildren(...l.map(p => { const s = el('select', { ariaLabel: 'Motif du refus' }, ...Object.entries(PHOTOS).map(([v, t]) => el('option', { value: v, textContent: t }))); return el('div', { className: 'carte photo-m' }, el('img', { src: 'data:image/jpeg;base64,' + p.image, alt: 'Photo de la coque' }), el('span', {}, el('small', { textContent: 'par ' + p.pseudo })), el('div', { className: 'actions' }, el('button', { className: 'fort', textContent: 'Accepter', onclick: () => agir({ id: p.id, oui: true }, 'Photo acceptée, le badge est donné.') }), s, el('button', { textContent: 'Refuser', onclick: () => agir({ id: p.id, motif: s.value }, 'Photo refusée.') }))); }));
}
// le profil public : #profil/adresse
let profilVu = null;
async function ouvrirProfil(a) {
  profilVu = a; $('pr-oui').hidden = $('pr-non').hidden = true; let p, l; try { [p, l] = await Promise.all([api('profil?a=' + a), api('profil-visages?a=' + a)]); } catch { if (profilVu === a) $('pr-non').hidden = false; return; } if (profilVu !== a) return;
  const n = (v, t) => el('li', {}, el('b', { textContent: v }), el('span', { textContent: t })); $('pr-oui').hidden = false; $('pr-nom').textContent = p.pseudo;
  $('pr-nb').replaceChildren(n(p.visages, p.visages > 1 ? 'visages publiés' : 'visage publié'), n(p.valides, p.valides > 1 ? 'validés par la commu' : 'validé par la commu'), n(p.flashs, p.flashs > 1 ? 'comptes ont mis ses visages sur leur carte' : 'compte a mis ses visages sur sa carte'));
  $('pr-zb').hidden = !p.badges.length; $('pr-b').replaceChildren(...p.badges.map(x => Badges.trouver(x.badge, x.palier)).filter(Boolean).map(b => badge(b)));
  let tous = recus(l), page = 0; const voir = n => { $('pr-zv').hidden = !tous.length; grilleG('g-profil', tous); $('pr-plus').hidden = n < 24; }; voir(l.length);
  $('pr-plus').onclick = () => tenter(async () => { const s = await api('profil-visages?a=' + a + '&p=' + ++page); tous = [...tous, ...recus(s)]; voir(s.length); });
}
// admin : la fin de la beta, et les badges obtenus en trichant
const jourLocal = t => { const d = new Date(t * 1000); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(x => String(x).padStart(2, '0')).join('-'); };
$('al-actif').onchange = e => tenter(async () => { try { moi.alertes = (await api('alertes', { oui: e.target.checked })).alertes; dire(moi.alertes ? 'Notifications activées.' : 'Notifications coupées.'); } finally { e.target.checked = moi.alertes; } });
$('f-beta').onsubmit = e => { e.preventDefault(); tenter(async () => { const [a, m, j] = $('be-d').value.split('-').map(Number), valeur = a ? Math.floor(new Date(a, m - 1, j + 1) / 1000) : null; moi.finBeta = (await api('reglage', { cle: 'fin_beta', valeur })).finBeta; dire(valeur ? 'Date enregistrée.' : 'Sans date, la bêta continue.'); }); };
const chercherB = () => tenter(async () => {
  const l = await api('badges-de?pseudo=' + encodeURIComponent($('en-p').value.trim()));
  $('en-l').replaceChildren(...(l.length ? l.map(c => el('p', {}, el('b', { textContent: c.pseudo, translate: false }), el('span', { className: 'l' }, ...c.badges.map(x => { const b = Badges.trouver(x.badge, x.palier); return b && el('button', { type: 'button', textContent: Langue.T(b.nom) + ' : ' + Langue.T(x.retire ? 'rendre' : 'enlever'), onclick: () => tenter(async () => { await api('badge-enlever', { id: c.compte, badge: x.badge, palier: x.palier, rendre: !!x.retire }); dire(x.retire ? 'Badge rendu.' : 'Badge enlevé.'); chercherB(); }) }); }).filter(Boolean)))) : [el('p', { textContent: 'Aucun compte avec ce pseudo.' })]));
});
$('f-enlever').onsubmit = e => { e.preventDefault(); chercherB(); };
// admin seulement : ce que la moderation a retire, et qui modere
const majAdmin = () => tenter(async () => {
  const [v, h, e, pv, ph] = await Promise.all([api('retires'), api('h-retires'), api('equipe'), api('publies'), api('h-publies')]), lv = recus(v), lh = recuesH(h); $('r-vide').hidden = lv.length + lh.length > 0;
  const agir = (a, c, t) => () => tenter(async () => { await api(a, c); dire(t); await apresMod(); }), texte = x => 'par ' + x.auteur + '. Retiré par ' + (x.par ?? 'un ancien membre') + ' : ' + x.retrait;
  liste('g-retires', lv, d => [['Remettre', agir('moderer', { id: d.id, faire: 'public' }, 'Visage remis dans la galerie.')]], d => texte({ ...d.info, auteur: d.auteur }));
  listeH('h-retires', lh, x => [['Remettre', agir('h-moderer', { id: x.id, faire: 'public' }, 'Humeur remise en ligne.')]], x => texte({ ...x, auteur: x.f.auteur }));
  const lpv = recus(pv), lph = recuesH(ph), pub = x => { const [n, t] = motifDe(x.publie, 'fp-motif'); return 'par ' + x.auteur + '. Publié par ' + (x.par ?? 'un ancien membre') + ' : ' + n + (t ? ', « ' + t + ' »' : ''); }; $('pb-vide').hidden = lpv.length + lph.length > 0;
  liste('g-publies', lpv, d => [['Voir', () => montrer(d, 1)]], d => pub({ ...d.info, auteur: d.auteur }));
  listeH('h-publies', lph, x => [['Voir', () => montrerH(x)]], x => pub({ ...x, auteur: x.f.auteur }));
  $('eq-l').replaceChildren(...(e.length ? e.map(m => el('li', {}, m.pseudo + ' (' + m.email + ') ', el('button', { className: 'lien', textContent: 'Retirer ce rôle', onclick: () => tenter(async () => { await api('role', { email: m.email, role: 'membre' }); dire(m.pseudo + ' n\'est plus modérateur.'); majAdmin(); }) }))) : [el('li', { textContent: 'Aucun modérateur pour l\'instant.' })]));
});
$('f-seuil').onsubmit = e => { e.preventDefault(); tenter(async () => { const r = await api('reglage', { cle: 'seuil', valeur: +$('se-n').value }); moi.seuil = r.seuil; dire('Seuil enregistré.' + (r.valides ? ' Visages validés à l\'instant : ' + r.valides + '.' : '')); await rafraichir(); majCompte(); }); };
$('f-equipe').onsubmit = e => { e.preventDefault(); tenter(async () => { await api('role', { email: $('eq-mail').value.trim(), role: 'moderateur' }); $('eq-mail').value = ''; dire('Modérateur nommé. Il verra la modération en rechargeant la page.'); majAdmin(); }); };
let adresse = '';
$('f-mail').onsubmit = e => { e.preventDefault(); tenter(async () => { adresse = $('c-email').value.trim(); const r = await api('code', { email: adresse, langue: Langue.langue }); $('f-entrer').hidden = false; $('c-code').value = ''; $('c-code').focus(); dire(r.essai ? 'Mode essai sur ton ordinateur. Ton code : ' + r.essai : 'Code envoyé à ' + adresse + '. Regarde aussi dans les indésirables.'); }); };
$('f-entrer').onsubmit = e => { e.preventDefault(); tenter(async () => { await api('entrer', { email: adresse, code: $('c-code').value.trim() }); $('f-entrer').hidden = true; const v = lire('carte3', null) ? carte : [], h = hcarte; await quiSuisJe(); dire('Te voilà connecté.'); mettreDeCote(v, h); proposer(); demanderProfil(); }); };
$('c-pseudo-ok').onclick = () => tenter(async () => { moi.pseudo = (await api('pseudo', { pseudo: $('c-pseudo').value })).pseudo; moi.pseudoRefuse = null; dire('Pseudo enregistré.'); await rafraichir(); majCompte(); });
$('c-sortir').onclick = () => tenter(async () => { await api('sortir', {}); moi = null; ident = null; mesAimes = new Set(); majCompte(); dire('Tu es déconnecté.'); });
$('c-effacer').onclick = e => { if (!e.target.dataset.sur) { e.target.dataset.sur = 1; e.target.textContent = 'Confirmer : tout effacer'; return; } tenter(async () => { await api('effacer', {}); moi = null; ident = null; await rafraichir(); majCompte(); dire('Ton compte et tes visages sont effacés.'); }); e.target.textContent = 'Supprimer mon compte'; delete e.target.dataset.sur; };

// ---------- a la connexion : ce qui a ete cree sur cet appareil peut entrer dans le compte ----------
// La selection du compte remplace celle de l'appareil : ce qui manque attend dans « decote » (visages, humeurs) jusqu'a la reponse.
const cote = () => { const x = lire('decote', {}); return { v: (Array.isArray(x?.v) ? x.v : []).map(F.verifier).filter(Boolean), h: fichesH(Array.isArray(x?.h) ? x.h : []) }; }, garderCote = x => ecrire('decote', x);
const sansAuteur = d => cle({ ...d, auteur: '' }), sansCode = f => JSON.stringify({ ...f, code: '', auteur: '', num: 0 }), plusieurs = (n, m) => n + ' ' + m + (n > 1 ? 's' : '');
function mettreDeCote(v, h) {
  if (!moi) return; const x = cote(), vus = new Set([...carte, ...x.v].map(sansAuteur));
  x.v.push(...v.filter(d => !vus.has(sansAuteur(d)))); x.h.push(...h.filter(f => enCarte(f) < 0 && !x.h.some(y => y.code === f.code)));
  if (x.v.length + x.h.length) garderCote(x);
}
function majImport() { const x = cote(); $('imp-z').hidden = !moi || !(mes.length + hlocal.length + x.v.length + x.h.length); return x; }
function proposer() {
  const x = majImport(); if ($('imp-z').hidden) return;
  const l = [mes.length && plusieurs(mes.length, 'visage'), hlocal.length && plusieurs(hlocal.length, 'humeur')].filter(Boolean), s = [x.v.length && plusieurs(x.v.length, 'visage'), x.h.length && plusieurs(x.h.length, 'humeur')].filter(Boolean);
  $('imp-l').replaceChildren(...[l.length && 'Tes créations : ' + l.join(' et ') + '. Elles restent privées.', s.length && 'Ta sélection d\'avant la connexion : ' + s.join(' et ') + ', à remettre avec celle de ton compte.'].filter(Boolean).map(t => el('li', { textContent: t })));
  $('imp-oubli').hidden = !s.length; if (!$('importer').open) $('importer').showModal();
}
async function importer() {                          // rien ne quitte l'appareil avant d'etre enregistre : une coupure en route, et on reprend ou on en etait
  const x = cote(); let n = 0, m = 0, reste = 0;
  try {
    if (mes.length) { const deja = new Set(recus(await api('mes')).map(sansAuteur)); for (const d of [...mes].reverse()) { if (!deja.has(sansAuteur(d))) { await api('garder', { id: null, visage: d }); deja.add(sansAuteur(d)); } mes = mes.filter(y => y !== d); ecrire('mes', mes); n++; } }
    if (hlocal.length) { const deja = recuesH(await api('h-mes')); for (const f of [...hlocal].reverse()) {
      const e = deja.find(y => sansCode(y.f) === sansCode(f)), r = e ? { id: e.id, code: e.f.code } : await api('h-garder', { id: null, humeur: f });      // elle prend le code du serveur, partout ou elle sert
      hcarte = hcarte.map(h => h.code === f.code ? { ...h, code: r.code } : h); x.h = x.h.map(h => h.code === f.code ? { ...h, code: r.code } : h); garderCote(x);
      if (hcode === f.code) { hid = r.id; hcode = r.code; garderH(); } hlocal = hlocal.filter(y => y !== f); ecrire('hmes', hlocal); m++; } }
    const vus = new Set(carte.map(sansAuteur)); x.v = x.v.filter(d => { if (vus.has(sansAuteur(d))) return false; if (carte.length >= MAX) return true; carte.push(d); vus.add(sansAuteur(d)); return false; });
    x.h = x.h.filter(f => { if (enCarte(f) >= 0) return false; if (F.HUMEURS.length + hcarte.length >= 60) return true; hcarte.push(f); return false; }); reste = x.v.length + x.h.length; garderCote(x);
  } finally { ecrire('carte3', carte); ecrire('hcarte', hcarte); majMes(); majCarte(); majCarteH(); await majCompte(); majImport(); }
  dire((n + m ? 'Ajouté à ton compte : ' + [n && plusieurs(n, 'visage'), m && plusieurs(m, 'humeur')].filter(Boolean).join(' et ') + '.' : 'Ta sélection est complète.') + (reste ? ' Ta sélection est pleine : ' + reste + ' en attente, dans Ma collection.' : ''));
}
$('imp-oui').onclick = async e => { const b = e.currentTarget; b.disabled = true; await tenter(importer); b.disabled = false; $('importer').close(); };
$('imp-non').onclick = () => { $('importer').close(); dire('Rien n\'a bougé. Tu peux le faire plus tard dans Ma collection.'); };
$('imp-oubli').onclick = () => { garderCote({}); majImport(); if ($('imp-z').hidden) $('importer').close(); else proposer(); };
$('imp-ouvrir').onclick = proposer;

// ---------- editeur ----------
const OUTILS = [['crayon', 'Crayon', 'Dessine dans le rond, jusqu\'au bord.'], ['gomme', 'Gomme', 'Efface.'], ['pot', 'Remplir', 'Touche une zone pour la remplir. Avec un dégradé, glisse pour choisir son sens.'], ['pipette', 'Prendre une couleur du dessin', 'Touche une couleur du dessin.'], ['oeil', '', ''], ['trait', 'Trait ou courbe', 'Trace un trait, puis tire le point vert pour le courber.'], ['rond', 'Rond', 'Pars du milieu de l\'écran pour un rond bien centré.'], ['carre', 'Rectangle', 'Glisse pour tracer un rectangle.'], ['triangle', 'Triangle', 'Glisse pour tracer un triangle.'], ['etoile', 'Étoile', 'Glisse pour tracer une étoile.'], ['coeur', 'Cœur', 'Glisse pour tracer un cœur.'], ['main', 'Choisir et déplacer', 'Touche une forme ou un trait déjà posé pour le déplacer.']], TAILLES = [2, 4, 8, 16, 28], NOMT = ['Très fin', 'Fin', 'Moyen', 'Épais', 'Énorme'];      // outil 4 : bouger les yeux et la bouche
// onglets de l'editeur : [nom, aide, panneau] ; Yeux et Bouche partagent le panneau e-0. Le dessin (e-1) et les yeux au crayon s'ouvrent en plein ecran (ecran)
const GLISSE = 'Fais glisser un œil ou la bouche pour le placer.';
const ONGLETS = [['Yeux', 'Fais glisser un œil pour le placer.', 0], ['Bouche', 'Fais glisser la bouche pour la placer.', 0], ['Peau', GLISSE, 2], ['Coque', 'Dans sa coque, la pièce imprimée en 3D autour de l\'écran.', 3], ['Code', GLISSE, 4]], COQ = 3, OCODE = 4; let onglet = 0, plusElt = false, ecran = '', avantEcran = null;
const TEINTES = ['#3a9be0', '#5cc8a8', '#9be03a', '#ffcb2e', '#ee4438', '#a070e0', '#8a5a3a', '#2a1830'];
const PEAUX = ['#f0b060', '#ffd27a', '#c87c44', '#8a5a3a', '#5cc8a8', '#3a9be0', '#4a3480', '#9fb2c6', '#ee4438', '#ece6f4', '#2a2140'];
let ed, outil = 4, taille = 4, calque = 0, coul = 1, coul2 = 0, slot = 0, peinture = 0, plein = true, rep = 1, nrep = 6, grain = 1, symY = true, elt = 0, passe = [], futur = [], humed = 0;
const toile = new F.Acteur($('toile'));
const photo = () => ({ e: JSON.stringify({ ...ed, fond: 0, devant: 0, pal: 0 }), pal: [...doc.pal], g: grain, base: doc.base, ops: JSON.stringify(doc.ops) }), memo = () => { passe.push(photo()); if (passe.length > 100) passe.shift(); futur = []; };
const garder = () => { const d = F.fermer(ed); ecrire('modifie', passe.length > 0);      // du travail pas encore enregistre
  ecrire('brouillon', d); ecrire('element', ecrireDoc(signe(d))); };
const figerToile = () => toile.figer(ecran === 'visage' ? 0 : humed);      // l'humeur choisie sous l'apercu ; neutre pour dessiner en plein ecran
function rendre() { toile.charger(ed); figerToile(); perso($('mini'), ed); const a = animer($('mini'), ed); a.humeur = humed; if (calme) a.figer(humed); }
function editer(d, id) { fermerEcran(true); arretDefile(); humed = 0; obj = null; ident = id ?? null; ecrire('ident', ident); d = F.verifier(d); ed = F.ouvrir(d); lireDoc(d); majTagsE(); passe = []; futur = []; coul = Math.min(1, doc.pal.length - 1); coul2 = Math.min(2, doc.pal.length - 1); slot = 0; elt = 0; $('f-nom').value = ed.nom; $('e-titre').textContent = ed.bouche ? 'Un visage' : 'Des yeux'; $('f-aut').value = lire('pseudo', ''); tout(); garder(); $('f-source').hidden = !ed.source; $('f-source').textContent = ed.source ? 'Remix ' + dapres(ed) : ''; $('f-source').title = ed.source ? 'Son nom restera affiché avec le tien.' : ''; }
function remettre(f) { obj = null; trace = null; ed = JSON.parse(f.e); doc = { pal: [...f.pal], base: f.base, ops: JSON.parse(f.ops) }; grain = f.g; cache = null; rejouer(0); coul = Math.min(coul, doc.pal.length - 1); coul2 = Math.min(coul2, doc.pal.length - 1); elt = Math.min(elt, ed.yeux.length); tout(); garder(); }
function revenir(de, vers) { if (!de.length) return; vers.push(photo()); remettre(de.pop()); }
let edEnRetard = false;                               // editeur cache : ses vignettes sont dessinees a son ouverture (page)
function tout() { if (edEnRetard = $('editeur').hidden) return; rendre(); majOutils(); majPal(); majElts(); majCoque(); if (onglet === OCODE) { majRecette(); majTagsE(); } $('sauver').textContent = 'Enregistrer'; }
// plein ecran : « visage » dessine sur la peau (e-1), « yeux » retouche les yeux au crayon. Annuler revient a l'etat d'avant l'ouverture
function ouvrirEcran(m, avant = photo()) {
  poser(); ecran = m; avantEcran = avant; figerToile(); $('e-plein').hidden = false; document.body.style.overflow = 'hidden';
  $('ep-titre').textContent = m === 'visage' ? 'Dessiner sur le visage' : 'Retoucher au crayon';
  $('ep-sous').textContent = m === 'visage' ? 'Taches, nez, lunettes… dans le rond, jusqu\'au bord.' : 'Les yeux de « ' + ($('f-nom').value.trim() || 'ce visage') + ' »';
  $('ep-toile').hidden = m !== 'visage'; $('ep-yeux').hidden = m !== 'yeux';
  if (m === 'visage') { $('ep-toile').append($('e-cadre'), $('e-aide')); outil = 0; }
  tout(); $('ep-ok').focus();
}
function fermerEcran(ok) {
  if (!ecran) return; poser(); const m = ecran; ecran = ''; outil = 4; figerToile(); $('e-plein').hidden = true; document.body.style.overflow = '';
  if (m === 'visage') { $('e-colle').insertBefore($('e-cadre'), $('apercu')); $('e-colle').insertBefore($('e-aide'), $('humed')); }
  $('ep-yeux').replaceChildren();
  if (!ok && avantEcran) { memo(); remettre(avantEcran); } else tout(); avantEcran = null;
}
$('e-dessiner').onclick = () => ouvrirEcran('visage');
$('e-sansfond').onclick = () => { const p = photo(), l = passe; editer({ ...F.fermer(yeuxSeuls(F.fermer(ed))), nom: $('f-nom').value || ed.nom }, ident); passe = [...l, p]; futur = []; majOutils(); dire('Fond et bouche enlevés. La flèche ↶ les remet.'); }; $('ep-ok').onclick = () => fermerEcran(true); $('ep-non').onclick = () => fermerEcran(false);
function majRecette() { try { $('e-rec').value = JSON.stringify(Recette.ecrire(F.verifier(F.fermer(ed))), null, 2); } catch (e) { $('e-rec').value = e.message; } }
$('e-rec-copier').onclick = () => tenter(async () => { majRecette(); await navigator.clipboard.writeText($('e-rec').value); dire('Code copié. Donne-le à une IA avec les consignes, ou colle-le dans « Depuis du code ».'); });
// une rangee de pastilles de couleur, et « autre » pour la choisir librement
function pastilles(boite, l, v, f, nom) {
  const lv = String(v || '').toLowerCase(), ll = !lv || l.includes(lv) ? l : [lv, ...l];
  boite.replaceChildren(...ll.map(c => { const b = el('button', { ariaLabel: nom + ' ' + c, onclick: () => f(c) }); b.style.setProperty('--c', c); b.setAttribute('aria-pressed', c === lv); return b; }),
    el('label', { className: 'autre', title: 'Autre couleur' }, el('input', { type: 'color', value: /^#[0-9a-f]{6}$/.test(lv) ? lv : '#000000', ariaLabel: 'Autre couleur', onchange: e => f(e.target.value) })));
  return boite;
}
// ---- coque : la couleur du filament est aussi celle de la peau, pour que l'ecran se fonde dans la piece ----
function majCoque() { const q = ed.coque; majKTypes(); $('k-coul').value = q.couleur; $('k-acc').value = q.accent; $('k-lien').value = q.modele; $('k-peau').disabled = ed.pal[0] === q.couleur; }
// les formes de coque, chacune dessinee avec les couleurs de ce visage
const GENRES_K = [['Simples', [0, 5, 6, 36]], ['Animaux', [2, 8, 9, 10, 11, 22, 23, 24, 25, 26, 27, 28, 38]], ['Monstres', [1, 12, 16, 17, 20, 39]], ['Fantastiques', [21, 29, 30, 31]], ['Fêtes', [4, 7]], ['Robots et espace', [3, 14, 15, 32]], ['Héros', [18, 19]], ['Nature et gourmandises', [13, 33, 34, 35, 37]]], K_COURTS = [0, 1, 2, 3, 8, 16, 21, 31];      // K_COURTS : montrees d'abord
const MOTS_K = { 0: 'boule', 1: 'diable', 4: 'halloween', 5: 'pompon hiver', 6: 'pierre', 7: 'noel pere', 8: 'panda', 9: 'toutou', 10: 'crapaud', 11: 'chouette', 12: 'halloween drap', 13: 'fruit', 14: 'saturne anneau espace', 15: 'jeu video console', 16: 'halloween dracula cape', 17: 'halloween egypte bandes', 18: 'armure casque', 19: 'corsaire chapeau', 20: 'halloween chapeau magie', 22: 'paques', 23: 'goupil', 24: 'criniere', 25: 'banquise', 26: 'mer poisson dents', 27: 'guepe insecte', 28: 'halloween insecte', 29: 'cheval corne', 30: 'dino', 31: 'alien martien ovni espace', 32: 'cosmonaute casque', 33: 'amanite foret', 34: 'desert plante', 35: 'fruit', 36: 'roi reine prince', 37: 'gateau muffin', 38: 'pieuvre mer', 39: 'frankenstein halloween' };
function majKTypes() {
  const prendre = i => { if (ed.coque.type === i) return; memo(); ed.coque.type = i; rendre(); majOutils(); majKTypes(); garder(); }, vig = i => el('i', { className: 'kq', innerHTML: '<svg viewBox="0 0 200 210" aria-hidden="true">' + F.coque({ ...ed.coque, type: i }) + '</svg>' }), t = ed.coque.type;
  $('k-types').replaceChildren(...(K_COURTS.includes(t) ? K_COURTS : [t, ...K_COURTS.slice(0, -1)]).map(i => { const b = el('button', { onclick: () => prendre(i) }, vig(i), F.COQUES[i]); b.setAttribute('aria-pressed', t === i); return b; }));
  $('k-toutes').replaceChildren(boutonMenu('Toutes les coques (' + F.COQUES.length + ')', () => menuRecherche({ titre: 'Choisir une coque', quoi: 'une coque', l: GENRES_K.flatMap(([cat, l]) => l.map(i => ({ nom: F.COQUES[i], cat, mots: MOTS_K[i], ici: ed.coque.type === i, vig: () => vig(i), f: () => prendre(i) }))) })));
}
let enCoque = false; const finCoque = () => { enCoque = false; majCoque(); majPal(); majElts(); majOutils(); garder(); };
function peindrePeau(c) { const v = ed.pal[0]; doc.pal[0] = c; cache = null; rejouer(0); ed.yeux.forEach(o => { if (o.paup === v) o.paup = c; }); }
$('k-coul').oninput = e => { if (!enCoque) { memo(); enCoque = true; } const v = e.target.value; if (ed.pal[0] === ed.coque.couleur) peindrePeau(v); ed.coque.couleur = v; rendre(); };
$('k-acc').oninput = e => { if (!enCoque) { memo(); enCoque = true; } ed.coque.accent = e.target.value; rendre(); };
$('k-coul').onchange = $('k-acc').onchange = finCoque;
$('k-peau').onclick = () => { memo(); peindrePeau(ed.coque.couleur); rendre(); majElts(); finCoque(); };
$('k-lien').onchange = e => { const t = e.target.value.trim(), l = F.lien(t); if (t && !l) dire('Lien refusé. Utilise une adresse https de MakerWorld, Printables, Thingiverse, Cults3D, Thangs ou GitHub.'); memo(); ed.coque.modele = l; majCoque(); majOutils(); garder(); };
function majOutils() {
  pictos('outils', OUTILS.map(o => o.slice(0, 2)), outil, i => { poser(); outil = i; if (![2, 5, 6, 7, 8, 9, 10].includes(i)) slot = 0; majPal(); majOutils(); }); $('outils').children[4].remove();
  $(ecran ? 'histo2' : 'histo').replaceChildren(...(obj ? [picto('ok', 'Terminer (Entrée)', { className: 'go', onclick: poser })] : []), picto('annuler', 'Annuler (Ctrl+Z)', { disabled: !passe.length, onclick: () => revenir(passe, futur) }), picto('retablir', 'Rétablir (Ctrl+Y)', { disabled: !futur.length, onclick: () => revenir(futur, passe) }));
  choix('tailles', NOMT, TAILLES.indexOf(taille), i => { taille = TAILLES[i]; refaire(); majOutils(); }); [...$('tailles').children].forEach((b, i) => { b.ariaLabel = NOMT[i]; b.className = 'seul'; const p = el('i', { className: 'pt' }); p.style.width = p.style.height = 4 + i * 5 + 'px'; b.replaceChildren(p); });
  pictos('calques', [['derriere', 'Dessiner derrière les yeux'], ['devant', 'Dessiner devant les yeux : nez, moustache, lunettes']], calque, i => { calque = i; refaire(); majOutils(); });
  pictos('repet', [['simple', 'Une seule fois'], ['miroir', 'Miroir : des deux côtés à la fois'], ['rosace', 'Rosace : répété en rond autour du centre']], rep, i => { rep = i; refaire(); majOutils(); }); $('z-nrep').hidden = rep !== 2; $('nrep').value = nrep; $('nrep-n').textContent = nrep + ' fois';
  const libre = obj && !obj.k, forme = obj ? obj.k > 5 : outil > 5 && outil < 11, paint = obj ? !libre : outil === 2 || (outil > 4 && outil < 11);
  $('z-sel').hidden = !obj || !!trace; $('z-sel').replaceChildren(...ACTIONS.map(([n, t, f]) => picto(n, t, { onclick: f })));
  $('grilles').replaceChildren(...GRILLES.map(([g, n, t]) => { const b = el('button', { className: 'seul', ariaLabel: t, onclick: () => changerGrain(g) }, pixels(n)); b.setAttribute('aria-pressed', g === grain); return b; })); $('z-paint').hidden = !paint; $('z-plein').hidden = !forme; $('z-taille').hidden = !(obj ? libre || obj.k === 5 || !plein : outil < 2 || outil === 5 || (forme && !plein));
  pictos('plein', [['plein', 'Forme pleine'], ['rond', 'Seulement le contour']], plein ? 0 : 1, i => { plein = !i; refaire(); majOutils(); });
  const c1 = doc.pal[coul], c2 = doc.pal[coul2], fonds = [c1, 'linear-gradient(' + c1 + ',' + c2 + ')', 'radial-gradient(circle,' + c1 + ',' + c2 + ' 70%)'];
  $('paint').replaceChildren(...['Couleur unie', 'Dégradé droit', 'Dégradé rond'].map((n, i) => { const b = el('button', { className: 'nuance', ariaLabel: n, onclick: () => { peinture = i; if (!i) slot = 0; refaire(); majPal(); majOutils(); } }); b.style.setProperty('--c', fonds[i]); b.setAttribute('aria-pressed', i === peinture); return b; }));
  $('deuxc').hidden = !peinture; $('deuxc').replaceChildren(...[c1, c2].map((c, i) => { const b = el('button', { className: 'avec', onclick: () => { slot = i; majPal(); majOutils(); } }, el('i', { className: 'gout' }), i ? 'Fin' : 'Début'); b.firstChild.style.background = c; b.setAttribute('aria-pressed', i === slot); return b; }), picto('echange', 'Inverser le dégradé', { onclick: () => { [coul, coul2] = [coul2, coul]; refaire(); majPal(); majOutils(); } }));
  choix('e-ong', ONGLETS.map(o => o[0]), onglet, i => { poser(); const avant = onglet; onglet = i; if (i === 1) elt = ed.yeux.length; else if (i === 0 && elt >= ed.yeux.length) elt = 0; majOutils(); if (avant < 2 || i < 2) majElts(); if (i === OCODE) { majRecette(); majTagsE(); } });
  [0, 2, 3, 4].forEach(k => $('e-' + k).hidden = k !== ONGLETS[onglet][2]); $('e-1').hidden = ecran !== 'visage'; $('e-cadre').hidden = onglet === COQ && !ecran; $('apercu').hidden = onglet !== COQ || !!ecran; majPeaux();
  $('e-aide').textContent = ecran !== 'visage' ? ONGLETS[onglet][1] : obj && obj.k !== 2 ? (obj.k === 5 ? 'Tire les points pour ajuster, le vert pour courber.' : 'Tire les points pour ajuster, le jaune pour tourner.') : OUTILS[outil][2]; guide(); $('toile').style.cursor = outil === 4 ? 'move' : 'crosshair';
  $(ecran ? 'histo' : 'histo2').replaceChildren();
  choix('humed', F.HUMEURS.map(h => h.nom), humed, i => { arretDefile(); humed = i; rendre(); majOutils(); });
  $('humed').append(picto(defile ? 'stop' : 'lire', defile ? 'Arrêter' : 'Voir toutes les humeurs à la suite', { className: 'go', onclick: defiler }));
}
const GRILLES = [[1, 0, 'Dessin lisse (240 × 240)'], [2, 11, 'Petits pixels (120 × 120)'], [4, 7, 'Gros pixels (60 × 60)'], [8, 5, 'Énormes pixels (30 × 30)']];
function pixels(n) { const i = el('i', { className: 'pi' }), c = 20 / (n || 1), k = (c - .4).toFixed(2); let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (Math.hypot(x - (n - 1) / 2, y - (n - 1) / 2) < n / 2) d += 'M' + (2 + x * c).toFixed(2) + ' ' + (2 + y * c).toFixed(2) + 'h' + k + 'v' + k + 'h-' + k + 'Z'; i.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" style="fill:currentColor;stroke:none">' + (n ? '<path d="' + d + '"/>' : '<circle cx="12" cy="12" r="10"/>') + '</svg>'; return i; }
// passe d'une humeur a l'autre, pour voir ce visage dans tous ses etats
let defile = 0; const arretDefile = () => { clearInterval(defile); defile = 0; };
function defiler() { if (defile) arretDefile(); else { const pas = () => { humed = (humed + 1) % F.HUMEURS.length; const a = acteurs.get($('mini')); a.humeur = humed; if (calme) a.figer(humed); figerToile(); majOutils(); }; defile = setInterval(pas, 1800); pas(); } majOutils(); }
addEventListener('keydown', e => { if (e.defaultPrevented || !(e.ctrlKey || e.metaKey) || $('editeur').hidden || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) && e.target.type !== 'range') return; const k = e.key.toLowerCase(); if (k === 'z' && !e.shiftKey && trace) ; else if (k === 'z' && !e.shiftKey) revenir(passe, futur); else if (k === 'y' || k === 'z') revenir(futur, passe); else return; e.preventDefault(); });
addEventListener('keydown', e => { if (!obj || trace || $('editeur').hidden || /^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(e.target.tagName) && e.key !== 'Escape') return; if (e.key === 'Enter') poser(); else if (e.key === 'Escape') poser(); else if (['Delete', 'Backspace'].includes(e.key)) ACTIONS[3][2](); else return; e.preventDefault(); });
$('nrep').oninput = e => { nrep = +e.target.value; refaire(); $('nrep-n').textContent = nrep + ' fois'; guide(); };
function majPal() {
  const pris = slot ? coul2 : coul;
  $('pal').replaceChildren(...doc.pal.map((c, i) => { const b = el('button', { ariaLabel: 'Couleur ' + c, onclick: () => { if (slot) coul2 = i; else coul = i; if (outil === 1 || outil === 3) outil = 0; refaire(); majOutils(); majPal(); } }); b.style.setProperty('--c', c); b.setAttribute('aria-pressed', i === pris); return b; }));
  $('cou').value = doc.pal[pris]; $('plusc').disabled = doc.pal.length > 31;
}
let enCouleur = false;
$('cou').oninput = e => { if (!enCouleur) { poser(); memo(); enCouleur = true; } doc.pal[slot ? coul2 : coul] = e.target.value; cache = null; rejouer(0); rendre(); };
$('cou').onchange = () => { enCouleur = false; majPal(); majOutils(); garder(); };
$('plusc').onclick = () => { poser(); memo(); doc.pal.push(doc.pal[slot ? coul2 : coul]); cache = null; rejouer(0); if (slot) coul2 = doc.pal.length - 1; else coul = doc.pal.length - 1; majPal(); majOutils(); garder(); $('cou').click(); };

// ---- le dessin est une image de depart et une liste d'elements, rejoues dans l'ordre : chacun reste modifiable ----
// element : k outil, d calque, c et c2 couleurs, p 0 uni 1 droit 2 rond, plein, t epaisseur, g taille des pixels, rep et n repetitions, puis sa geometrie
let doc = { pal: [], base: null, ops: [] }, cache = null, obj = null;
const FORMES = { 6: 'rond', 7: 'carre', 8: 'triangle', 9: 'etoile', 10: 'coeur' }, encre = el('canvas', { width: N, height: N }).getContext('2d', { willReadFrequently: true });
const reglages = () => ({ d: calque, c: coul, c2: coul2, p: peinture, plein, t: taille, g: grain, rep, n: nrep });
const depart = (fond, devant, fam = []) => { const sert = new Set(); for (const i of fond) sert.add(i); for (const i of devant) sert.add(i); return { fond, devant, fam, sert }; };
const signe = d => { let h = 7; for (const c of d.pal + d.fond + d.devant) h = (h * 31 + c.charCodeAt(0)) | 0; return h; };
const ecrireDoc = h => { const b = doc.base; b.txt ??= F.fermer({ fond: b.fond, devant: b.devant }); return { h, g: grain, pal: doc.pal, ...b.txt, fam: b.fam, ops: doc.ops }; };
function lireDoc(d) {                                // les elements de ce dessin, s'il a ete fait sur cet appareil
  const h = signe(d), x = [lire('element', null), ...lire('elements', [])].find(x => x?.h === h); cache = null; obj = null;
  try { if (x) { const o = F.ouvrir({ fond: x.fond, devant: x.devant }); doc = { pal: x.pal, base: depart(o.fond, o.devant, x.fam), ops: x.ops }; grain = x.g ?? 1; rejouer(0); if (signe(F.fermer(ed)) === h) return; } } catch {}
  ed = F.ouvrir(d); cache = null; doc = { pal: [...ed.pal], base: depart(ed.fond.slice(), ed.devant.slice()), ops: [] }; grain = finesse(ed.fond, ed.devant);
}
// ---- repetitions : miroir, ou rosace autour du centre de l'ecran ; chacune est une matrice 2 x 2 ----
const tours = o => o.rep === 1 ? [[1, 0, 0, 1], [-1, 0, 0, 1]] : o.rep === 2 ? Array.from({ length: o.n }, (_, i) => { const a = i * 2 * Math.PI / o.n, c = Math.cos(a), s = Math.sin(a); return [c, s, -s, c]; }) : [[1, 0, 0, 1]];
const tourner = ([a, b, c, d], x, y, m = N / 2) => [a * (x - m) + c * (y - m) + m, b * (x - m) + d * (y - m) + m], inverse = ([a, b, c, d]) => [a, c, b, d];
const carreau = (a, g, x, y, k) => { for (let j = y * g; j < y * g + g; j++) for (let i = x * g; i < x * g + g; i++) a[j * N + i] = k; };
function tampon(a, o, k, x, y) {
  const g = o.g, M = N / g, n = Math.max(1, Math.round(o.t / g)), d = Math.floor(n / 2), r2 = n > 3 ? n * n / 4 : 1e9;
  const pose = (cx, cy, m) => { cx = Math.floor(cx / g); cy = Math.floor(cy / g); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const u = i - n / 2 + .5, v = j - n / 2 + .5; if (u * u + v * v > r2) continue; let X = cx - d + i; const Y = cy - d + j; if (m) X = M - 1 - X; if (X >= 0 && Y >= 0 && X < M && Y < M) carreau(a, g, X, Y, k); } };
  if (o.rep === 2) for (const t of tours(o)) pose(...tourner(t, x, y, (N - 1) / 2).map(Math.round)); else { pose(x, y, 0); if (o.rep) pose(x, y, 1); }
}
function ligne(a, o, k, x0, y0, x1, y1) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 1; i <= n; i++) tampon(a, o, k, Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n)); }
// ---- degrades : les teintes intermediaires sont ajoutees a la fin de la palette, une trame fine les fond entre elles ----
const TRAME = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16), rvb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
function teintes(o, s) {                             // numeros des couleurs de l'element ; 0 est transparent sur le calque de devant
  const debut = o.d ? 1 : 0, garde = new Set([0]); doc.ops.forEach(q => { garde.add(q.c); if (q.p) garde.add(q.c2); });
  const libres = () => { const l = []; if (doc.pal.length > 24) for (let i = 1; i < doc.pal.length; i++) if (!garde.has(i) && !doc.base.sert.has(i) && !s.pris.has(i)) l.push(i); return l; };
  const no = (c, i, repli) => { if (i >= debut && s.pal[i] === c) return i; let k = s.pal.indexOf(c, debut); if (k < 0) { k = s.pal.length < 32 ? s.pal.length : libres()[0] ?? -1; if (k < 0) return repli; s.pal[k] = c; s.pris.add(k); } return k; };
  const un = no(s.pal[o.c], o.c, 1); if (!o.p) return [un];
  const deux = no(s.pal[o.c2], o.c2, un), a = rvb(s.pal[un]), b = rvb(s.pal[deux]), n = Math.max(2, Math.min(9, 34 - s.pal.length + libres().length, Math.ceil(Math.max(...a.map((v, i) => Math.abs(v - b[i]))) / 10) + 1));
  const l = Array.from({ length: n }, (_, i) => i === 0 ? un : i === n - 1 ? deux : no('#' + a.map((v, j) => Math.round(v + (b[j] - v) * i / (n - 1)).toString(16).padStart(2, '0')).join(''), -1, un)); s.fam = [l, ...s.fam]; return l;
}
const melange = (l, t, x, y) => l[Math.min(l.length - 1, Math.floor(Math.max(0, Math.min(1, t)) * (l.length - 1) + TRAME[(y & 3) * 4 + (x & 3)]))];
function chemin(o) {
  const p = new Path2D(), a = Math.max(1, Math.abs(o.w / 2)), b = Math.max(1, Math.abs(o.h / 2)), k = FORMES[o.k];
  if (o.k === 5) { p.moveTo(o.x0, o.y0); p.quadraticCurveTo(2 * o.mx - (o.x0 + o.x1) / 2, 2 * o.my - (o.y0 + o.y1) / 2, o.x1, o.y1); }
  else if (k === 'rond') p.ellipse(0, 0, a, b, 0, 0, 7); else if (k === 'carre') p.rect(-a, -b, 2 * a, 2 * b);
  else if (k === 'coeur') { p.moveTo(0, b); p.bezierCurveTo(-a * .35, b * .55, -a, b * .15, -a, -b * .4); p.bezierCurveTo(-a, -b * 1.18, -a * .18, -b * 1.2, 0, -b * .5); p.bezierCurveTo(a * .18, -b * 1.2, a, -b * 1.18, a, -b * .4); p.bezierCurveTo(a, b * .15, a * .35, b * .55, 0, b); p.closePath(); }
  else { const l = k === 'triangle' ? [[0, -1], [1, 1], [-1, 1]] : Array.from({ length: 10 }, (_, i) => { const t = i * Math.PI / 5, r = i % 2 ? .42 : 1; return [Math.sin(t) * r / .951, (-Math.cos(t) * r + .0955) / .9045]; }); l.forEach(([x, y], i) => p[i ? 'lineTo' : 'moveTo'](x * a, y * b)); p.closePath(); }
  return p;
}
function voisins(a, s, x, y) {                       // la zone d'une meme couleur, ou d'un meme degrade
  const m = new Uint8Array(N * N); x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= N || y >= N) return m;
  const de = a[y * N + x], ok = new Uint8Array(32); ok[de] = 1; s.fam.forEach(f => { if (f.includes(de)) f.forEach(i => ok[i] = 1); });
  const p = [y * N + x]; while (p.length) { const i = p.pop(); if (m[i] || !ok[a[i]]) continue; m[i] = 1; const X = i % N; if (X) p.push(i - 1); if (X < N - 1) p.push(i + 1); if (i >= N) p.push(i - N); if (i < N * N - N) p.push(i + N); } return m;
}
const points = o => { const l = []; for (let i = 0; i < o.pts.length; i += 2) l.push(local(o, o.pts[i] * o.w, o.pts[i + 1] * o.h).map(Math.round)); return l; };
function executer(o, s) {                            // dessine un element sur l'etat s
  const a = o.d ? s.devant : s.fond, g = o.g, M = N / g;
  if (o.k < 2) { const k = o.k ? 0 : teintes({ ...o, p: 0 }, s)[0], l = points(o); tampon(a, o, k, ...l[0]); for (let i = 1; i < l.length; i++) ligne(a, o, k, ...l[i - 1], ...l[i]); return; }
  if (o.k === 2) {
    const C = (N - 1) / 2, dx = o.x1 - o.x0, dy = o.y1 - o.y0, tire = Math.hypot(dx, dy) > 6, fait = new Uint8Array(N * N);
    const zones = tours(o).map(t => { const z = voisins(a, s, ...tourner(t, o.x0, o.y0, C)), q = inverse(t); let x0 = N, y0 = N, x1 = 0, y1 = 0; if (o.p) z.forEach((v, i) => { if (v) { const [x, y] = tourner(q, i % N, i / N | 0, C); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }); return { q, z, x0, y0, x1, y1 }; }), l = teintes(o, s);
    for (const { q, z, x0, y0, x1, y1 } of zones) {
      const px = tire ? o.x0 : (x0 + x1) / 2, py = tire ? o.y0 : o.p === 2 ? (y0 + y1) / 2 : y0, ux = tire ? dx : 0, uy = tire ? dy : y1 - y0 || 1, R = (tire ? Math.hypot(dx, dy) : Math.hypot(x1 - x0, y1 - y0) / 2.4) || 1;
      for (let i = 0; i < N * N; i++) if (z[i] && !fait[i]) { fait[i] = 1; if (!o.p) { a[i] = l[0]; continue; } const X = Math.floor(i % N / g), Y = Math.floor((i / N | 0) / g), [x, y] = tourner(q, X * g + (g - 1) / 2, Y * g + (g - 1) / 2, C); a[i] = melange(l, o.p === 2 ? Math.hypot(x - px, y - py) / R : ((x - px) * ux + (y - py) * uy) / (ux * ux + uy * uy), X, Y); }
    }
    return;
  }
  const l = teintes(o, s), x = encre, trait = o.k === 5, m = N / 2, p = chemin(o), e = 1 / g; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, N, N); let d = '#000';
  if (o.p) {
    if (trait) { const cx = (o.x0 + o.x1) / 2, cy = (o.y0 + o.y1) / 2, r = Math.hypot(o.x1 - o.x0, o.y1 - o.y0) / 2 || 1; d = o.p === 2 ? x.createRadialGradient(cx, cy, 0, cx, cy, r) : x.createLinearGradient(o.x0, o.y0, o.x1, o.y1 + .01); }
    else { const r = Math.max(Math.abs(o.w), Math.abs(o.h), 2) / 2, h = Math.max(1, Math.abs(o.h / 2)); d = o.p === 2 ? x.createRadialGradient(0, 0, 0, 0, 0, r) : x.createLinearGradient(0, -h, 0, h); }
    d.addColorStop(0, '#000'); d.addColorStop(1, '#fff');
  }
  x.fillStyle = x.strokeStyle = d; x.lineCap = x.lineJoin = 'round'; const ep = Math.max(o.t, g);
  for (const [a, b, c, d] of tours(o)) {
    x.setTransform(a * e, b * e, c * e, d * e, (m - a * m - c * m) * e, (m - b * m - d * m) * e);
    if (trait) { x.lineWidth = ep; x.stroke(p); continue; }
    x.save(); x.translate(o.x, o.y); x.rotate(o.r); if (o.plein) x.fill(p); else { x.clip(p); x.lineWidth = ep * 2; x.stroke(p); } x.restore();
  }
  const q = x.getImageData(0, 0, M, M).data; for (let Y = 0; Y < M; Y++) for (let X = 0; X < M; X++) { const i = (Y * M + X) * 4; if (q[i + 3] > 127) carreau(a, g, X, Y, l.length > 1 ? melange(l, q[i] / 255, X, Y) : l[0]); }
}
const copie = s => ({ fond: s.fond.slice(), devant: s.devant.slice(), pal: [...s.pal], fam: s.fam, pris: new Set(s.pris) });
function avant(i) {                                  // l'etat juste avant l'element i, garde pour ne pas tout rejouer a chaque mouvement
  if (!cache || cache.i > i) cache = { i: 0, s: copie({ fond: grossir(doc.base.fond, grain), devant: grossir(doc.base.devant, grain), fam: doc.base.fam, pal: doc.pal, pris: [] }) };
  for (; cache.i < i; cache.i++) executer(doc.ops[cache.i], cache.s); return cache.s;
}
function rejouer(i) {
  let s = avant(i); if (doc.ops.slice(i).some(o => s.pal[o.c] !== doc.pal[o.c] || (o.p && s.pal[o.c2] !== doc.pal[o.c2]))) { cache = null; s = avant(i); }
  s = copie(s); for (; i < doc.ops.length; i++) executer(doc.ops[i], s); ed.fond = s.fond; ed.devant = s.devant; ed.pal = s.pal;
}
function ajouter(o) {
  if (doc.ops.length >= 200) { const s = avant(80); doc.pal = [...s.pal]; doc.base = depart(s.fond, s.devant, s.fam); doc.ops = doc.ops.slice(80); cache = null; }      // au-dela, les plus anciens sont fondus dans l'image
  doc.ops.push(o); return o;
}
let tr, tmemo = 0; function refaire() {              // l'element choisi prend les reglages affiches
  if (!obj) return; const r = reglages(); if (Object.keys(r).some(k => obj[k] !== r[k])) { if (performance.now() - tmemo > 600) memo(); tmemo = performance.now(); Object.assign(obj, r); }
  rejouer(doc.ops.indexOf(obj)); vite(); clearTimeout(tr); tr = setTimeout(() => trace || garder(), 300);
}
function poser() { if (!obj) return; obj = null; guide(); majPal(); majOutils(); garder(); }      // plus rien n'est choisi
function choisir(o) { obj = o; ({ d: calque, c: coul, c2: coul2, p: peinture, plein, t: taille, rep, n: nrep } = o); slot = 0; guide(); majPal(); majOutils(); }
function permuter(s) { const l = doc.ops, i = l.indexOf(obj), j = i + s; if (j < 0 || j >= l.length) return; memo(); [l[i], l[j]] = [l[j], l[i]]; rejouer(Math.min(i, j)); vite(); garder(); majOutils(); }
const ACTIONS = [['double', 'Dupliquer', () => { memo(); const o = structuredClone(obj); for (const k of ['x', 'y', 'x0', 'y0', 'x1', 'y1', 'mx', 'my']) if (k in o) o[k] += 12; choisir(ajouter(o)); refaire(); }], ['monter', 'Passer devant', () => permuter(1)], ['descendre', 'Passer derrière', () => permuter(-1)],
  ['poubelle', 'Supprimer', () => { memo(); const i = doc.ops.indexOf(obj); doc.ops.splice(i, 1); rejouer(i); vite(); poser(); }]];
// ---- taille des pixels : pour tout le dessin ; l'image de depart reste intacte, on peut donc revenir en arriere ----
const grossir = (a, g) => { if (g < 2) return a; const r = a.slice(); for (let y = 0; y < N; y += g) for (let x = 0; x < N; x += g) carreau(r, g, x / g, y / g, a[(y + (g >> 1)) * N + x + (g >> 1)]); return r; };
const finesse = (...l) => [8, 4, 2].find(g => l.some(a => a.some(v => v)) && l.every(a => a.every((v, i) => { const x = i % N, y = i / N | 0; return v === a[(y - y % g) * N + x - x % g]; }))) ?? 1;      // celle d'un dessin venu d'ailleurs
function changerGrain(g) { if (g === grain && g === ed.grain) return; memo(); grain = ed.grain = g; doc.ops.forEach(o => o.g = g); cache = null; rejouer(0); vite(); majOutils(); garder(); }
// ---- poignees : coins, rotation, ou les deux bouts et le milieu d'un trait ----
const local = (o, u, v) => { const c = Math.cos(o.r), s = Math.sin(o.r); return [o.x + u * c - v * s, o.y + u * s + v * c]; }, dedans = v => Math.max(7, Math.min(N - 7, v));
const demi = o => { const e = o.k ? 0 : o.t / 2 + 2; return [Math.abs(o.w / 2) + e, Math.abs(o.h / 2) + e]; };
function poignees() {
  const o = obj; if (!o || o.k === 2) return []; if (o.k === 5) return [['a', o.x0, o.y0], ['b', o.x1, o.y1], ['m', o.mx, o.my]].map(([n, x, y]) => [n, dedans(x), dedans(y)]);
  const [a, b] = demi(o), l = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [[u, v], ...local(o, u * a, v * b).map(dedans)]), visible = p => p.every(v => v > 7 && v < N - 7);
  l.push(['r', ...([local(o, 0, -b - 18), local(o, 0, b + 18)].find(visible) ?? local(o, 0, -b / 2).map(dedans))]); return l;
}
function guide() {
  const c = $('guide'), E = 3, x = c.getContext('2d'); if (c.width !== N * E) c.width = c.height = N * E; x.setTransform(E, 0, 0, E, 0, 0); x.clearRect(0, 0, N, N); if (ecran !== 'visage') return; const m = N / 2;
  const trait = (f, l = 1, t = []) => { x.setLineDash(t); for (const [k, w] of [['#000a', l + 1], ['#fff', l]]) { x.strokeStyle = k; x.lineWidth = w; x.beginPath(); f(); x.stroke(); } x.setLineDash([]); };
  if (rep && outil !== 11) { x.globalAlpha = .45; trait(() => { if (rep === 1) { x.moveTo(m, 0); x.lineTo(m, N); } else for (let i = 0; i < nrep; i++) { const a = (i + .5) * 2 * Math.PI / nrep - Math.PI / 2; x.moveTo(m, m); x.lineTo(m + m * Math.cos(a), m + m * Math.sin(a)); } }, .5, [3, 3]); x.globalAlpha = 1; }
  const o = obj; if (!o || o.k === 2) return;
  if (o.k !== 5) { const [a, b] = demi(o); x.globalAlpha = .7; trait(() => [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].forEach(([u, v], i) => x[i ? 'lineTo' : 'moveTo'](...local(o, u * a, v * b))), .7, [3, 2]); if (trace && Math.abs(o.x - m) < .1 && Math.abs(o.y - m) < .1) trait(() => { x.moveTo(m - 8, m); x.lineTo(m + 8, m); x.moveTo(m, m - 8); x.lineTo(m, m + 8); }); x.globalAlpha = 1; }
  for (const [n, a, b] of poignees()) { x.beginPath(); x.arc(a, b, 4.2, 0, 7); x.fillStyle = n === 'r' ? '#ffcb2e' : n === 'm' ? '#5cc8a8' : '#fff'; x.fill(); x.lineWidth = 1.4; x.strokeStyle = '#21123a'; x.stroke(); }
}
const aimant = o => { const m = N / 2; if (Math.abs(o.x - m) < 5) o.x = m; if (Math.abs(o.y - m) < 5) o.y = m; }, carrer = (w, h) => { const a = Math.abs(w), b = Math.abs(h), M = Math.max(a, b); return Math.abs(a - b) < M * .1 ? [Math.sign(w || 1) * M, Math.sign(h || 1) * M] : [w, h]; };
function tirer(x, y) {                               // la souris ou le doigt avance, avec un element en cours
  const o = obj, t = trace, m = N / 2; if (t.q) [x, y] = tourner(t.q, x, y);
  if (t.p !== 'neuf' && !t.bouge) { if (Math.hypot(x - t.x, y - t.y) < 1.5) return; t.bouge = true; memo(); }
  if (o.k === 2) { o.x1 = x; o.y1 = y; if (!peinture) return; }
  else if (t.p === 'neuf' && o.k === 5) { o.x1 = x; o.y1 = y; o.mx = (o.x0 + x) / 2; o.my = (o.y0 + y) / 2; }
  else if (t.p === 'neuf') { const c = Math.hypot(t.x - m, t.y - m) < 8, [w, h] = carrer((x - (c ? m : t.x)) * (c ? 2 : 1), (y - (c ? m : t.y)) * (c ? 2 : 1)); o.w = w; o.h = h; o.x = c ? m : t.x + w / 2; o.y = c ? m : t.y + h / 2; aimant(o); }      // en partant du milieu, la forme grandit autour du centre
  else if (t.p === 'tout') { const dx = x - t.x, dy = y - t.y; if (o.k === 5) for (const [a, b] of [['x0', 'y0'], ['x1', 'y1'], ['mx', 'my']]) { o[a] = t.o[a] + dx; o[b] = t.o[b] + dy; } else { o.x = t.o.x + dx; o.y = t.o.y + dy; if (o.k) aimant(o); } }
  else if (o.k === 5) { const [a, b] = t.p === 'a' ? ['x0', 'y0'] : t.p === 'b' ? ['x1', 'y1'] : ['mx', 'my'], X = t.o[a] + x - t.x, Y = t.o[b] + y - t.y; if (t.p !== 'm') { o.mx = t.o.mx + (X - t.o[a]) / 2; o.my = t.o.my + (Y - t.o[b]) / 2; } o[a] = X; o[b] = Y; }
  else if (t.p === 'r') { const q = Math.PI / 12; let r = t.o.r + Math.atan2(y - o.y, x - o.x) - Math.atan2(t.y - o.y, t.x - o.x); if (Math.abs(r - Math.round(r / q) * q) < .05) r = Math.round(r / q) * q; o.r = r; }
  else {                                             // un coin : celui d'en face ne bouge pas
    const [u, v] = t.p, c = Math.cos(o.r), s = Math.sin(o.r), dx = x - t.x, dy = y - t.y, [w, h] = carrer(Math.max(4, t.o.w + u * (dx * c + dy * s)), Math.max(4, t.o.h + v * (-dx * s + dy * c)));
    [o.x, o.y] = local(t.o, u * (w - t.o.w) / 2, v * (h - t.o.h) / 2); o.w = w; o.h = h;
  }
  refaire(); guide();
}
function touche(o, x, y, ray) {                      // l'element est-il sous le doigt ?
  if (o.k === 1 || o.k === 2) return false; const c = encre; c.setTransform(1, 0, 0, 1, 0, 0); c.lineWidth = Math.max(o.t, ray);
  if (!o.k) { const l = points(o); return l.some(([a, b], i) => { const [u, v] = l[Math.max(0, i - 1)], dx = a - u, dy = b - v, t = Math.max(0, Math.min(1, ((x - u) * dx + (y - v) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(u + t * dx - x, v + t * dy - y) < c.lineWidth / 2; }); }
  const p = chemin(o); if (o.k === 5) return c.isPointInStroke(p, x, y);
  const a = Math.cos(o.r), s = Math.sin(o.r), dx = x - o.x, dy = y - o.y, u = dx * a + dy * s, v = -dx * s + dy * a; if (o.plein) return c.isPointInPath(p, u, v) || c.isPointInStroke(p, u, v); c.lineWidth = Math.max(o.t * 2, ray); return c.isPointInStroke(p, u, v);
}
function saisir(x, y, ray) {                         // toucher une poignee, un element, ou commencer une forme
  const prendre = (p, q) => { if (q) [x, y] = tourner(q, x, y); trace = { p, q, x, y, o: { ...obj } }; };
  if (obj) {
    const p = poignees().map(p => [Math.hypot(p[1] - x, p[2] - y), p[0]]).sort((a, b) => a[0] - b[0])[0], c = Math.cos(obj.r), s = Math.sin(obj.r), dx = x - obj.x, dy = y - obj.y, [a, b] = demi(obj);
    if (p && p[0] < ray) return prendre(p[1]); if (obj.k === 5 ? touche(obj, x, y, ray) : Math.abs(dx * c + dy * s) <= a && Math.abs(-dx * s + dy * c) <= b) return prendre('tout');
    poser();
  }
  if (outil === 11) { for (const o of [...doc.ops].reverse()) for (const t of tours(o)) { const q = inverse(t); if (touche(o, ...tourner(q, x, y), ray)) { choisir(o); return prendre('tout', q); } } return; }
  memo(); obj = ajouter({ k: outil, ...reglages(), x0: x, y0: y, x1: x, y1: y, mx: x, my: y, x, y, w: 2, h: 2, r: 0 }); trace = { p: 'neuf', x, y }; refaire(); guide();
}
function lacher() {
  const t = trace; trace = null; if (!obj) return;
  if (obj.k === 2) return poser();
  if (t.p === 'neuf') {
    if (obj.k === 5) { if (Math.hypot(obj.x1 - obj.x0, obj.y1 - obj.y0) < 4) { obj.x0 -= 35; obj.x1 += 35; } }
    else { if (Math.max(Math.abs(obj.w), Math.abs(obj.h)) < 6) { obj.w = obj.h = 70; obj.x = t.x; obj.y = t.y; aimant(obj); } obj.w = Math.max(4, Math.abs(obj.w)); obj.h = Math.max(4, Math.abs(obj.h)); }      // un simple clic pose une forme prete a ajuster
    refaire();
  }
  guide(); majPal(); majOutils(); garder();
}
function finTrait(l) {                               // le trait a main levee devient un element : des points dans un cadre qu'on peut deplacer et etirer
  const X = l.map(p => p[0]), Y = l.map(p => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), w = Math.max(1, x1 - x0), h = Math.max(1, y1 - y0), x = (x0 + x1) / 2, y = (y0 + y1) / 2;
  ajouter({ k: outil, ...reglages(), x, y, w, h, r: 0, pts: l.flatMap(p => [+((p[0] - x) / w).toFixed(4), +((p[1] - y) / h).toFixed(4)]) }); rejouer(doc.ops.length - 1); vite(); majPal(); majOutils(); garder();
}
const posl = e => { const r = $('toile').getBoundingClientRect(); return [(e.clientX - r.left) / r.width * N, (e.clientY - r.top) / r.height * N, 20 / r.width * N]; }, pos = e => posl(e).slice(0, 2).map(v => Math.max(0, Math.min(N - 1, Math.floor(v))));
let trace = null, demande = 0; const vite = () => { if (!demande) demande = requestAnimationFrame(() => { demande = 0; rendre(); }); };
$('toile').onpointerdown = e => {
  if (e.button || trace) return; e.preventDefault(); const [x, y] = pos(e);
  if (outil === 3) {                                 // une teinte de degrade choisie devient une couleur de la palette
    const i = ed.devant[y * N + x] || ed.fond[y * N + x], c = ed.pal[i]; coul = doc.pal.indexOf(c); if (coul < 0) { if (doc.pal.length < 32) { memo(); coul = doc.pal.push(c) - 1; cache = null; rejouer(0); garder(); } else coul = Math.min(i, doc.pal.length - 1); } outil = 0; majPal(); majOutils(); return;
  }
  $('toile').setPointerCapture(e.pointerId);
  if (outil === 2 || outil > 4) { if (outil === 2) saisir(x, y, 0); else saisir(...posl(e)); return; }
  memo();
  if (outil === 4) {
    const l = [...ed.yeux, ...(ed.bouche ? [ed.bouche] : [])]; if (!l.length) return;
    const D = o => Math.hypot(o.x - x / 2, o.y - y / 2); let m = 0; l.forEach((o, i) => { if (D(o) < D(l[m])) m = i; }); elt = m; if (onglet < 2) { onglet = m < ed.yeux.length ? 0 : 1; majOutils(); } trace = { dx: l[m].x - x / 2, dy: l[m].y - y / 2 }; majElts(); return;
  }
  trace = { x, y, l: [[x, y]] }; tampon(calque ? ed.devant : ed.fond, reglages(), outil ? 0 : coul, x, y); vite();
};
$('toile').onpointermove = e => {
  if (!trace) return; const [x, y] = pos(e);
  if (obj) { const [a, b] = posl(e); tirer(a, b); return; }
  if (outil === 4) { const o = actuelElt(); o.x = Math.round(Math.max(0, Math.min(U - 1, x / 2 + trace.dx))); o.y = Math.round(Math.max(0, Math.min(U - 1, y / 2 + trace.dy))); jumeau(); vite(); return; }
  if (x === trace.x && y === trace.y) return; ligne(calque ? ed.devant : ed.fond, reglages(), outil ? 0 : coul, trace.x, trace.y, x, y); trace.x = x; trace.y = y; trace.l.push([x, y]); vite();
};
$('toile').onpointerup = $('toile').onpointercancel = () => { if (obj && trace) lacher(); else if (trace) { const l = trace.l; trace = null; if (l) finTrait(l); else { majOutils(); garder(); } } };

const actuelElt = () => elt < ed.yeux.length ? ed.yeux[elt] : ed.bouche;
function jumeau() { if (!symY || ed.yeux.length !== 2 || elt > 1) return; const o = ed.yeux[elt], j = ed.yeux[1 - elt]; Object.assign(j, { ...o, x: Math.max(0, Math.min(U - 1, U - o.x)), cote: -o.cote, paup: j.paup }); if (!o.modele) delete j.modele; if (!o.humeurs) delete j.humeurs; }
// reglages d'un oeil en template : le panneau est construit d'apres les "params" du template
function reglagesTpl(z, o, T, fin) {
  let R; try { R = Calques.resoudre(T, o.modele.reglages, ed.pal[0]); } catch (e) { z.append(el('p', { textContent: 'Template « ' + T.nom + ' » : ' + e.message })); return; }
  let pris = false; const couls = [];
  const regle = (id, v) => { if (!pris) { memo(); pris = true; } o.modele = { ...o.modele, reglages: { ...o.modele.reglages, [id]: v } }; jumeau(); vite(); if (o.modele.dessin) atelier?.voir(); }, lache = () => { pris = false; majOutils(); garder(); };
  for (const p of R.params) {
    const v = R.valeurs[p.id], id = 'e-t-' + p.id;
    if (p.type === 'couleur') { couls.push(el('label', {}, el('input', { type: 'color', value: v, oninput: e => regle(p.id, e.target.value), onchange: lache }), p.nom)); continue; }
    if (p.type === 'oui') { z.append(el('label', { className: 'l' }, el('input', { type: 'checkbox', checked: v, onchange: e => { regle(p.id, e.target.checked); lache(); } }), p.nom)); continue; }
    const i = p.type === 'nombre' ? el('input', { type: 'range', id, min: p.min, max: p.max, step: p.pas, value: v, oninput: e => regle(p.id, +e.target.value), onchange: lache })
      : el('select', { id, onchange: e => { regle(p.id, e.target.value); lache(); } }, ...p.options.map(x => el('option', { value: x, textContent: x })));
    i.value = v; z.append(el('div', { className: 'champ' }, el('label', { htmlFor: id, textContent: p.nom }), i));
  }
  if (couls.length) z.append(el('div', { className: 'cch' }, ...couls));
  const mettre = r => { memo(); o.modele = { ...o.modele, reglages: r }; jumeau(); fin(); };
  z.append(el('div', { className: 'l' }, el('button', { textContent: 'Au hasard', onclick: () => mettre(F.hasardReglages(R.params)) }), el('button', { textContent: 'Par défaut', onclick: () => mettre({}) })));
}
// "mes yeux" : des yeux regles, gardes a part du visage, a poser sur n'importe quel visage
function mesYeux(z, o, fin) {
  const l = lire('mes-yeux', []);
  const s = el('select', { id: 'e-mes', onchange: e => { const m = F.lireModele(l[+e.target.value]); if (!m) return; memo(); o.modele = m; jumeau(); fin(); } },
    el('option', { value: '', textContent: l.length ? 'Choisir…' : 'Aucun pour l\'instant' }), ...l.map((m, i) => el('option', { value: i, textContent: m.nom + ' · ' + m.tpl })));
  z.append(el('div', { className: 'champ' }, el('label', { htmlFor: 'e-mes', textContent: 'Mes yeux' }), s));
  if (o.modele) z.append(el('button', { textContent: 'Garder ces yeux dans « Mes yeux »', onclick: () => {
    const nom = prompt(Langue.T('Nom de ces yeux ?'), o.modele.tpl); if (!nom) return;
    if (!ecrire('mes-yeux', [{ ...structuredClone(o.modele), nom: nom.trim().slice(0, 24) }, ...l].slice(0, 40))) return dire('Plus de place pour garder ces yeux : supprime-en dans « Mes yeux ».'); majElts(); dire('Gardés dans « Mes yeux ». Tu peux les poser sur un autre visage.');
  } }));
}
// yeux dessines au crayon (yeux/dessin.js) : un atelier, garde d'un panneau a l'autre, pour l'oeil choisi
let atelier = null, atO = null, atD = null, atMemo = 0, atGarde = 0;
const NEUTRE = () => ({ ...Calques.norm(F.HUMEURS[0]), gx: 0, gy: 0, clin: 0, t: 0 }), rgbH = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const coteDe = o => o.cote > 0 ? 'droit' : 'gauche', tplDessin = o => { try { return Dessin.versTemplate(o.modele.dessin, coteDe(o)); } catch { return null; } };
// un template devient un dessin : ses yeux, avec ces reglages et la peau du visage, ramenes a une grille
function depuisTpl(T, reglages, n) { const r = Dessin.depuisModele(Calques.preparer(Calques.resoudre(T, reglages, ed.pal[0]).modele), n, NEUTRE()); Dessin.marquer(r.dessin, T.nom, reglages); return r; }
const refaireTpl = (S, n) => { const T = F.TEMPLATES.find(t => t.nom === S.tpl); if (!T) throw new Error('Template « ' + S.tpl + ' » introuvable.'); return depuisTpl(T, S.reglages, n).dessin; };
function versDessin(o, T, reglages, fin) {
  let r; try { r = depuisTpl(T, reglages, 128); } catch (e) { return dire('Template « ' + T.nom + ' » : ' + e.message); }
  memo(); o.modele = { tpl: F.DESSINE, reglages: { regard: r.regard, pixels: false }, dessin: Dessin.serrer(r.dessin) }; jumeau(); fin();
  dire('Dessin fait à partir de « ' + T.nom + ' ». Retouche-le au crayon, ou annule pour revenir.');
}
function atelierOeil(z, o, fin) {
  const ny = ed.yeux.length;
  if (!atelier) atelier = new Dessin.Atelier(el('div', { id: 'atelier' }), o.modele.dessin, D => {
    if (atelier?.trait || !atO?.modele?.dessin) return;      // pendant un trait, la grille seulement : le visage suit quand on lache
    if (Date.now() - atMemo > 1500) memo(); atMemo = Date.now();      // un point d'annulation du visage par serie de traits
    atO.modele = { ...atO.modele, dessin: atD = Dessin.serrer(D) }; const o = atO, e = elt; elt = ed.yeux.indexOf(o); jumeau(); elt = e; vite();
    clearTimeout(atGarde); atGarde = setTimeout(() => { majOutils(); garder(); }, 400);
  }, (D, c) => {     // sous la grille : l'oeil tel que le visage le montre, avec la peau du visage
    const M = F.modeleOeil({ ...atO.modele, dessin: Dessin.serrer(D) }, ed.pal[0], c === 'droit' ? 1 : -1); if (!M) throw new Error('rien à montrer');
    return { M, fond: rgbH(ed.pal[0]), e: NEUTRE() };
  }, refaireTpl);
  if (atO !== o || atD !== o.modele.dessin) { atO = o; atD = o.modele.dessin; atelier.charger(atD); }
  atelier.fixer(symY && ny === 2 ? null : coteDe(o));      // sans « les deux yeux pareils », chaque oeil du visage a son dessin
  // partir d'un template ou de « mes yeux »
  const mes = lire('mes-yeux', []).filter(m => m.tpl !== F.DESSINE);
  const dep = el('select', { id: 'e-dep' }, ...F.TEMPLATES.map((t, i) => el('option', { value: 't' + i, textContent: t.nom })), ...mes.map((m, i) => el('option', { value: 'm' + i, textContent: 'Mes yeux : ' + m.nom })));
  z.append(el('div', { className: 'champ' }, el('label', { htmlFor: 'e-dep', textContent: 'Partir de' }), el('div', { className: 'l' }, dep, el('button', { textContent: 'Partir de ces yeux', onclick: () => {
    const v = dep.value, m = v[0] === 'm' && mes[+v.slice(1)], T = m ? F.TEMPLATES.find(t => t.nom === m.tpl) : F.TEMPLATES[+v.slice(1)];
    if (T) versDessin(o, T, m ? m.reglages : {}, fin);
  } }))), atelier.racine);
}
const OEIL = { x: 60, y: 48, rx: 18, ry: 19, cote: 0, ri: 11, fente: 0, lueur: 0, blanc: '#ffffff', iris: '#3a9be0', paup: '#f0b060', trt: '#2a1830' };
const BOUCHE = { x: 60, y: 92, w: 30, style: 1, lueur: 0, trt: '#2a1830', dedans: '#8c1c3c', dent: '#ffffff', langue: '#ff7088' };
// styles de bouche, dans l'ordre du moteur : [nom, couleurs qui servent, nom de la couleur « dent », nom du reglage « dents »]
const STYLES_B = [['Simple', 'dl'], ['Dents', 'dnl', 'Dents', 'Taille des dents'], ['Crocs', 'dnl', 'Crocs', 'Taille des crocs'], ['Citrouille', 'dnl', 'Dents', 'Taille des dents'], ['Charbons', ''], ['Barres LED', ''], ['Chat', 'dl'], ['Bec', 'dn', 'Bec'], ['Moustache', 'dln', 'Moustache'], ['Langue tirée', 'dl'], ['Zigzag', 'd', '', 'Taille des zigzags'], ['Petite ronde', 'dl'],
  ['Cœur', 'dl'], ['Lèvres', 'dn', 'Lèvres'], ['Cousue', 'd', '', 'Écart des points'], ['Dents serrées', 'dn', 'Dents', 'Largeur des dents'], ['Lapin', 'dnl', 'Dents', 'Largeur des dents'], ['Vague', 'd', '', 'Taille des vagues'], ['Requin', 'dn', 'Dents', 'Taille des dents'], ['Grand rire', 'dnl', 'Dents', 'Taille des dents'], ['En coin', 'dl'],
  ['Vampire', 'dnl', 'Canines', 'Largeur des canines'], ['Défenses', 'dnl', 'Défenses', 'Largeur des défenses'], ['Pixels', 'dl', '', 'Taille des pixels'], ['Chewing-gum', 'n', 'Bulle'], ['Triangle', 'dl'], ['Barbichette', 'dln', 'Barbichette', 'Longueur de la barbe'], ['Édentée', 'dnl', 'Dents', 'Taille des dents'], ['Tétine', 'dn', 'Bouton', 'Taille du bouton'], ['Bave', 'dln', 'Goutte', 'Taille de la goutte']];
const GENRES_B = ['Simples', 'Avec des dents', 'Monstres', 'Monstres', 'Drôles', 'Robots', 'Animaux', 'Animaux', 'Drôles', 'Drôles', 'Monstres', 'Simples', 'Simples', 'Simples', 'Monstres', 'Avec des dents', 'Animaux', 'Simples', 'Animaux', 'Avec des dents', 'Simples', 'Monstres', 'Monstres', 'Robots', 'Drôles', 'Simples', 'Drôles', 'Drôles', 'Drôles', 'Drôles'];
const DENT_B = { 7: '#f0982e', 8: '#3a2414', 13: '#e8486a', 24: '#ff8fc4', 26: '#3a2414', 28: '#ffd23e', 29: '#8fd8ff' };         // un bec orange, une moustache brune, des levres roses, une bulle rose... tant qu'on n'a pas choisi
const bouchePour = (b, style) => ({ ...b, style, dent: b.dent === (DENT_B[b.style] ?? '#ffffff') ? DENT_B[style] ?? '#ffffff' : b.dent });
// vignettes des yeux : un visage nu avec ces yeux, recadre sur les yeux
const vCache = new Map(), vCv = el('canvas'); let vAct = null;
function vigYeux(m, o, f) {
  const c = el('canvas', { width: 176, height: 80 }), cle = JSON.stringify([m, ed.pal[0], o.rx, o.ry, f?.code]); c.setAttribute('aria-hidden', 'true');
  let img = vCache.get(cle);
  if (!img) {
    vAct ??= new F.Acteur(vCv); const oe = { ...OEIL, rx: o.rx, ry: o.ry, paup: ed.pal[0], ...(m ? { modele: m } : {}) };
    try { vAct.charger({ ...ed, fond: new Uint8Array(N * N), devant: new Uint8Array(N * N), yeux: [{ ...oe, x: 35, y: 60, cote: -1 }, { ...oe, x: 85, y: 60, cote: 1 }], bouche: null }); vAct.figer(f ?? 0); } catch { return c; }
    img = el('canvas', { width: 176, height: 80 }); img.getContext('2d').drawImage(vCv, 20, 75, 200, 91, 0, 0, 176, 80);
    if (vCache.size > 80) vCache.clear(); vCache.set(cle, img);
  }
  c.getContext('2d').drawImage(img, 0, 0); return c;
}
// vignettes des bouches : un visage sans yeux, souriant bouche ouverte pour voir les dents
function vigBouche(style) {
  const c = el('canvas', { width: 176, height: 80 }), cle = JSON.stringify(['b', style, ed.pal[0], { ...ed.bouche, x: 0, y: 0, w: 0, style: 0, dent: ed.bouche && bouchePour(ed.bouche, style).dent }]); c.setAttribute('aria-hidden', 'true');
  let img = vCache.get(cle);
  if (!img) {
    vAct ??= new F.Acteur(vCv);
    try { vAct.charger({ ...ed, fond: new Uint8Array(N * N), devant: new Uint8Array(N * N), yeux: [], bouche: style < 0 ? null : { ...bouchePour(ed.bouche ?? BOUCHE, style), x: 60, y: 60, w: 30 } }); vAct.figer({ ...F.HUMEURS[1], ouvert: 90 }); } catch { return c; }
    img = el('canvas', { width: 176, height: 80 }); img.getContext('2d').drawImage(vCv, 20, 75, 200, 91, 0, 0, 176, 80);
    if (vCache.size > 80) vCache.clear(); vCache.set(cle, img);
  }
  c.getContext('2d').drawImage(img, 0, 0); return c;
}
const CRAYON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-5L16 4l4 4L9 19Z"/><path d="M13.5 6.5l4 4"/></svg>';
const yeuxBase = () => [{ nom: 'Classique', m: null, sous: 'de base' }, ...F.TEMPLATES.map(t => ({ nom: t.nom, m: { tpl: t.nom, reglages: {} }, sous: 'de base' }))];
const yeuxMiens = () => lire('mes-yeux', []).map(x => ({ nom: x.nom, m: F.lireModele(x), sous: 'les tiens' })).filter(x => x.m);
function mettreYeux(o, m, fin) { memo(); if (m) o.modele = structuredClone(m); else delete o.modele; jumeau(); fin(); }
// des tuiles de yeux ; la tuile choisie a un bord rouge
// pour : le code d'une humeur ; ces tuiles choisissent alors ses yeux a elle, pas ceux de tous les jours
function tuilesYeux(o, l, fin, pour) {
  const sv = (pour ? pour in (o.humeurs ?? {}) ? o.humeurs[pour]?.tpl ?? '' : null : o.modele?.tpl ?? '');
  return el('div', { className: 'tuiles2', role: 'group', ariaLabel: 'Style des yeux' }, ...l.map(t => {
    const b = el('button', { onclick: () => { if (!t.ici) { if (pour) yeuxHumeur(o, { [pour]: t.m }, fin); else mettreYeux(o, t.m, fin); } } }, vigYeux(t.m, o), el('span', { textContent: t.nom }), el('small', { textContent: t.sous }));
    b.setAttribute('aria-pressed', !!t.ici || (t.sous === 'de base' && sv !== F.DESSINE && (t.m?.tpl ?? '') === sv)); return b;
  }));
}
const GENRES_Y = { Classique: 'Humains', 'Dessiné': 'Dessinés', ...Object.fromEntries(F.TEMPLATES.map(t => [t.nom, t.genre])) }, YEUX_COURTS = ['Classique', 'Réaliste', 'Manga', 'Robot', 'Chat', 'Étourdi', 'Émotif'];      // YEUX_COURTS : montres d'abord, les autres sont dans « Tous les yeux »
// d'autres yeux selon l'humeur : { code: modele }, null pour l'oeil classique, undefined pour revenir a ceux de tous les jours
function yeuxHumeur(o, l, fin) {
  const h = { ...o.humeurs }; for (const [k, m] of Object.entries(l)) if (m === undefined) delete h[k]; else h[k] = m && structuredClone(m);
  if (Object.keys(h).length > F.MAXH) return dire('Pas plus de ' + F.MAXH + ' humeurs avec leurs propres yeux.');
  memo(); if (Object.keys(h).length) o.humeurs = h; else delete o.humeurs; jumeau();
  const i = F.HUMEURS.findIndex(x => x.code === Object.keys(l)[0]); if (i >= 0 && Object.keys(l).length === 1) { arretDefile(); humed = i; } fin();
}
const YEUX_EXPRESSIFS = { content: 'Rieur', fache: 'Furieux', surpris: 'Étourdi', dodo: 'Fatigué' };
let plisH = false;
function selonHumeur(o, fin) {
  const tiennes = [...hcarte, ...hlocal, ...hmiennes.map(x => x.f)].filter((f, i, l) => l.findIndex(g => g.code === f.code) === i), codes = Object.keys(o.humeurs ?? {}), connues = [...F.HUMEURS.slice(1), ...tiennes];
  const l = [...connues, ...codes.filter(c => !connues.some(f => f.code === c)).map(c => ({ ...(F.trouver(c) ?? F.HUMEURS[0]), code: c, nom: F.trouver(c)?.nom ?? c }))];
  const tuile = f => {
    const a = codes.includes(f.code), m = a ? o.humeurs[f.code] : o.modele ?? null, b = el('button', { title: 'Choisir ses yeux quand il est « ' + f.nom + ' »', onclick: () => tousYeux(o, fin, f) }, vigYeux(m, o, f), el('span', { textContent: f.nom }), el('small', { textContent: a ? m?.tpl ?? 'Classique' : 'comme d\'habitude' }));
    b.setAttribute('aria-pressed', a); return b;
  };
  return el('details', { open: plisH || codes.length > 0, ontoggle: e => { plisH = e.target.open; } }, el('summary', { textContent: 'D\'autres yeux selon l\'humeur' + (codes.length ? ' (' + codes.length + ')' : '') }), el('div', { className: 'plie' },
    el('p', { className: 'note', textContent: 'Touche une humeur pour lui donner ses propres yeux. Ils changent pendant un clignement, sur le site comme sur la carte. Une humeur que tu as créée prend sinon les yeux de l\'expression dont elle part.' }),
    el('div', { className: 'tuiles2', role: 'group', ariaLabel: 'Yeux selon l\'humeur' }, ...l.map(tuile)),
    el('div', { className: 'l' }, el('button', { textContent: 'Yeux expressifs partout', title: 'Rieur, furieux, étourdi et fatigué, en un clic', onclick: () => yeuxHumeur(o, Object.fromEntries(Object.entries(YEUX_EXPRESSIFS).map(([k, t]) => [k, { tpl: t, reglages: {} }])), fin) }),
      ...(codes.length ? [el('button', { textContent: 'Toujours les mêmes yeux', onclick: () => yeuxHumeur(o, Object.fromEntries(codes.map(c => [c, undefined])), fin) })] : []))));
}
// tous les yeux : ceux de base et les tiens (« Mes yeux »). pour : la fiche d'une humeur, pour choisir ses yeux a elle
function tousYeux(o, fin, pour) {
  const sv = pour ? pour.code in (o.humeurs ?? {}) ? o.humeurs[pour.code]?.tpl ?? '' : null : o.modele?.tpl ?? '', l = t => ({ nom: t.nom, cat: t.sous === 'les tiens' ? 'Les tiens' : GENRES_Y[t.nom] ?? 'Humains', sous: t.sous === 'les tiens' ? t.sous : '', ici: t.sous === 'de base' && sv !== F.DESSINE && (t.m?.tpl ?? '') === sv, vig: () => vigYeux(t.m, o), f: () => pour ? yeuxHumeur(o, { [pour.code]: t.m }, fin) : mettreYeux(o, t.m, fin) });
  menuRecherche({ titre: pour ? 'Ses yeux : ' + pour.nom : 'Choisir des yeux', quoi: 'des yeux', large: true, l: [...yeuxMiens(), ...yeuxBase()].map(l),
    plus: pour && pour.code in (o.humeurs ?? {}) ? [el('div', { className: 'l' }, el('button', { className: 'fort', textContent: 'Comme d\'habitude', onclick: () => { yeuxHumeur(o, { [pour.code]: undefined }, fin); $('menu-c').close(); } }))] : [] });
}
// retoucher au crayon : les yeux deviennent un dessin, ouvert en plein ecran
function retoucher(o, fin) {
  const avant = photo();
  if (!(o.modele?.tpl === F.DESSINE && o.modele.dessin)) {
    const T = o.modele && F.TEMPLATES.find(t => t.nom === o.modele.tpl);
    if (T) versDessin(o, T, o.modele.reglages, fin); else { memo(); o.modele = { tpl: F.DESSINE, reglages: {}, dessin: Dessin.serrer(Dessin.exemple(48)) }; jumeau(); fin(); }
    if (!o.modele?.dessin) return;
  }
  ouvrirEcran('yeux', avant);
}
function majElts() {
  const ny = ed.yeux.length, fin = () => { tout(); garder(); }, boite = $('champs'); boite.replaceChildren(); $('elts').replaceChildren();
  if (ecran === 'yeux') {                              // plein ecran : l'atelier du crayon pour l'oeil choisi
    const z = $('ep-yeux'), o = ed.yeux[Math.min(elt, ny - 1)]; z.replaceChildren();
    if (o?.modele?.dessin) {
      atelierOeil(z, o, fin); const pd = z.firstElementChild, r = atelier.racine;
      if (!r.dataset.trois) {                         // trois colonnes, comme un logiciel de dessin : outils et couleurs, la grille, les calques
        r.dataset.trois = 1; const k = [...r.children], col = (...e) => el('div', { className: 'at-col' }, ...e);
        r.replaceChildren(col(k[4], k[6], k[7], k[8], k[9]), col(k[5], k[10]), col(k[0], k[1], k[2], k[3])); r.classList.add('at-trois');
      }
      const T = tplDessin(o), rg = el('div', { className: 'plie' }); if (T) reglagesTpl(rg, o, T, fin);
      z.append(el('details', {}, el('summary', { textContent: 'Repartir d\'autres yeux' + (T ? ', ou changer leurs réglages' : '') }), el('div', { className: 'plie' }, pd, rg)));
    }
  }
  let pris = false; const lache = () => { pris = false; majOutils(); garder(); };
  const g = el('div', { className: 'glis' }), rg = (n, v, a, b, f) => g.append(el('label', {}, n, el('input', { type: 'range', min: a, max: b, value: v, oninput: e => { if (!pris) { memo(); pris = true; } f(+e.target.value); jumeau(); vite(); }, onchange: lache })));
  if (onglet === 1) {                                  // la bouche : un style par tuile, « Aucune » l'enleve
    // bouche fermee, plusieurs styles se reduisent au meme trait : choisir un style montre « Content », bouche ouverte
    elt = ny; const b = ed.bouche, BS = ['Aucune', ...STYLES_B.map(s => s[0])];
    const mettre = i => { memo(); if (!i) ed.bouche = null; else { ed.bouche = bouchePour(ed.bouche || BOUCHE, i - 1); if (!F.HUMEURS[humed].ouvert) { arretDefile(); humed = 1; } } fin(); }, ici = b ? b.style + 1 : 0, courts = [0, 1, 2, 3, 7, 10, 20, 22];
    boite.append(el('div', { className: 'tuiles2', role: 'group', ariaLabel: 'Style de la bouche' }, ...(courts.includes(ici) ? courts : [ici, ...courts.slice(0, -1)]).map(i => { const t = el('button', { onclick: () => mettre(i) }, vigBouche(i - 1), el('span', { textContent: BS[i] })); t.setAttribute('aria-pressed', i === ici); return t; })),
      el('div', { className: 'l' }, boutonMenu('Toutes les bouches (' + STYLES_B.length + ')', () => menuRecherche({ titre: 'Choisir une bouche', quoi: 'une bouche', l: BS.map((nom, i) => ({ nom, cat: GENRES_B[i - 1] ?? 'Simples', ici: i === ici, vig: () => vigBouche(i - 1), f: () => mettre(i) })) }))));
    if (!b) return;
    rg('Largeur', b.w, 4, 45, v => { b.w = v; }); rg('Épaisseur', b.ep ?? 100, 50, 200, v => { b.ep = v; }); rg('Hauteur', b.haut ?? 100, 50, 200, v => { b.haut = v; }); if (STYLES_B[b.style][3]) rg(STYLES_B[b.style][3], b.dents ?? 100, 50, 200, v => { b.dents = v; }); boite.append(g);
  } else {                                             // un bouton par oeil, seulement s'ils ne sont pas regles ensemble
    if (elt >= ny) elt = 0; if (!ny) { boite.append(el('p', { textContent: 'Pas d\'yeux sur ce visage.' }), el('button', { className: 'fort', textContent: '+ Ajouter un œil', onclick: () => { memo(); ed.yeux.push({ ...OEIL }); elt = 0; fin(); } })); return; }
    if (!(ny === 2 && symY)) choix('elts', ed.yeux.map((_, i) => ny === 2 ? (ed.yeux[i].x < ed.yeux[1 - i].x || (!i && ed.yeux[0].x === ed.yeux[1].x) ? 'Œil gauche' : 'Œil droit') : ny > 1 ? 'Œil ' + (i + 1) : 'Œil'), elt, i => { elt = i; majElts(); });
  }
  const o = actuelElt(); if (!o) return;
  const plus = el('div', { className: 'plie' }), dt = el('details', { open: plusElt, ontoggle: e => { plusElt = e.target.open; } }, el('summary', { textContent: 'Plus de réglages' }), plus); let z = boite;
  const change = (k, v) => { if (!pris) { memo(); pris = true; } o[k] = v; jumeau(); vite(); };
  const glis = (n, k, a, b) => { const i = el('input', { type: 'range', id: 'e-' + k, min: a, max: b, value: o[k], oninput: e => change(k, +e.target.value), onchange: lache }); z.append(el('div', { className: 'champ' }, el('label', { htmlFor: 'e-' + k, textContent: n }), i)); };
  const liste = (n, k, l) => { const s = el('select', { id: 'e-' + k, onchange: e => { change(k, +e.target.value); lache(); } }, ...l.map(([v, t]) => el('option', { value: v, textContent: t }))); s.value = o[k]; z.append(el('div', { className: 'champ' }, el('label', { htmlFor: 'e-' + k, textContent: n }), s)); };
  const coche = (n, k) => z.append(el('label', { className: 'l' }, el('input', { type: 'checkbox', checked: !!o[k], onchange: e => { change(k, +e.target.checked); lache(); } }), n));
  const couls = l => z.append(el('div', { className: 'cch' }, ...l.map(([k, n]) => el('label', {}, el('input', { type: 'color', value: o[k], oninput: e => change(k, e.target.value), onchange: lache }), n))));
  if (elt < ny) {
    // style : l'oeil classique, un template de yeux/modeles.js, ou des yeux dessines au crayon
    const dess = o.modele?.tpl === F.DESSINE && !!o.modele.dessin, T = !dess && o.modele && F.TEMPLATES.find(t => t.nom === o.modele.tpl);
    z.append(el('div', { className: 'e-ligne' }, el('h3', { textContent: ny === 2 && symY ? 'Ses yeux' : 'Cet œil' }), boutonMenu('Tous les yeux (' + yeuxBase().length + ')', () => tousYeux(o, fin))));
    const tu = tuilesYeux(o, [...(dess ? [{ nom: 'Au crayon', m: o.modele, sous: 'dessinés', ici: true }] : []), ...yeuxBase().filter(t => YEUX_COURTS.includes(t.nom) || t.nom === o.modele?.tpl)], fin);
    tu.append(el('button', { className: 'crayon', innerHTML: CRAYON, onclick: () => retoucher(o, fin) }, 'Retoucher au crayon')); z.append(tu);
    const k = o.ry / o.rx; rg('Taille', o.rx, 3, 36, v => { o.rx = v; o.ry = Math.max(3, Math.min(36, Math.round(v * k))); });
    if (ny === 2) { const [a, b] = ed.yeux[0].x <= ed.yeux[1].x ? ed.yeux : [ed.yeux[1], ed.yeux[0]], m = (a.x + b.x) / 2; rg('Écart', b.x - a.x, 4, U - 1, v => { a.x = Math.round(Math.max(0, m - v / 2)); b.x = Math.round(Math.min(U - 1, m + v / 2)); }); }
    z.append(g);
    // couleur : l'iris de l'oeil classique, ou la couleur d'iris du template
    let cur, put;
    if (!T && !dess) { cur = o.iris; put = c => { o.iris = c; }; }
    else if (T) { const p = T.params.find(p => p.type === 'couleur' && /iris/i.test(p.id)) ?? T.params.find(p => p.type === 'couleur'); if (p) { try { cur = Calques.resoudre(T, o.modele.reglages, ed.pal[0]).valeurs[p.id]; } catch { } put = c => { o.modele = { ...o.modele, reglages: { ...o.modele.reglages, [p.id]: c } }; }; } }
    if (put) z.append(el('h3', { textContent: 'Couleur' }), pastilles(el('div', { className: 'teintes', role: 'group', ariaLabel: 'Couleur des yeux' }), TEINTES, cur, c => { memo(); put(c); jumeau(); fin(); }, 'Yeux'));
    z.append(selonHumeur(o, fin)); z = plus; glis('Largeur', 'rx', 3, 36); glis('Hauteur', 'ry', 3, 36);
    if (dess) z.append(el('p', { className: 'note', textContent: 'Yeux dessinés au crayon : « Retoucher au crayon » pour les changer.' }));
    else if (T) reglagesTpl(z, o, T, fin); else { glis('Centre', 'ri', 1, 30); couls([['blanc', 'Fond'], ['paup', 'Paupière'], ['trt', 'Contour']]); coche('Œil de chat', 'fente'); }
    if (ny === 2) z.append(el('label', { className: 'l' }, el('input', { type: 'checkbox', checked: symY, onchange: e => { symY = e.target.checked; if (symY) { memo(); jumeau(); fin(); } else majElts(); } }), 'Les deux yeux pareils'));
    mesYeux(z, o, fin); if (ny < 4) z.append(el('button', { textContent: '+ Ajouter un œil', onclick: () => { memo(); ed.yeux.push({ ...(ed.yeux[0] || OEIL), x: 60, y: 26, cote: 0 }); symY = false; elt = ed.yeux.length - 1; fin(); } })); if (!T) liste('Lumière', 'lueur', [[0, 'aucune'], [1, 'qui pulse'], [2, 'pleine, couleur selon l\'humeur']]); liste('C\'est l\'œil', 'cote', [[-1, 'de gauche'], [0, 'du milieu'], [1, 'de droite']]);
    z.append(el('button', { textContent: 'Supprimer cet œil', onclick: () => { memo(); ed.yeux.splice(elt, 1); elt = 0; fin(); } }));
  } else { z = plus; const [, k, n] = STYLES_B[o.style]; couls([['trt', k ? 'Contour' : 'Couleur'], ...(k.includes('d') ? [['dedans', 'Intérieur']] : []), ...(k.includes('n') ? [['dent', n]] : []), ...(k.includes('l') ? [['langue', 'Langue']] : [])]); coche('Lumière qui pulse', 'lueur'); }
  boite.append(dt);
}
// peau : la couleur 0 du dessin ; la coque la suit si elle avait la meme couleur
function majPeaux() { pastilles($('peaux'), PEAUX, ed.pal[0], mettrePeau, 'Peau'); }
function mettrePeau(c) { if (c === ed.pal[0]) return; memo(); const avant = ed.pal[0]; peindrePeau(c); if (ed.coque.couleur === avant) ed.coque.couleur = c; tout(); garder(); }
function vierge() {
  return F.fermer({ nom: Langue.T('Nouveau'), auteur: '', pal: ['#f0b060', '#2a1830', '#ffd27a', '#c87c44', '#ffffff', '#ee4438', '#5cc8a8'], fond: new Uint8Array(N * N), devant: new Uint8Array(N * N), coque: { type: 0, couleur: '#f0b060', accent: '#ee4438', modele: '' },
    yeux: [{ ...OEIL, x: 35, cote: -1 }, { ...OEIL, x: 85, cote: 1 }], bouche: { ...BOUCHE } });
}
$('nouv').onclick = () => editer(vierge()); $('c-yeux').onclick = () => editer(F.fermer({ ...yeuxSeuls(vierge()), nom: Langue.T('Mes yeux') }));      // Creer > Des yeux : un visage reduit aux yeux $('nouv').prepend(dessin('neuf')); $('img').prepend(dessin('photo'));
$('img').onclick = () => $('fic').click();
// garde dans chaque voisinage la couleur la plus frequente : enleve le bruit d'une photo reduite a 28 couleurs
function lisser(a, n) { const r = a.slice(), v = new Uint8Array(n); for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { v.fill(0); let m = a[y * N + x]; v[m] = 1; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const c = a[(y + j) * N + x + i]; if (++v[c] > v[m]) m = c; } r[y * N + x] = m; } return r; }
$('fic').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const b = await createImageBitmap(f), c = el('canvas', { width: N, height: N }), x = c.getContext('2d', { willReadFrequently: true }), s = Math.min(b.width, b.height);
    x.fillStyle = '#1c2a44'; x.fillRect(0, 0, N, N); x.imageSmoothingQuality = 'high'; x.drawImage(b, (b.width - s) / 2, (b.height - s) / 2, s, s, 0, 0, N, N);
    const p = x.getImageData(0, 0, N, N).data, K = 28, pts = Array.from({ length: N * N }, (_, i) => [p[i * 4], p[i * 4 + 1], p[i * 4 + 2]]);
    const D = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2, cs = [pts[0]], dm = pts.map(q => D(q, pts[0]));
    while (cs.length < K) { let m = 0; dm.forEach((d, i) => { if (d > dm[m]) m = i; }); if (dm[m] < 30) break; cs.push(pts[m]); pts.forEach((q, i) => dm[i] = Math.min(dm[i], D(q, pts[m]))); }
    let idx; for (let t = 0; t < 7; t++) { const so = cs.map(() => [0, 0, 0, 0]); idx = pts.map(q => { let m = 0, d = 1e9; cs.forEach((c, i) => { const e = D(q, c); if (e < d) { d = e; m = i; } }); const s = so[m]; s[0] += q[0]; s[1] += q[1]; s[2] += q[2]; s[3]++; return m; }); if (t < 6) so.forEach((s, i) => { if (s[3]) cs[i] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]; }); }
    const v = F.ouvrir(vierge()); v.nom = Langue.T('Mon image'); v.pal = cs.map(c => '#' + c.map(n => Math.round(n).toString(16).padStart(2, '0')).join('')); v.fond = lisser(Uint8Array.from(idx), cs.length);
    editer(F.fermer(v)); dire('Image importée. Fais glisser les yeux et la bouche pour les placer.');
  } catch { dire("Cette image n'a pas pu être lue. Essaie un PNG ou un JPEG."); }
};
const garderElements = () => { const x = lire('element', null); if (x && !ecrire('elements', [x, ...lire('elements', []).filter(y => y.h !== x.h)].slice(0, 12))) ecrire('elements', [x]); };      // pour retrouver les formes en rouvrant ce visage sur cet appareil
// categories choisies par l'auteur ; celles qui se deduisent (Robots pour une coque robot…) sont cochees et grisees
function majTagsE() {
  const auto = tagsDe({ ...ed, tags: [] }), l = ed.tags ?? [];
  $('e-tags').replaceChildren(...F.TAGS.map(t => { const a = auto.has(t), b = el('button', { textContent: t, disabled: a, title: a ? 'Déduite du visage' : '', onclick: () => { ed.tags = l.includes(t) ? l.filter(x => x !== t) : [...l, t].slice(-4); if (!ed.tags.length) delete ed.tags; garder(); majTagsE(); majRecette(); } }); b.setAttribute('aria-pressed', a || l.includes(t)); return b; }));
}
const signer = () => { ed.nom = $('f-nom').value.trim() || Langue.T('Sans nom'); ed.auteur = $('f-aut').value.trim() || 'Anonyme'; ecrire('pseudo', $('f-aut').value.trim()); garder(); garderElements(); return F.verifier(F.fermer(ed)); };
$('f-nom').oninput = () => { ed.nom = $('f-nom').value; garder(); };
function ranger(d) { mes = [d, ...mes.filter(m => m.nom !== d.nom)].slice(0, 40); const ok = ecrire('mes', mes); majMes(); if (!ok) throw new Error('la mémoire de ce navigateur est pleine. Supprime un visage ou connecte-toi pour enregistrer dans ton compte'); }
let enLigneAussi = false;                             // ce visage est publie : ce qui vient d'etre enregistre est sa nouvelle version
async function enregistrer() {
  enLigneAussi = false;
  const d = signer(); if (!moi) { ranger(d); ecrire('modifie', false); return d; }
  let r; try { r = await api('garder', { id: ident, visage: d }); } catch (x) { if (navigator.onLine) throw x; ranger(d); throw new Error('tu es hors ligne. Le visage est gardé sur cet appareil'); }
  ident = r.id; ecrire('ident', ident); ecrire('modifie', false); enLigneAussi = !!r.version; majCompte(); return d;
}
$('sauver').onclick = () => tenter(async () => { const d = await enregistrer(); montrer(d); dire(enLigneAussi ? 'Nouvelle version enregistrée. Celle en ligne ne change pas : touche « Publier dans la galerie » pour la soumettre.' : '« ' + d.nom + ' » est enregistré ' + (moi ? 'dans ton compte.' : 'sur cet appareil. Connecte-toi pour le retrouver partout.')); });
$('e-carte').onclick = () => tenter(async () => {     // une nouvelle version remplace l'ancienne
  const d = await enregistrer(), i = carte.findIndex(c => c.nom === d.nom && c.auteur === d.auteur); if (i < 0 && carte.length >= MAX) return dire('Ta sélection est pleine : 24 visages maximum.');
  if (i < 0) carte.push(d); else carte[i] = d; ecrire('carte3', carte); majCarte(); montrer(d); dire('« ' + d.nom + ' » est dans ta sélection, prêt à partir sur ta carte.');
});
$('copier').onclick = () => tenter(async () => { const d = signer(); await navigator.clipboard.writeText(F.entete(d)); dire('Copié. Colle-le dans un fichier visage.h de ton projet Arduino.'); });
$('publier').onclick = e => tenter(async () => {
  if (!depot && !moi) { ranger(signer()); return versCompte('Ton visage est gardé sur cet appareil. Connecte-toi pour le soumettre.'); }
  const s = signer(), r = depot ? {} : await accepterVisage(s, ident); if (!r) return;
  e.target.disabled = true;
  try { const d = await enregistrer(); if (depot) dire(await depot.envoyer(d)); else { await api('soumettre', { id: ident, ...r }); majCompte(); dire('Soumis. La modération vérifie qu\'il marche, puis il rejoindra la galerie.'); } montrer(d); } finally { e.target.disabled = false; }
});

// ---------- editeur d'humeurs ----------
// [nom, reglage, a gauche, a droite] : les essentiels d'abord, le reste est replie ; les bornes viennent de moteur.js
const SIMPLES = [['Paupières', 'haut', 'ouvertes', 'fermées'], ['Sourire', 'sourire', 'triste', 'grand']], AUTRES = [['Ouverture de la bouche', 'ouvert', 'fermée', 'grande ouverte'], ['Sourcils', 'incl', 'tristes', 'fâchés'], ['Pupilles', 'pupille', 'petites', 'grandes'], ['Regard, de côté', 'rx', 'la gauche', 'la droite'], ['Regard, en hauteur', 'ry', 'le haut', 'le bas']], PLUS = [
  ['Yeux et regard', [['Joues qui remontent', 'bas', 'non', 'beaucoup'], ['Clin d\'œil', 'oeil', 'œil gauche', 'œil droit'], ['Yeux qui bougent', 'regard', 'fixes', 'partout']]],
  ['Bouche et mouvement', [['Largeur de la bouche', 'large', 'étroite', 'large'], ['Clignements', 'clin', 'jamais', 'souvent'], ['Respiration', 'souffle', 'aucune', 'forte'], ['Rythme de la respiration', 'souffleV', 'lent', 'rapide']]],
  ['Quand il change d\'humeur', [['Il arrive à cette humeur', 'vitesse', 'lentement', 'vite'], ['Cette humeur dure', 'duree', 'peu', 'longtemps'], ['Durée au hasard', 'alea', 'non', 'beaucoup'], ['Elle revient', 'poids', 'jamais', 'souvent']]]];
const recuesH = l => l.map(x => { const f = F.verifierHumeur(x.humeur); return f && { ...x, f }; }).filter(Boolean), fichesH = l => l.map(F.verifierHumeur).filter(f => f && f.num === 255 && !F.trouver(f.code));
let hcarte = fichesH(lire('hcarte', [])), hlocal = fichesH(lire('hmes', [])), hmiennes = [], hcom = [], hed = null, hid = null, hcode = null, hperso = 0;
const codeLocal = () => { const L = 'abcdefghjkmnpqrstuvwxyz', T = L + '23456789', a = crypto.getRandomValues(new Uint8Array(6)); return L[a[0] % L.length] + [...a.slice(1, 5)].map(x => T[x % T.length]).join('') + (2 + a[5] % 8); };      // meme forme que les codes du serveur
const persos = () => [...base, ...mes], enCarte = f => hcarte.findIndex(h => h.code === f.code), ficheH = () => F.verifierHumeur({ ...hed, nom: $('h-nom').value, code: hcode ?? 'brouillon', num: null });
function jouerH(cv, f, d) { const a = animer(cv, d); a.humeur = f; if (calme) a.figer(f); return a; }
const garderH = () => ecrire('hbrouillon', { ...hed, nom: $('h-nom').value, code: hcode ?? 'brouillon', num: null, id: hid });
function editerH(f, id, code, depart) {                      // id : dans le compte ; code : deja donne ; sans code, c'est une nouvelle humeur
  hed = { ...f, etapes: structuredClone(f.etapes ?? []) }; he = 0; hid = id ?? null; hcode = code ?? null; departH = depart ?? null; $('h-nom').value = code || depart ? f.nom : Langue.T('Mon humeur'); $('h-det-anim').open ||= hed.etapes.length > 0; majChampsH(); voirH(); majBoutonsH(); majDepart(); garderH();
}
function voirH() { const d = persos()[hperso] ?? base[0]; if (d && hed) { perso($('h-grand'), d); jouerH($('h-grand'), hed, d); jouerH($('h-yeux'), hed, yeuxSeuls(d)); } }
// sur fond noir, un oeil tout noir disparaitrait : son blanc devient blanc
const sombre = h => { if (!/^#[0-9a-f]{6}$/i.test(h ?? '')) return false; const n = parseInt(h.slice(1), 16); return (.3 * (n >> 16) + .59 * (n >> 8 & 255) + .11 * (n & 255)) < 50; };
// la meme humeur sur des yeux seuls, agrandis, sur fond noir : l'idee du mode a deux ecrans
function yeuxSeuls(d) {
  const v = F.ouvrir(d), noir = '#10101a', l = v.yeux.length > 1 ? [-1, 1] : [0], o = v.yeux[0];
  return { ...v, pal: [noir, ...v.pal.slice(1)], fond: new Uint8Array(N * N), devant: new Uint8Array(N * N), bouche: null,
    yeux: l.map((c, i) => { const e = v.yeux[i] ?? o, k = Math.min(1.6, 23 / Math.max(e.rx, e.ry)), r = e.modele?.reglages, m = e.modele && sombre(r?.blanc) ? { ...e.modele, reglages: { ...r, blanc: '#ffffff' } } : e.modele;
      return { ...e, x: 60 + c * 31, y: 60, rx: Math.round(e.rx * k), ry: Math.round(e.ry * k), paup: noir, blanc: sombre(e.blanc) ? '#ffffff' : e.blanc, ...(m ? { modele: m } : {}) }; }) };
}
function majBoutonsH() { const i = hcode ? enCarte({ code: hcode }) : -1; $('h-carte').textContent = i < 0 ? '+ Ma sélection' : 'Mettre à jour la sélection'; $('h-sauver').textContent = 'Enregistrer'; $('h-info').textContent = hcode ? (i < 0 ? '' : 'Elle partira avec ton prochain envoi. ') + (moi ? 'Enregistrée dans ton compte.' : 'Enregistrée sur cet appareil.') : 'Pas encore enregistrée.'; }
// d'autres points de depart, a cote des officielles : de simples fiches, sans numero. "base" est l'officielle la plus proche.
const enEtapes = (o, ...l) => l.map(e => ({ tenue: 0, passage: 3, ...o, ...e }));
const DEPARTS = [
  ['Étourdi', { base: 3, haut: 18, bas: 6, incl: -15, sourire: -20, ouvert: 105, large: 70, pupille: 30, regard: 0, clin: 4, vitesse: 14, etapes: enEtapes({ haut: 18, bas: 6, incl: -15, sourire: -20, ouvert: 105, large: 70, pupille: 30 }, { rx: 70, ry: 0, coin: 25 }, { rx: 35, ry: 60, bx: 15 }, { rx: -35, ry: 60, haut: 30 }, { rx: -70, ry: 0, coin: -25 }, { rx: -35, ry: -60, bx: -15 }, { rx: 35, ry: -60, haut: 8 }) }],
  ['Amoureux', { base: 1, haut: 6, bas: 12, sourire: 100, ouvert: 30, large: 95, pupille: 75, forme: 1, regard: 25, clin: 6, etapes: enEtapes({ haut: 6, bas: 12, sourire: 100, large: 95, passage: 4, tenue: 2 }, { pupille: 65, ouvert: 25 }, { pupille: 90, ouvert: 45, effet: 2 }) }],
  ['Triste', { base: 0, haut: 32, incl: -60, sourire: -90, ouvert: 0, large: 70, pupille: 65, ry: 45, regard: 25, vitesse: 5, clin: 6 }],
  ['En pleurs', { base: 0, haut: 28, bas: 22, incl: -75, sourire: -100, ouvert: 90, large: 95, pupille: 60, regard: 10, vitesse: 14, etapes: enEtapes({ haut: 28, bas: 22, incl: -75, sourire: -100, large: 95, passage: 2, tenue: 1 }, { ouvert: 70, bx: -6 }, { ouvert: 130, haut: 40, bx: 6 }) }],
  ['Furieux', { base: 2, haut: 26, bas: 14, incl: 90, sourire: -100, ouvert: 60, large: 110, pupille: 30, regard: 15, vitesse: 18, clin: 3, etapes: enEtapes({ haut: 26, bas: 14, incl: 90, sourire: -100, large: 110, pupille: 30, effet: 3, passage: 5, tenue: 3 }, { ouvert: 50 }, { ouvert: 85, haut: 20 }) }],
  ['Paniqué', { base: 3, incl: -45, haut: 0, sourire: -50, ouvert: 80, large: 90, pupille: 18, regard: 0, vitesse: 22, clin: 25, etapes: enEtapes({ haut: 0, incl: -45, sourire: -50, large: 90, pupille: 18, passage: 1, tenue: 2 }, { rx: -75, ouvert: 70 }, { rx: 75, ouvert: 100, effet: 1 }, { rx: -40, ry: -50, ouvert: 60 }, { rx: 60, ry: 30, ouvert: 110, effet: 3, tenue: 4 }) }],
  ['Émerveillé', { base: 1, haut: 0, sourire: 80, ouvert: 100, large: 75, pupille: 90, ry: -20, regard: 40, clin: 5 }],
  ['Méfiant', { base: 0, haut: 48, bas: 24, incl: 20, sourire: -30, ouvert: 0, large: 65, pupille: 45, regard: 0, clin: 3, etapes: enEtapes({ haut: 48, bas: 24, incl: 20, sourire: -30, large: 65, pupille: 45, passage: 6, tenue: 12 }, { rx: -75 }, { rx: 75, coin: 20 }) }],
  ['Coquin', { base: 1, haut: 22, bas: 14, incl: 20, sourire: 75, ouvert: 0, large: 85, regard: 30, etapes: enEtapes({ haut: 22, bas: 14, incl: 20, sourire: 75, large: 85, coin: 45, bx: 15, passage: 3, tenue: 14 }, { rx: 35 }, { rx: 35, oeil: 100, sourire: 100, effet: 2, tenue: 4 }) }],
  ['Fatigué', { base: 4, haut: 62, bas: 4, incl: -15, sourire: -15, ouvert: 0, large: 60, ry: 35, regard: 15, vitesse: 3, clin: 14, etapes: enEtapes({ incl: -15, sourire: -15, large: 60, bas: 4, passage: 12, tenue: 6 }, { haut: 58, ry: 30 }, { haut: 92, ry: 60 }, { haut: 40, ry: 10, effet: 1, passage: 2 }) }],
  ['Gêné', { base: 0, haut: 14, bas: 20, incl: -35, sourire: 45, ouvert: 0, large: 55, pupille: 45, rx: 65, ry: 45, regard: 15, clin: 22 }],
  ['Blasé', { base: 0, haut: 52, sourire: -20, ouvert: 0, large: 80, ry: -10, regard: 20, vitesse: 4, clin: 5 }],
  ['Mort de rire', { base: 1, haut: 24, bas: 52, sourire: 100, ouvert: 150, large: 120, regard: 0, vitesse: 20, clin: 0, etapes: enEtapes({ sourire: 100, large: 120, passage: 1, tenue: 1 }, { haut: 24, bas: 52, ouvert: 150, ry: -20 }, { haut: 32, bas: 58, ouvert: 95, ry: 15 }) }],
  ['Fier', { base: 1, haut: 34, bas: 10, incl: 15, sourire: 65, ouvert: 0, large: 90, pupille: 50, ry: -35, regard: 15, vitesse: 6, clin: 4 }],
  ['Excité', { base: 1, haut: 0, sourire: 100, ouvert: 90, large: 110, pupille: 85, regard: 20, vitesse: 22, clin: 4, etapes: enEtapes({ haut: 0, sourire: 100, large: 110, passage: 1, tenue: 1 }, { ouvert: 90, ry: -35, pupille: 85 }, { ouvert: 130, ry: 25, pupille: 70, bas: 15, effet: 2, passage: 2 }) }],
  ['Boudeur', { base: 2, haut: 30, bas: 6, incl: 35, sourire: -55, ouvert: 0, large: 45, pupille: 50, regard: 0, clin: 6, etapes: enEtapes({ haut: 30, bas: 6, incl: 35, sourire: -55, large: 45, pupille: 50, passage: 4, tenue: 18 }, { rx: -65, ry: 25, bx: -20 }, { rx: -20, ry: 0, tenue: 5 }) }],
  ['Curieux', { base: 0, haut: 4, incl: -15, sourire: 30, ouvert: 15, large: 60, pupille: 75, regard: 10, vitesse: 12, clin: 8, etapes: enEtapes({ haut: 4, incl: -15, sourire: 30, ouvert: 15, large: 60, pupille: 75, passage: 3, tenue: 8 }, { rx: -60, ry: -20 }, { rx: 60, ry: -20, haut: 18 }, { rx: 0, ry: 35, pupille: 88, ouvert: 35, effet: 2 }) }],
  ['Rêveur', { base: 1, haut: 30, sourire: 45, ouvert: 0, large: 70, pupille: 80, ry: -60, regard: 15, vitesse: 3, clin: 6, etapes: enEtapes({ haut: 30, sourire: 45, large: 70, pupille: 80, ry: -60, passage: 14, tenue: 10 }, { rx: -40 }, { rx: 40, haut: 42 }) }],
  ['Malade', { base: 4, haut: 45, bas: 16, incl: -40, sourire: -60, ouvert: 15, large: 85, pupille: 40, regard: 10, vitesse: 5, clin: 12, etapes: enEtapes({ haut: 45, bas: 16, incl: -40, sourire: -60, large: 85, pupille: 40, passage: 8, tenue: 5 }, { ouvert: 10, coin: -25, rx: -15 }, { ouvert: 30, coin: 25, rx: 15, haut: 55 }) }],
  ['Choqué', { base: 3, haut: 0, incl: -20, sourire: -10, ouvert: 170, large: 60, pupille: 15, regard: 0, vitesse: 28, clin: 1 }],
  ['Taquin', { base: 1, haut: 8, bas: 16, sourire: 85, ouvert: 20, large: 80, regard: 15, etapes: enEtapes({ haut: 8, bas: 16, sourire: 85, ouvert: 20, large: 80, passage: 2, tenue: 5 }, { tire: 0 }, { tire: 100, oeil: -100, effet: 2, tenue: 12 }, { tire: 70, oeil: -100, coin: 25, tenue: 3 }) }],
  ['Concentré', { base: 0, haut: 32, bas: 18, incl: 40, sourire: 0, ouvert: 0, large: 50, pupille: 35, ry: 25, regard: 10, vitesse: 8, clin: 2 }],
  ['Dégoûté', { base: 2, haut: 38, bas: 28, incl: -10, sourire: -80, ouvert: 25, large: 85, pupille: 35, rx: -40, regard: 5, clin: 8, etapes: enEtapes({ haut: 38, bas: 28, incl: -10, sourire: -80, ouvert: 25, large: 85, pupille: 35, rx: -40, passage: 3, tenue: 9 }, { tire: 0, coin: 20 }, { tire: 80, coin: -20, haut: 55, effet: 3 }) }],
  ['Zen', { base: 4, haut: 88, sourire: 45, ouvert: 0, large: 70, regard: 0, vitesse: 3, clin: 0, souffle: 8, souffleV: 15 }],
  ['Affamé', { base: 1, haut: 5, sourire: 60, ouvert: 60, large: 95, pupille: 88, ry: 30, regard: 15, vitesse: 14, clin: 6, etapes: enEtapes({ haut: 5, sourire: 60, large: 95, pupille: 88, ry: 30, passage: 3, tenue: 4 }, { ouvert: 60, tire: 0 }, { ouvert: 45, tire: 60, bx: -25, coin: -20 }, { ouvert: 45, tire: 60, bx: 25, coin: 20, passage: 5 }) }],
  ['Frigorifié', { base: 3, haut: 26, bas: 20, incl: -45, sourire: -35, ouvert: 35, large: 75, pupille: 35, regard: 5, vitesse: 24, clin: 15, etapes: enEtapes({ haut: 26, bas: 20, incl: -45, sourire: -35, large: 75, pupille: 35, passage: 4, tenue: 0, effet: 3 }, { ouvert: 35, bx: -8 }, { ouvert: 15, bx: 8 }) }],
  ['Bisou', { base: 1, haut: 20, bas: 14, sourire: 40, ouvert: 0, large: 35, pupille: 75, forme: 1, regard: 10, clin: 4, etapes: enEtapes({ haut: 20, bas: 14, sourire: 40, large: 35, pupille: 75, passage: 3, tenue: 10 }, { ouvert: 0 }, { haut: 92, large: 22, ouvert: 25, tenue: 4 }, { oeil: 100, large: 60, sourire: 80, effet: 2 }) }],
  ['Bavard', { base: 1, haut: 8, sourire: 40, ouvert: 40, large: 80, regard: 50, vitesse: 20, etapes: enEtapes({ haut: 8, sourire: 40, passage: 1, tenue: 0 }, { ouvert: 20, large: 85 }, { ouvert: 95, large: 70 }, { ouvert: 35, large: 100, bx: 5 }, { ouvert: 110, large: 60, bx: -5 }, { ouvert: 10, large: 80, tenue: 3 }) }],
  ['Chanteur', { base: 1, haut: 45, sourire: 50, ouvert: 120, large: 70, regard: 5, vitesse: 10, clin: 3, etapes: enEtapes({ haut: 45, sourire: 50, passage: 4, tenue: 3 }, { ouvert: 120, large: 65, rx: -30, ry: -30, coin: -15 }, { ouvert: 50, large: 95, rx: 0 }, { ouvert: 160, large: 60, rx: 30, ry: -40, coin: 15, haut: 85, tenue: 9 }, { ouvert: 30, large: 90, haut: 20 }) }],
  ['Bâillement', { base: 4, haut: 40, sourire: 0, ouvert: 5, large: 65, regard: 10, vitesse: 5, clin: 6, etapes: enEtapes({ haut: 40, large: 65, tenue: 8, passage: 6 }, { ouvert: 5 }, { ouvert: 190, large: 60, haut: 95, ry: -40, passage: 10, tenue: 10 }, { ouvert: 20, haut: 70, passage: 6 }) }],
  ['Atchoum', { base: 3, haut: 30, sourire: -10, ouvert: 20, large: 55, regard: 0, vitesse: 18, clin: 4, etapes: enEtapes({ sourire: -10, large: 55 }, { haut: 20, ouvert: 5, tenue: 14 }, { haut: 60, ouvert: 70, ry: -60, passage: 8, tenue: 3 }, { haut: 75, ouvert: 110, ry: -80, passage: 4, tenue: 4 }, { haut: 100, ouvert: 170, large: 110, ry: 70, passage: 1, effet: 3, tenue: 4 }, { haut: 45, ouvert: 10, ry: 20, tenue: 8, passage: 5 }) }],
  ['Hoquet', { base: 3, haut: 8, sourire: 5, ouvert: 0, large: 55, regard: 10, vitesse: 22, etapes: enEtapes({ haut: 8, sourire: 5, large: 55 }, { tenue: 16 }, { ouvert: 80, haut: 0, ry: -70, pupille: 35, passage: 1, tenue: 1 }, { ouvert: 5, ry: 10, haut: 20, effet: 2, passage: 3, tenue: 6 }) }],
  ['Inquiet', { base: 0, haut: 10, incl: -55, sourire: -45, ouvert: 5, large: 60, pupille: 40, regard: 20, clin: 18, etapes: enEtapes({ haut: 10, incl: -55, sourire: -45, ouvert: 5, large: 60, pupille: 40, passage: 3, tenue: 9 }, { rx: -45, ry: 15 }, { rx: 45, ry: 15 }, { rx: 0, ry: -20, ouvert: 15, coin: 20 }) }],
  ['Jaloux', { base: 2, haut: 42, bas: 18, incl: 45, sourire: -45, ouvert: 0, large: 70, pupille: 40, rx: 70, regard: 5, clin: 4, etapes: enEtapes({ haut: 42, bas: 18, incl: 45, sourire: -45, large: 70, pupille: 40, passage: 5, tenue: 12 }, { rx: 70, coin: 30 }, { rx: 85, ry: 15, coin: -30, haut: 52 }) }],
  ['Déçu', { base: 0, haut: 45, incl: -35, sourire: -50, ouvert: 0, large: 65, pupille: 55, ry: 50, regard: 8, vitesse: 4, clin: 7, etapes: enEtapes({ haut: 45, incl: -35, sourire: -50, large: 65, ry: 50, passage: 9, tenue: 14 }, { rx: 0 }, { rx: -30, haut: 60, ouvert: 25, tenue: 4 }) }],
  ['Soulagé', { base: 1, haut: 90, sourire: 50, ouvert: 0, large: 75, regard: 0, vitesse: 4, clin: 0, etapes: enEtapes({ haut: 90, sourire: 50, large: 75, passage: 10, tenue: 8 }, { ry: 0 }, { ouvert: 70, large: 45, ry: 30, sourire: 20, tenue: 6 }) }],
  ['Perplexe', { base: 0, haut: 14, incl: -10, sourire: -15, ouvert: 0, large: 55, pupille: 45, oeil: 35, regard: 10, clin: 9, etapes: enEtapes({ haut: 14, incl: -10, sourire: -15, large: 55, pupille: 45, passage: 4, tenue: 14 }, { oeil: 40, rx: 35, ry: -40, coin: 35 }, { oeil: -40, rx: -35, ry: -40, coin: -35 }) }],
  ['Machiavélique', { base: 2, haut: 30, bas: 16, incl: 65, sourire: 90, ouvert: 15, large: 110, pupille: 35, regard: 10, vitesse: 8, clin: 2, etapes: enEtapes({ haut: 30, bas: 16, incl: 65, sourire: 90, large: 110, pupille: 35, passage: 5, tenue: 12 }, { ouvert: 10 }, { ouvert: 70, ry: -25, effet: 3, tenue: 10 }) }],
  ['Timide', { base: 0, haut: 24, bas: 14, incl: -25, sourire: 35, ouvert: 0, large: 40, pupille: 65, rx: -50, ry: 50, regard: 5, clin: 16, etapes: enEtapes({ haut: 24, bas: 14, incl: -25, sourire: 35, large: 40, pupille: 65, passage: 4, tenue: 14 }, { rx: -50, ry: 50 }, { rx: 0, ry: 0, tenue: 5 }, { rx: 50, ry: 50 }) }],
  ['Attendri', { base: 1, haut: 8, bas: 14, incl: -40, sourire: 70, ouvert: 10, large: 70, pupille: 88, regard: 15, vitesse: 5, clin: 7 }],
  ['Hautain', { base: 0, haut: 58, bas: 4, incl: 10, sourire: -25, ouvert: 0, large: 55, pupille: 45, ry: 40, rx: 20, regard: 5, vitesse: 4, clin: 3 }],
  ['Hypnotisé', { base: 3, haut: 6, sourire: 5, ouvert: 30, large: 60, regard: 0, vitesse: 8, clin: 0, etapes: enEtapes({ haut: 6, sourire: 5, ouvert: 30, large: 60, passage: 8, tenue: 0 }, { pupille: 20 }, { pupille: 90 }) }],
  ['Grognon', { base: 2, haut: 36, bas: 10, incl: 50, sourire: -65, ouvert: 5, large: 80, pupille: 45, regard: 10, vitesse: 10, etapes: enEtapes({ haut: 36, bas: 10, incl: 50, sourire: -65, large: 80, pupille: 45, passage: 2, tenue: 2 }, { ouvert: 5, tenue: 12 }, { ouvert: 35, bx: -8 }, { ouvert: 10, bx: 8 }, { ouvert: 40, bx: -4 }) }],
  ['Espion', { base: 0, haut: 55, bas: 32, incl: 10, sourire: 0, ouvert: 0, large: 45, pupille: 40, regard: 0, clin: 2, vitesse: 20, etapes: enEtapes({ haut: 55, bas: 32, incl: 10, sourire: 0, large: 45, pupille: 40, passage: 2, tenue: 9 }, { rx: -90 }, { rx: 90 }, { rx: 0, haut: 25, bas: 10, tenue: 5 }, { rx: 90, ry: -30 }) }],
  ['Ébloui', { base: 3, haut: 72, bas: 40, incl: -10, sourire: -30, ouvert: 25, large: 95, pupille: 15, ry: 25, regard: 0, vitesse: 20, clin: 0, etapes: enEtapes({ haut: 72, bas: 40, incl: -10, sourire: -30, ouvert: 25, large: 95, pupille: 15, ry: 25, passage: 2, tenue: 6 }, { rx: 20 }, { haut: 95, rx: 30, effet: 3 }) }],
  ['Ronfleur', { base: 4, haut: 100, sourire: 10, ouvert: 10, large: 60, regard: 0, vitesse: 3, clin: 0, etapes: enEtapes({ haut: 100, large: 60, passage: 12, tenue: 2 }, { ouvert: 5, sourire: 15 }, { ouvert: 95, large: 48, sourire: 0, ry: -20, tenue: 5 }, { ouvert: 30, large: 40, effet: 1, passage: 4, tenue: 4 }) }],
  ['Fou de joie', { base: 1, haut: 4, sourire: 100, ouvert: 110, large: 120, pupille: 85, regard: 10, vitesse: 24, clin: 2, etapes: enEtapes({ haut: 4, sourire: 100, large: 120, pupille: 85, passage: 2, tenue: 1 }, { ouvert: 110, ry: -50 }, { ouvert: 150, ry: 30, coin: 20 }, { ouvert: 120, ry: -50 }, { haut: 60, bas: 50, ouvert: 160, ry: 30, coin: -20, effet: 2, tenue: 4 }) }],
  ['Victorieux', { base: 1, haut: 20, bas: 20, incl: 25, sourire: 100, ouvert: 60, large: 115, regard: 10, vitesse: 12, etapes: enEtapes({ haut: 20, bas: 20, incl: 25, sourire: 100, large: 115, passage: 3, tenue: 8 }, { ouvert: 40, ry: -20 }, { ouvert: 130, ry: -60, haut: 5, effet: 2, tenue: 10 }) }],
  ['Siffloteur', { base: 1, haut: 30, sourire: 0, ouvert: 25, large: 25, ry: -30, regard: 5, vitesse: 8, clin: 5, etapes: enEtapes({ haut: 30, large: 25, ouvert: 25, passage: 3, tenue: 3 }, { rx: -40, ry: -40, coin: -20 }, { rx: 0, ry: -55, ouvert: 40 }, { rx: 40, ry: -40, coin: 20 }, { rx: 0, ry: -55, ouvert: 15, large: 20 }) }],
  ['Gourmand', { base: 1, haut: 12, bas: 14, sourire: 80, ouvert: 20, large: 90, pupille: 85, ry: 35, regard: 10, clin: 6, etapes: enEtapes({ haut: 12, bas: 14, sourire: 80, large: 90, pupille: 85, ry: 35, passage: 3, tenue: 6 }, { ouvert: 10 }, { ouvert: 35, tire: 80, bx: -20 }, { ouvert: 35, tire: 80, bx: 20 }, { haut: 85, ouvert: 0, sourire: 100, tenue: 8 }) }],
  ['Suppliant', { base: 0, haut: 0, bas: 10, incl: -80, sourire: -30, ouvert: 5, large: 45, pupille: 90, ry: -30, regard: 10, vitesse: 5, clin: 12 }],
  ['Têtu', { base: 2, haut: 34, bas: 12, incl: 40, sourire: -35, ouvert: 0, large: 55, pupille: 45, regard: 0, clin: 3, etapes: enEtapes({ haut: 34, bas: 12, incl: 40, sourire: -35, large: 55, pupille: 45, passage: 3, tenue: 14 }, { rx: 0 }, { rx: -70, tenue: 1 }, { rx: 70, tenue: 1 }, { rx: -70, tenue: 1 }, { rx: 0, haut: 60, tenue: 8 }) }],
  ['Nostalgique', { base: 0, haut: 36, incl: -45, sourire: 20, ouvert: 0, large: 60, pupille: 75, ry: -25, regard: 10, vitesse: 3, clin: 8, etapes: enEtapes({ haut: 36, incl: -45, sourire: 20, large: 60, pupille: 75, passage: 14, tenue: 12 }, { rx: 45, ry: -30 }, { rx: 25, ry: 30, haut: 55, sourire: -15 }) }],
  ['Terrifié', { base: 3, haut: 0, incl: -60, sourire: -80, ouvert: 120, large: 105, pupille: 15, regard: 0, vitesse: 28, clin: 0, etapes: enEtapes({ haut: 0, incl: -60, sourire: -80, large: 105, pupille: 15, effet: 3, passage: 1, tenue: 3 }, { ouvert: 120 }, { ouvert: 170, bx: 6 }, { ouvert: 140, bx: -6, haut: 12 }) }],
  ['Stressé', { base: 3, haut: 12, bas: 14, incl: -30, sourire: -25, ouvert: 20, large: 80, pupille: 28, regard: 30, vitesse: 26, clin: 30, etapes: enEtapes({ haut: 12, bas: 14, incl: -30, sourire: -25, large: 80, pupille: 28, passage: 1, tenue: 4 }, { rx: -55, ouvert: 10 }, { rx: 50, ry: 20, ouvert: 30 }, { rx: -10, ry: -45, ouvert: 5 }, { oeil: 40, ouvert: 25, effet: 3 }) }],
  ['Dubitatif', { base: 0, haut: 40, bas: 10, incl: 5, sourire: -30, ouvert: 0, large: 65, pupille: 50, rx: 25, oeil: 45, regard: 5, clin: 4, etapes: enEtapes({ haut: 40, bas: 10, sourire: -30, large: 65, pupille: 50, passage: 5, tenue: 14 }, { rx: 25, oeil: 45, coin: 40 }, { rx: 45, oeil: 60, coin: 55, bx: 15 }) }],
  ['Diva', { base: 1, haut: 55, bas: 0, incl: 15, sourire: 35, ouvert: 0, large: 60, pupille: 60, ry: 15, regard: 10, vitesse: 5, clin: 10, etapes: enEtapes({ haut: 55, incl: 15, sourire: 35, large: 60, pupille: 60, passage: 7, tenue: 9 }, { rx: -45, coin: -30 }, { rx: 45, coin: 30, haut: 65 }, { haut: 95, large: 28, ouvert: 20, tenue: 4 }) }],
  ['Zombie', { base: 4, haut: 48, bas: 8, incl: -10, sourire: -20, ouvert: 60, large: 80, pupille: 22, regard: 0, vitesse: 3, clin: 0, etapes: enEtapes({ haut: 48, bas: 8, incl: -10, sourire: -20, large: 80, pupille: 22, passage: 12, tenue: 6 }, { ouvert: 60, rx: -30, coin: -35, oeil: 30 }, { ouvert: 100, rx: 30, coin: -10, oeil: -30 }) }],
  ['Robotique', { base: 0, haut: 0, sourire: 0, ouvert: 0, large: 85, pupille: 40, regard: 0, vitesse: 30, clin: 0, etapes: enEtapes({ haut: 0, sourire: 0, large: 85, pupille: 40, passage: 0, tenue: 5 }, { rx: -80 }, { rx: 0, ouvert: 60 }, { rx: 80 }, { rx: 0, ouvert: 60 }, { haut: 50, bas: 50, tenue: 2 }) }]
].map(([nom, r]) => F.verifierHumeur({ code: 'depart', nom, ...r })).filter(Boolean);
let departH = null;                                   // le nom du modele dont part la fiche en cours
const departs = () => DEPARTS.filter(f => !F.HUMEURS.some(h => sansAccent(h.nom) === sansAccent(f.nom)));      // une officielle du meme nom le remplace
const sansAccent = plat;
// les familles du menu, avec d'autres mots pour les retrouver
const FAMILLES_H = { Joie: { Content: 'heureux sourire', 'Émerveillé': 'waouh etoiles', 'Mort de rire': 'mdr lol hilare', Fier: '', 'Excité': 'content', Bavard: 'parler', Chanteur: 'chanson musique', 'Soulagé': 'ouf', 'Fou de joie': 'heureux', Victorieux: 'gagner bravo', Siffloteur: 'musique siffler', Gourmand: 'manger faim miam' }, Tendresse: { Amoureux: 'coeur amour', Bisou: 'coeur amour', Attendri: 'mignon', Timide: 'gene', 'Gêné': 'honte rougir', Suppliant: 'pitie s il te plait' }, 'Colère': { 'Fâché': 'enerve', Furieux: 'enerve rage', Boudeur: 'bouder', Grognon: 'ronchon', Jaloux: 'envie', 'Dégoûté': 'beurk', 'Têtu': 'non' }, Tristesse: { Triste: '', 'En pleurs': 'larmes pleurer', 'Déçu': '', Malade: 'fievre', Nostalgique: 'souvenir' }, 'Peur et surprise': { Surpris: 'oh', 'Paniqué': 'peur', 'Choqué': 'peur', Inquiet: 'peur souci', 'Ébloui': 'lumiere soleil', 'Terrifié': 'peur horreur', 'Stressé': 'nerveux travail', 'Frigorifié': 'froid hiver' }, Calme: { Neutre: 'normal', Dodo: 'dormir sommeil nuit', 'Fatigué': 'dormir sommeil', Zen: 'meditation yoga', 'Rêveur': 'nuage', 'Blasé': 'ennui', 'Concentré': 'travail', Ronfleur: 'dormir sommeil', 'Bâillement': 'dormir fatigue' }, Malice: { Coquin: 'clin d oeil', Taquin: 'langue', 'Méfiant': 'doute', Espion: 'agent secret', 'Machiavélique': 'mechant', Hautain: 'snob', Curieux: '', Perplexe: 'doute question', Dubitatif: 'doute bof', Diva: 'star snob' }, 'Drôles': { 'Étourdi': 'vertige', 'Affamé': 'manger faim', Atchoum: 'eternuer rhume', Hoquet: '', 'Hypnotisé': '', Zombie: 'halloween mort', Robotique: 'robot machine' } };
const familleH = n => Object.keys(FAMILLES_H).find(k => n in FAMILLES_H[k]);
function vigHumeur(f) {                                 // le visage choisi pour l'essai, avec cette humeur
  const d = persos()[hperso] ?? base[0], c = el('canvas', { width: 120, height: 120, className: 'rond', ariaHidden: 'true' }); if (!d) return c;
  try { if (vhDe !== d) { vhAct ??= new F.Acteur(vhCv); vhAct.charger(F.ouvrir(d)); vhDe = d; } vhAct.figer(f.etapes?.length ? { ...f, ...f.etapes[Math.min(1, f.etapes.length - 1)], etapes: [] } : f); c.getContext('2d').drawImage(vhCv, 0, 0, 120, 120); } catch (e) { console.warn(e); } return c;
}
const vhCv = el('canvas'); let vhAct = null, vhDe = null;
function majDepart() {
  const l = [...F.HUMEURS.map(h => ({ nom: h.nom, h, ici: hed?.base === h.num && !hcode && !departH, f: () => editerH({ ...h, base: h.num }) })), ...departs().map(h => ({ nom: h.nom, h, ici: departH === h.nom && !hcode, f: () => editerH(h, null, null, h.nom) }))].map(x => ({ ...x, cat: familleH(x.nom) ?? 'Drôles', mots: FAMILLES_H[familleH(x.nom)]?.[x.nom], vig: () => vigHumeur(x.h) }));
  const courts = l.filter((x, i) => i < 5 || x.ici);
  $('h-depart').replaceChildren(...courts.map(x => { const b = el('button', { textContent: mine(x.h), onclick: x.f }); b.setAttribute('aria-pressed', x.ici); return b; }), el('span', { className: 'saut' }),
    boutonMenu('Toutes les expressions (' + l.length + ')', () => menuRecherche({ titre: 'Partir d\'une expression', quoi: 'une expression', l: l.sort((a, b) => Object.keys(FAMILLES_H).indexOf(a.cat) - Object.keys(FAMILLES_H).indexOf(b.cat)) })), picto('hasard', 'Au hasard', { onclick: hasardH }, 'Au hasard'));
}
function majPersosH() {
  const l = persos(); hperso = Math.min(hperso, Math.max(0, l.length - 1)); $('h-perso').textContent = l[hperso]?.nom ?? 'Choisir';
  $('h-perso').onclick = () => menuRecherche({ titre: 'Essayer sur', quoi: 'un personnage', l: persos().map((d, i) => ({ nom: d.nom, cat: i >= base.length ? 'Les miens' : [...tagsDe(d)][0] ?? 'Autres', mots: [...tagsDe(d), F.COQUES[d.coque.type]].join(' '), ici: i === hperso, vig: () => tetePerso(d), f: () => { hperso = i; majPersosH(); voirH(); majChampsH(); } })) });
}
function tetePerso(d) { const c = el('canvas'), z = el('div', { className: 'mp' }, el('i', { innerHTML: '<svg viewBox="0 0 200 210" aria-hidden="true">' + F.coque(d.coque) + '</svg>' }), c), a = new F.Acteur(c); try { a.charger(F.ouvrir(d)); a.figer(1); } catch { /* visage illisible : la coque seule */ } return z; }
function majChampsH() {
  const vue = k => F.POSE.includes(k) || k in ARRET, n = hed.etapes.length;
  const change = (k, v) => { const pose = F.POSE.includes(k); if (pose || k in F.TEMPS) etapeH()[k] = v; if (!(k in F.TEMPS) && (!pose || !he)) hed[k] = v; poserVig(); if (vue(k)) arreterH(); };
  const glis = ([n, k, g, d]) => { const [a, b] = F.REGLAGES[k] ?? F.TEMPS[k]; return el('div', { className: 'gl' }, el('label', { htmlFor: 'h-' + k, textContent: n }), el('input', { type: 'range', id: 'h-' + k, min: a, max: b, value: (F.POSE.includes(k) || k in F.TEMPS ? etapeH() : hed)[k] ?? 0, oninput: e => change(k, +e.target.value), onchange: () => { garderH(); rejouerH(vue(k) ? 1500 : 0); } }), el('span', { ariaHidden: 'true' }, el('i', { textContent: g }), el('i', { textContent: d }))); };
  const coche = (n, oui, f) => el('label', { className: 'l' }, el('input', { type: 'checkbox', checked: oui, onchange: e => { f(e.target.checked); garderH(); } }), n), bit = (n, b) => coche(n, !!(hed.drapeaux & b), v => change('drapeaux', v ? hed.drapeaux | b : hed.drapeaux & ~b));
  const coeurs = coche('Des cœurs dans les yeux', hed.forme === 1, v => change('forme', +v)); coeurs.querySelector('input').id = 'h-forme';
  const plis = PLUS.map(([t, l], i) => el('details', { id: 'h-d' + i, open: $('h-d' + i)?.open ?? false }, el('summary', { textContent: t }), el('div', { className: 'plie' }, ...l.filter(x => !n || x[1] !== 'large').map(glis), ...(i === 0 ? [bit('Pupilles rondes, même pour un chat', 1)] : i === 1 ? [bit('Une bouche lumineuse peut se fermer', 2)] : []))));
  const tout = el('details', { id: 'h-plus', open: $('h-plus')?.open ?? false }, el('summary', { textContent: 'Plus de réglages' }), el('div', { className: 'plie' }, el('div', { className: 'glis2 plie' }, ...AUTRES.filter(x => !n || x[1] !== 'ouvert').map(glis)), coeurs, ...plis));
  const temps = n ? [el('h3', { textContent: 'Pour arriver à l\'étape ' + (he + 1) }), el('div', { className: 'l', role: 'group', ariaLabel: 'Façon d\'arriver' }, ...EFFETS.map(([p, t], i) => { const b = picto(p, t, { onclick: () => { change('effet', i); garderH(); majChampsH(); rejouerH(0); } }); b.setAttribute('aria-pressed', etapeH().effet === i); return b; })), glis(['Passage', 'passage', 'immédiat', 'lent']), glis(['Puis il reste comme ça', 'tenue', 'un instant', 'longtemps'])] : [];
  $('h-anim').replaceChildren(friseH(), ...temps);
  $('h-champs').replaceChildren(...(n ? [el('h3', { textContent: 'Étape ' + (he + 1) + ' de l\'animation' })] : []), ...SIMPLES.map(glis), ...(n ? [el('h3', { textContent: 'La bouche à cette étape' }), ...BOUCHE_H.map(glis)] : []), tout);
}
// ---------- animation : une humeur en plusieurs etapes, chacune avec sa pose et sa facon d'arriver ----------
let he = 0, vigs = [], trj; const etapeH = () => hed.etapes[he] ?? hed, EFFETS = [['doux', 'En douceur'], ['sec', 'D\'un coup'], ['rebond', 'En rebondissant'], ['tremble', 'En tremblant']];
let avantM = null;      // essayer un autre modele repart de l'expression d'avant le premier
const ARRET = { bx: 0, coin: 0, tire: 0 }, BOUCHE_H = [['Ouverture', 'ouvert', 'fermée', 'grande ouverte'], ['Largeur', 'large', 'étroite', 'large'], ['De côté', 'bx', 'la gauche', 'la droite'], ['En coin', 'coin', 'à gauche', 'à droite'], ['Langue tirée', 'tire', 'rentrée', 'toute sortie']];      // propres aux etapes : la bouche se deplace, se tord, tire la langue
const poseH = e => ({ ...hed, ...Object.fromEntries(F.POSE.map(k => [k, e[k]])), bx: e.bx, coin: e.coin, tire: e.tire, etapes: [] }), poserVig = () => vigs[he]?.figer(poseH(etapeH()));
const arreterH = () => { clearTimeout(trj); const g = acteurs.get($('h-grand')); if (g) { g.humeur = poseH(etapeH()); if (calme) g.figer(g.humeur); } };      // pendant un reglage, l'apercu montre l'etape
function rejouerH(ms) { clearTimeout(trj); trj = setTimeout(() => { const g = acteurs.get($('h-grand')); if (g) { g.humeur = hed; g.jouee = null; if (calme) g.figer(hed); } }, ms); }
const GESTES = [['Oui', [{ ry: -70 }, { ry: 70 }], { tenue: 1, passage: 3 }], ['Non', [{ rx: -80 }, { rx: 80 }], { tenue: 1, passage: 3 }], ['Rire', [{ sourire: 100, ouvert: 50, bas: 20, haut: 10 }, { sourire: 100, ouvert: 150, bas: 45, haut: 25 }], { tenue: 0, passage: 2 }], ['Sursaut', [{}, { haut: 0, bas: 0, ouvert: 150, large: 50, sourire: 0, pupille: 30, effet: 2, tenue: 10, passage: 3 }], { tenue: 12, passage: 5 }],
  ['Frisson', [{ effet: 3 }, { effet: 3, haut: 30 }], { tenue: 6, passage: 4 }], ['Bâiller', [{}, { haut: 85, ouvert: 170, large: 70, sourire: 0, tenue: 10, passage: 10 }, { haut: 55, ouvert: 0, tenue: 12, passage: 6 }], { tenue: 15, passage: 8 }], ['Clin d\'œil', [{}, { oeil: 100, sourire: 100, effet: 2, tenue: 5, passage: 2 }], { tenue: 12, passage: 3 }]];
// ceux-la ne touchent qu'a la bouche : les yeux gardent l'expression choisie
const GESTES_B = [['Parler', [{ ouvert: 10, large: 90 }, { ouvert: 90, large: 100 }, { ouvert: 30, large: 75 }, { ouvert: 110, large: 85 }, { ouvert: 50, large: 110 }, { ouvert: 0, large: 95, tenue: 5 }], { tenue: 0, passage: 1 }], ['Mâcher', [{ ouvert: 0, bx: -30, coin: -25 }, { ouvert: 45, bx: 0, coin: 0 }, { ouvert: 0, bx: 30, coin: 25 }, { ouvert: 45, bx: 0, coin: 0 }], { large: 70, tenue: 0, passage: 2 }],
  ['Tirer la langue', [{ tire: 0 }, { tire: 100, ouvert: 30, effet: 2, tenue: 9, passage: 3 }, { tire: 70, ouvert: 30, tenue: 1, passage: 1 }, { tire: 100, ouvert: 30, tenue: 6, passage: 1 }], { tenue: 12, passage: 3 }], ['Sourire en coin', [{}, { coin: 70, bx: 35, sourire: 60, ouvert: 0, tenue: 14, passage: 3 }], { tenue: 12, passage: 4 }],
  ['Bisou', [{}, { large: 25, sourire: 0, ouvert: 40, tenue: 4, passage: 3 }, { large: 40, sourire: 0, ouvert: 90, effet: 2, tenue: 2, passage: 2 }], { tenue: 10, passage: 3 }], ['Grelotter', [{ bx: -14, ouvert: 40, sourire: -20 }, { bx: 14, ouvert: 25, sourire: -20 }], { effet: 1, tenue: 1, passage: 0 }]];
function friseH() {
  const n = hed.etapes.length, l = n ? hed.etapes : [hed], d = persos()[hperso] ?? base[0], f = el('div', { className: 'frise' }), maj = i => { if (i !== undefined) he = Math.max(0, Math.min(i, hed.etapes.length - 1)); if (hed.etapes.length) Object.assign(hed, Object.fromEntries(F.POSE.map(k => [k, hed.etapes[0][k]]))); garderH(); majChampsH(); rejouerH(0); };
  const vu = d && F.ouvrir(d); vigs = []; l.forEach((e, i) => {
    if (i) { const x = EFFETS[e.effet]; f.append(Object.assign(dessin(x[0]), { title: x[1] })); }
    const cv = el('canvas', { className: 'rond' }), b = el('button', { className: 'vig', ariaLabel: n ? 'Étape ' + (i + 1) : 'La pose', onclick: () => { he = i; majChampsH(); arreterH(); rejouerH(2000); } }, cv); b.setAttribute('aria-pressed', i === he && n > 0); if (vu) { const a = new F.Acteur(cv); a.charger(vu); a.figer(poseH(e)); vigs.push(a); } f.append(b);
  });
  if (n < F.MAXE) f.append(picto('plus', n ? 'Ajouter une étape' : 'Ajouter une étape : le visage s\'anime', { className: 'go', onclick: () => { if (!n) hed.etapes = [{ ...Object.fromEntries(F.POSE.map(k => [k, hed[k]])), ...ARRET, tenue: 6, passage: 4, effet: 0 }]; hed.etapes.splice(he + 1, 0, { ...hed.etapes[he] }); maj(he + 1); arreterH(); } }));
  const une = !!(hed.drapeaux & 4), boucle = u => { hed.drapeaux = u ? hed.drapeaux | 4 : hed.drapeaux & ~4; maj(); }, deplace = p => { const e = hed.etapes; [e[he], e[he + p]] = [e[he + p], e[he]]; maj(he + p); };
  const bo = (p, t, oui, g) => { const b = picto(p, t, { onclick: g }); b.setAttribute('aria-pressed', oui); return b; };
  const outils = n ? el('div', { className: 'l' }, picto('lire', 'Rejouer depuis le début', { className: 'go', onclick: () => rejouerH(0) }), bo('boucle', 'En boucle', !une, () => boucle(false)), bo('fois1', 'Une seule fois, puis il garde la dernière étape', une, () => boucle(true)), picto('gauche', 'Avancer cette étape', { disabled: !he, onclick: () => deplace(-1) }), picto('droite', 'Reculer cette étape', { disabled: he >= n - 1, onclick: () => deplace(1) }), picto('poubelle', 'Supprimer cette étape', { onclick: () => { hed.etapes.splice(he, 1); if (hed.etapes.length < 2) { const e = hed.etapes[0]; hed.etapes = []; for (const k of F.POSE) hed[k] = e[k]; } maj(he); } })) : el('p', { className: 'note', textContent: 'Ajoute une étape pour faire bouger le visage, ou pars d\'un modèle :' });
  const liste = (t, g) => [el('b', { textContent: t }), el('div', { className: 'l' }, ...g.map(([t, es, o]) => el('button', { textContent: t, onclick: () => { const p = avantM?.fait === JSON.stringify(hed.etapes) ? avantM.p : Object.fromEntries(F.POSE.map(k => [k, hed[k]])); hed.etapes = es.map(e => ({ ...p, ...ARRET, effet: 0, ...o, ...e })); avantM = { p, fait: JSON.stringify(hed.etapes) }; maj(0); } })))], modeles = el('div', { className: 'plie' }, ...liste('Tout le visage', GESTES), ...liste('Seulement la bouche', GESTES_B));
  return el('div', { className: 'plie' }, f, outils, n ? el('details', {}, el('summary', { textContent: 'Remplacer par un modèle' }), modeles) : modeles);
}
// au hasard, mais toujours lisible : on ne touche qu'aux essentiels
function hasardH() { const r = (a, b) => Math.round(a + Math.random() * (b - a)); const v = ({ sourire: r(-90, 100), ouvert: Math.random() < .4 ? 0 : r(20, 150), haut: r(0, 45), incl: r(-70, 70), pupille: r(30, 85), bas: r(0, 25), large: r(50, 120), forme: +(Math.random() < .15), oeil: Math.random() < .2 ? 100 : 0 }); for (const k in v) { if (F.POSE.includes(k)) etapeH()[k] = v[k]; if (!he || k === 'forme') hed[k] = v[k]; } majChampsH(); voirH(); garderH(); }
function poserH(f) {                                 // ajoute a la carte, ou remplace la version deja choisie
  const i = enCarte(f), n = F.verifierHumeur({ ...f, num: null }); if (i >= 0) hcarte[i] = n; else if (F.HUMEURS.length + hcarte.length >= 60) { dire('Ta sélection est pleine : 60 humeurs maximum.'); return false; } else hcarte.push(n);
  ecrire('hcarte', hcarte); majCarteH(); return true;
}
const retirerH = f => { hcarte = hcarte.filter(h => h.code !== f.code); ecrire('hcarte', hcarte); majCarteH(); };
function majCarteH() { majAjout(); if (asF && !F.HUMEURS.includes(asF) && !hcarte.includes(asF)) asF = null; $('hsel').replaceChildren(...hcarte.map(f => el('button', { textContent: f.nom + ' ×', title: 'Retirer', ariaLabel: 'Retirer ' + f.nom, onclick: () => retirerH(f) }))); majBoutonsH(); majListesH(); }
async function enregistrerH() {
  const f = ficheH(); if (!f) throw new Error('un réglage est hors limites');
  if (moi) {
    const deja = hmiennes.find(x => x.id === hid)?.statut, copie = ['public', 'officielle', 'retire'].includes(deja);      // une humeur publiee ne change plus : on enregistre une copie
    const r = await api('h-garder', { id: copie ? null : hid, humeur: f }); const i = copie || !hcode ? -1 : enCarte({ code: hcode }); if (i >= 0) hcarte[i].code = r.code;      // creee sans compte : elle y entre, avec le code du serveur
    if (!copie) { hlocal = hlocal.filter(h => h.code !== hcode); ecrire('hmes', hlocal); } hid = r.id; hcode = r.code; f.code = r.code; await chargerMesH();
  } else { hcode ??= codeLocal(); f.code = hcode; hlocal = [f, ...hlocal.filter(h => h.code !== f.code)].slice(0, 60); if (!ecrire('hmes', hlocal)) throw new Error('la mémoire de ce navigateur est pleine'); }
  $('h-nom').value = f.nom; if (enCarte(f) >= 0) poserH(f); garderH(); majBoutonsH(); majListesH(); return f;
}
$('h-nom').oninput = garderH;
$('h-sauver').onclick = () => tenter(async () => { const f = await enregistrerH(); dire('« ' + f.nom + ' » est enregistrée ' + (moi ? 'dans ton compte.' : 'sur cet appareil. Connecte-toi pour la proposer à la communauté.')); });
$('h-carte').onclick = () => tenter(async () => { const f = await enregistrerH(); if (poserH(f)) dire('« ' + f.nom + ' » est dans ta sélection, prête à partir sur ta carte.'); });
async function chargerMesH() {
  if (!moi) hmiennes = []; else await tenter(async () => { const [m, v] = await Promise.all([api('h-mes'), api('h-attente')]); hmiennes = recuesH(m); hvote = recuesH(v); });
  majListesH(); majBoutonsH();
}
let hvote = [];
function listeH(id, l, boutons, texte) {
  oublier($(id)); const d = base[0];
  $(id).replaceChildren(...l.map(x => { const c = el('canvas', { className: 'rond' }), b = el('div', { className: 'carte hum' }, c, el('span', {}, x.f.nom, el('small', {}, ...[texte(x)].flat())), actions(boutons(x))); if (d) { perso(c, d); jouerH(c, x.f, d); } return b; }));
}
// Avant de proposer une creation : les regles a accepter, la meme fenetre pour un visage et une humeur. Rend null si on annule.
const REGLES = 3;      // la version du texte (section « regles » d'index.html), la meme que dans serveur/index.js
$('p-texte').append(...[...$('regles').children].map(x => x.cloneNode(true)));
// prov (visage) : ce que l'auteur peut choisir, selon d'ou vient son visage (api « provenance »). ouvrir : il est deja en ligne, on n'ajoute que le droit de remixer.
const accepter = (nom, genre, connu, prov, ouvrir) => new Promise(ok => {
  const f = $('publication'), v = genre === 'visage', c = [...f.querySelectorAll('[name=remix]')]; f.returnValue = ''; f.querySelector('form').reset(); f.querySelector('details').open = false; $('p-nom').textContent = (ouvrir ? 'Autoriser les remix de «\u00a0' : 'Proposer «\u00a0') + nom + '\u00a0»'; $('p-hum').hidden = genre !== 'humeur'; if (!v) $('p-source').hidden = true;
  const df = v && !ouvrir ? prov?.defi : null; $('z-defi').hidden = !df; if (df) { $('e-defi').checked = df.inscrit; $('e-defi-t').textContent = 'Participer au défi « ' + df.titre + ' »'; }
  $('z-remix').hidden = !v; for (const x of c) { x.required = v; x.disabled = !v || (x.value === 'non' ? !!ouvrir || prov?.mini === 'oui' : !!connu) || (x.value === 'vente' && !prov?.vente); x.closest('label').hidden = x.disabled; }
  const l = c.filter(x => !x.disabled); if (l.length === 1) l[0].checked = true;      // un seul choix possible : il est dit, pas cache
  const maj = () => { $('z-parle').hidden = !v || !!connu || f.querySelector('[name=remix]:checked')?.value !== 'non'; }; for (const x of c) x.onchange = maj; maj();
  f.onclose = () => ok(f.returnValue === 'oui' ? { regles: REGLES, ...(v ? { remix: f.querySelector('[name=remix]:checked')?.value, parle: !$('z-parle').hidden && $('e-parle').checked, ...(df && $('e-defi').checked ? { defi: df.id } : {}) } : { accord: true }) } : null); f.showModal();
});
async function accepterVisage(d, id, ouvrir) { const p = await api('provenance', { id, visage: F.verifier(d) }); if (p.refus) throw new Error(p.refus); $('p-source').hidden = !p.remix || !d.source; $('p-source').textContent = d.source ? 'Remix ' + dapres(d) + '. Ce crédit reste affiché.' : ''; return accepter(d.nom, 'visage', connu(d), p, ouvrir); }
const connu = d => (d.tags ?? []).includes('Pop culture');
const confirmer = (t, f) => e => { if (e.currentTarget.dataset.sur) return f(); demander(e.currentTarget, t); };
function majListesH() {
  const agir = (a, c, t) => () => tenter(async () => { const r = await api(a, c); dire(t(r)); await chargerMesH(); await majHumeurs(); });
  const carteB = x => enCarte(x.f) < 0 ? ['+ Sélection', () => poserH(x.f)] : ['✓ Sélection', () => retirerH(x.f), 'fort'], haut = () => scrollTo({ top: 0, behavior: calme ? 'auto' : 'smooth' });
  const l = [...hmiennes, ...hlocal.map(f => ({ f }))]; $('h-vide').hidden = l.length > 0; $('z-hmes').hidden = !l.length && !moi;
  listeH('h-miennes', l, x => x.statut === 'officielle' ? [] : enMenu(x.f.nom, [carteB(x), ['Modifier', () => { editerH(x.f, x.id, x.f.code); location.hash = 'humeurs'; haut(); }],
    ...(!x.id || ['retire', 'refuse'].includes(x.statut) ? [] : x.statut === 'prive' ? [['Proposer à la communauté', async () => { const r = await accepter(x.f.nom, 'humeur'); if (r) agir('h-soumettre', { id: x.id, ...r }, () => 'Soumise. La communauté peut voter.')(); }, '', { icone: 'monter' }]] : [['Retirer de la galerie', agir('h-retirer', { id: x.id }, () => 'L\'humeur est de nouveau privée.'), '', { icone: 'descendre' }]]),
    ['Supprimer', confirmer('Confirmer la suppression', () => { const fin = () => { if (hcode === x.f.code) { hid = hcode = null; garderH(); majBoutonsH(); } }; if (x.id) agir('h-supprimer', { id: x.id }, () => { fin(); return 'Humeur supprimée.'; })(); else { hlocal = hlocal.filter(h => h.code !== x.f.code); ecrire('hmes', hlocal); fin(); majListesH(); } })]], choixMod(x)),
    x => etat({ ...x, publie: null }, STATUTSH, 'Modifie-la nettement pour la soumettre à nouveau.'));
  const R = { public: 'Vote compté : l\'humeur est publiée.', refuse: 'Vote compté : l\'humeur est refusée.', attente: 'Vote compté.' };
  $('h-z-vote').hidden = !moi; $('h-v-vide').hidden = hvote.length > 0; aVoir.humeurs = hvote.length; majOnglets();
  listeH('h-vote', moi ? hvote : [], x => [['Pour', agir('h-voter', { id: x.id, pour: 1 }, r => R[r.statut])], ['Contre', agir('h-voter', { id: x.id, pour: 0 }, r => R[r.statut])]], x => 'par ' + x.f.auteur + ', ' + x.pour + ' pour, ' + x.contre + ' contre');
  $('h-c-vide').hidden = hcom.length > 0; listeH('h-com', hcom, x => [carteB(x), ['Partir de celle-ci', () => { editerH(x.f); haut(); }]], x => 'par ' + x.f.auteur);
}
function demarrerH() {                               // une fois les personnages charges
  majPersosH(); majDepart(); const b = lire('hbrouillon', null), f = F.verifierHumeur(b), vraie = f && f.code !== 'brouillon';
  if (f) { editerH(f, vraie ? b.id : null, vraie ? f.code : null); $('h-nom').value = f.nom; garderH(); } else editerH({ ...F.HUMEURS[1], base: 1 }); majCarteH();
}

// ---------- carte et flash ----------
const BR = ['sclk', 'mosi', 'dc', 'cs', 'rst', 'bl'], NOMB = ['SCL', 'SDA', 'DC', 'CS', 'RST', 'BL'], NOMP = { 'ESP32-S3': 'esp32s3', 'ESP32-C3': 'esp32c3', 'ESP32-C6': 'esp32c6', 'ESP32': 'esp32' };
// nom, puce, broches SCL SDA DC CS RST BL (255 = non reliee). Les broches restent modifiables.
const MODELES = {
  c3mini: ['ESP32-C3 SuperMini', 'esp32c3', [4, 6, 3, 7, 10, 255]], s3mini: ['ESP32-S3 SuperMini', 'esp32s3', [12, 11, 9, 10, 8, 255]], c6mini: ['ESP32-C6 SuperMini', 'esp32c6', [6, 7, 2, 3, 1, 255]],
  s3dev: ['ESP32-S3 DevKit', 'esp32s3', [12, 11, 9, 10, 8, 255]], esp32dev: ['ESP32 DevKit classique', 'esp32', [18, 23, 2, 5, 4, 255]],
  ws128: ['Waveshare ESP32-S3-LCD-1.28, écran intégré', 'esp32s3', [10, 11, 8, 9, 12, 40]], ws128t: ['Waveshare ESP32-S3-Touch-LCD-1.28, écran intégré', 'esp32s3', [10, 11, 8, 9, 14, 2]], jc2424: ['ESP32-2424S012, écran intégré', 'esp32c3', [6, 7, 2, 10, 255, 3]]
};
const CS2 = { c3mini: 5, s3mini: 13, c6mini: 0, s3dev: 13, esp32dev: 22 };      // CS du deuxieme ecran ; les cartes a ecran integre n'en ont pas
const cfg = { modele: 'c3mini', broches: {}, inverse: true, rotation: 0, deux: false, cs2: {}, fondYeux: '#000000' };
function regler(c) {                                  // n'accepte que des reglages valides
  if (!c || typeof c !== 'object') return;
  const ancien = { esp32s3: 's3dev', esp32c3: 'c3mini', esp32: 'esp32dev' }, m = Object.hasOwn(MODELES, c.modele) ? c.modele : ancien[c.puce]; if (m) cfg.modele = m; cfg.inverse = c.inverse !== false; cfg.rotation = [0, 1, 2, 3].includes(c.rotation) ? c.rotation : 0; cfg.deux = c.deux === true; if (c.fondYeux === '' || /^#[0-9a-f]{6}$/i.test(c.fondYeux)) cfg.fondYeux = c.fondYeux.toLowerCase();
  for (const k in CS2) { const n = c.cs2?.[k]; if (Number.isInteger(n) && n >= 0 && n <= 48) cfg.cs2[k] = n; }
  for (const k in MODELES) { const p = c.broches?.[k]; if (Array.isArray(p) && p.length === 6 && p.every(n => Number.isInteger(n) && (n >= 0 && n <= 48 || n === 255))) cfg.broches[k] = [...p]; }
}
regler(lire('cfg', {}));
$('f-puce').replaceChildren(...Object.entries(MODELES).map(([k, m]) => el('option', { value: k, textContent: m[0] })));
$('f-defaut').onclick = () => { delete cfg.broches[cfg.modele]; delete cfg.cs2[cfg.modele]; majBroches(); ecrire('cfg', cfg); };
const majReglages = () => { $('f-puce').value = cfg.modele; $('f-inv').checked = cfg.inverse; $('f-rot').value = cfg.rotation; majBroches(); };
function majBroches() {
  const p = cfg.broches[cfg.modele] ??= [...MODELES[cfg.modele][2]];
  $('broches').replaceChildren(...BR.map((b, i) => el('label', {}, NOMB[i], el('input', { type: 'number', id: 'p-' + b, min: 0, max: 255, value: p[i], onchange: e => { const v = Math.round(+e.target.value); p[i] = v >= 0 && v <= 48 ? v : 255; e.target.value = p[i]; ecrire('cfg', cfg); } }))));
  majDeux();
}
// deux ecrans : un oeil sur chacun
const cs2 = () => cfg.deux && cfg.modele in CS2 ? cfg.cs2[cfg.modele] ?? CS2[cfg.modele] : null;
let fondLibre = false;      // « une couleur » choisie, encore noire
function majDeux() { const peut = cfg.modele in CS2; $('z-deux').hidden = !peut; $('f-deux').checked = cfg.deux; $('l-cs2').hidden = !cfg.deux; $('f-fond').value = cfg.fondYeux === '' ? 'perso' : cfg.fondYeux === '#000000' && !fondLibre ? 'noir' : 'autre'; $('f-fondc').hidden = $('f-fond').value !== 'autre'; $('f-fondc').value = cfg.fondYeux || '#000000'; $('f-cs2').value = cfg.cs2[cfg.modele] ?? CS2[cfg.modele] ?? ''; majApercu(); }
$('f-deux').onchange = e => { cfg.deux = e.target.checked; majDeux(); ecrire('cfg', cfg); };
$('f-fond').onchange = e => { fondLibre = e.target.value === 'autre'; cfg.fondYeux = e.target.value === 'perso' ? '' : fondLibre ? cfg.fondYeux && cfg.fondYeux !== '#000000' ? cfg.fondYeux : '#ffffff' : '#000000'; majDeux(); ecrire('cfg', cfg); };
$('f-fondc').onchange = e => { cfg.fondYeux = e.target.value; majDeux(); ecrire('cfg', cfg); };
$('f-cs2').onchange = e => { const v = Math.round(+e.target.value); if (v >= 0 && v <= 48 && e.target.value !== '') cfg.cs2[cfg.modele] = v; else delete cfg.cs2[cfg.modele]; majDeux(); ecrire('cfg', cfg); };
$('f-puce').value = cfg.modele; $('f-puce').onchange = e => { cfg.modele = e.target.value; majBroches(); ecrire('cfg', cfg); };
$('f-inv').checked = cfg.inverse; $('f-inv').onchange = e => { cfg.inverse = e.target.checked; ecrire('cfg', cfg); };
$('f-rot').value = cfg.rotation; $('f-rot').onchange = e => { cfg.rotation = +e.target.value; ecrire('cfg', cfg); };
// la selection garde des copies : celles des visages Mokto suivent la galerie quand un dessin est refait, sinon un flash renverrait l'ancien.
// Un visage retouche n'est pas touche : il porte l'auteur de la retouche, ou il est dans « mes ».
function suivreGalerie() {
  let change = false; const yeux = n => (n + ' · yeux').slice(0, 24);
  carte = carte.map(c => {
    if (c.auteur !== 'Mokto' || mes.some(m => cle(m) === cle(c))) return c;
    const est = (d, f) => f(d.nom) === c.nom || (d.ref && f(d.ref) === c.nom), a = base.find(d => est(d, n => n)), b = !a && base.find(d => est(d, yeux)), n = a ? F.verifier(a) : b ? versionYeux(b) : c;
    if (cle(n) === cle(c)) return c; change = true; return n;
  });
  if (change) ecrire('carte3', carte);
}
// les trois etapes en haut de la page : jusqu'au premier envoi reussi, ou jusqu'a la croix
const finEtapes = () => { ecrire('etapesVues', true); $('e3').hidden = true; };
$('e3').hidden = lire('etapesVues', false) || Object.keys(lire('noms', {})).length > 0 || Object.keys(lire('cartesWifi', {})).length > 0; $('e3-x').onclick = finEtapes;
function majCarte() { suivreGalerie(); grille('sel', carte, d => basculer(d), 'Retirer'); $('vide').hidden = carte.length > 0; majAjout(); majFlash(); majApercu(); }
// apercu : la selection jouee comme sur la carte. Les humeurs sont tirees au sort selon leur poids, pour leur duree (meme regle que loop() dans mokto.ino).
let asI = 0, asF = null, asTm = 0;
function majApercu() {
  $('as').hidden = !carte.length; if (!carte.length) return; asI = Math.max(0, Math.min(asI, carte.length - 1)); const d = carte[asI];
  const deux = cs2() !== null, v = deux && F.ouvrir(d); $('as-deux').hidden = !deux; $('as-z').hidden = deux;
  if (deux) { const g = animer($('as-g'), F.vue(v, -1, cfg.fondYeux)), h = animer($('as-d'), F.vue(v, 1, cfg.fondYeux)); h.maitre = g; h.vu = g.vu; } else perso($('as-cv'), d);
  const a = deux ? acteurs.get($('as-g')) : animer($('as-cv'), d); if (asF) { a.humeur = asF; if (calme) a.figer(asF); } else humeurAuHasard();
  $('as-txt').textContent = 'Visage ' + (asI + 1) + ' sur ' + carte.length + ' : ' + d.nom + (asF ? '. Humeur : ' + asF.nom + '.' : '.'); $('as-prec').disabled = $('as-suiv').disabled = carte.length < 2;
}
function humeurAuHasard() {
  clearTimeout(asTm); const hs = [...F.HUMEURS, ...hcarte], total = hs.reduce((s, f) => s + (f.poids ?? 0), 0); let r = Math.random() * total, i = 0; while (i < hs.length - 1 && (r -= hs[i].poids ?? 0) >= 0) i++;
  asF = hs[i]; for (const c of ['as-cv', 'as-g', 'as-d']) { const a = acteurs.get($(c)); if (a) { a.humeur = asF; a.jouee = null; if (calme) a.figer(asF); } } if (carte[asI]) $('as-txt').textContent = 'Visage ' + (asI + 1) + ' sur ' + carte.length + ' : ' + carte[asI].nom + '. Humeur : ' + asF.nom + '.';
  asTm = setTimeout(humeurAuHasard, Math.max(5, asF.duree ?? 30) * 100 + (asF.alea ? Math.random() * asF.alea * 100 : 0));
}
$('as-prec').onclick = () => { asI = (asI - 1 + carte.length) % carte.length; majApercu(); }; $('as-suiv').onclick = () => { asI = (asI + 1) % carte.length; majApercu(); };
const heberge = !!window.claude?.use, usb = 'serial' in navigator && !heberge;
function majFlash() {
  $('flash').disabled = $('rapide').disabled = occupe || !usb || !carte.length; if (wifiPret) majWifi();
  $('dispo').textContent = heberge ? "Cette version en ligne sert à dessiner et partager. L'envoi par USB marche depuis la version installée sur ton propre site, avec Chrome ou Edge sur ordinateur." : !usb ? 'L\'envoi par USB demande Chrome ou Edge sur ordinateur, et une adresse en https.' : carte.length ? carte.length + (carte.length > 1 ? ' visages prêts. ' : ' visage prêt. ') + 'Branche ta carte avec un câble USB qui transmet les données (pas un câble de charge seule), touche le bouton, puis choisis ta carte dans la fenêtre.' : "Choisis d'abord au moins un personnage.";
}
let occupe = false, faits = 0, rates = 0;
const serie = () => !!moi && $('f-serie').checked;
function majSerie() { majNom(); $('f-serie').disabled = !moi || !usb; if (!moi) $('f-serie').checked = false; $('serie-info').textContent = !moi ? 'Il faut être connecté à ton compte.' : $('f-serie').checked ? faits + (faits > 1 ? ' cartes réussies, ' : ' carte réussie, ') + rates + (rates > 1 ? ' échecs.' : ' échec.') + ' Branche la suivante : elle part toute seule si Chrome la reconnaît, sinon appuie sur le bouton.' : 'Garde les mêmes réglages et enchaîne les cartes.'; $('flash').textContent = $('f-serie').checked && faits + rates ? 'Mokto suivant' : 'Envoyer sur ma carte'; }
function majNom() { const n = F.nomCarte($('f-hote').value), s = serie(); $('f-hote').disabled = s; $('nom-info').textContent = s ? 'En série, chaque carte garde son nom ou en reçoit un automatique, affiché à la fin.' : n ? 'Adresse : http://mokto-' + n + '.local' : 'Utile si tu as plusieurs cartes. Vide : nom automatique.'; }
$('f-hote').oninput = majNom;
$('f-serie').onchange = () => { faits = rates = 0; majSerie(); };
// le wifi que la carte cree a son propre mot de passe : on le lui demande par le cable, juste apres l'envoi (commande « wifi », docs/usb.md)
async function lireWifi(port) {
  let r, w, t1, t2; const code = new TextEncoder(), lis = new TextDecoder(); let reste = '';
  try {
    await port.open({ baudRate: 115200 }); await port.setSignals({ dataTerminalReady: false, requestToSend: false }).catch(() => {});
    r = port.readable.getReader(); w = port.writable.getWriter(); const dem = () => w.write(code.encode('\nwifi\n')).catch(() => {}); t1 = setInterval(dem, 1000); t2 = setTimeout(() => r.cancel().catch(() => {}), 12000);
    for (;;) {
      const { value, done } = await r.read(); if (done) return null; const l = (reste + lis.decode(value, { stream: true })).split('\n'); reste = l.pop().slice(-500);
      for (const x of l) { let d; try { d = JSON.parse(x); } catch { continue; } if (d?.type === 'wifi') return d; if (d?.type === 'erreur' && d.commande === 'wifi') return { ancien: true }; }
    }
  } catch { return null; } finally { clearInterval(t1); clearTimeout(t2); try { await r?.cancel(); r?.releaseLock(); } catch {} try { w?.releaseLock(); } catch {} try { await port.close(); } catch {} }
}
let dernierRapide = false;                            // en serie, la carte suivante part de la meme facon
async function flasher(port, rapide = dernierRapide) {      // rapide : les visages et les humeurs seulement, la carte garde ses reglages
  if (occupe || !carte.length) return; dernierRapide = rapide;
  const partis = [...carte]; $('z-regard').hidden = true;
  const j = $('jour'), log = s => { j.hidden = false; j.textContent += s + '\n'; j.scrollTop = 1e6; }; let tr, sonWifi = '', suite = '';
  const c = Object.fromEntries(BR.map((b, i) => [b, cfg.broches[cfg.modele][i]]));
  if (!rapide && [c.sclk, c.mosi, c.dc].includes(255)) return dire('SCL, SDA et DC sont obligatoires.');
  if (!rapide && cs2() !== null && (c.cs === 255 || Object.values(c).includes(cs2()))) return dire('Deux écrans : chacun a sa propre broche CS, libre de tout autre fil.');
  const code = $('f-code').value.trim(); if (code && !CODE.test(code)) return dire('Le code wifi : 4 à 15 lettres ou chiffres, sans accent ni espace.');
  $(rapide ? 'rapide' : 'flash').after($('prog'), j, $('z-regard')); occupe = true; j.textContent = ''; $('flash').disabled = $('rapide').disabled = true; $('prog').value = 0; const suivi = await fermerDirect();
  try {
    port ??= suivi ?? await navigator.serial.requestPort(); const { ESPLoader, Transport } = await import('./esptool.js'), M = await import('./carte-memoire.js');
    tr = new Transport(port, false);
    const ch = new ESPLoader({ transport: tr, baudrate: 460800, terminal: { clean() {}, writeLine: log, write() {} } });
    await ch.main(); const vu = NOMP[ch.chip.CHIP_NAME];
    if (!rapide && vu !== MODELES[cfg.modele][1]) throw new Error('puce détectée : ' + ch.chip.CHIP_NAME + (vu ? '. Choisis le bon modèle dans « Câblage » puis vérifie les broches' : '. Elle n\'est pas encore prise en charge'));
    const mac = String(await ch.chip.readMac(ch)).toLowerCase(), voulu = serie() || rapide ? '' : F.nomCarte($('f-hote').value), noms = lire('noms', {}), pris = Object.keys(noms).find(m => m !== mac && noms[m] === voulu);
    if (voulu && pris) { const autre = new Error('le nom « ' + voulu + ' » est déjà pris par une autre de tes cartes. Choisis-en un autre'); autre.nom = true; throw autre; }
    let ici = null; try { ici = await lireDecoupage(ch, M); } catch (x) { if (rapide || !x.table) throw x; }      // la memoire de cette carte, telle qu'elle est ; un envoi complet la remplace
    if (!rapide && ici && !ici.majWifi && !serie()) { suite = await prevenir(); if (suite !== 'oui') throw Object.assign(new Error('envoi annulé'), { annule: true }); }
    const avant = rapide ? (await lireMoities(ch, ici)).h : null, choisi = avant ? mot(avant, 112, 20) : voulu || noms[mac] || '', nom = 'mokto-' + (choisi || mac.split(':').slice(4).join(''));
    const paq = F.paquet(carte, { ...c, nom: choisi, cs2: cs2(), fondYeux: cfg.fondYeux, inverse: cfg.inverse, rotation: cfg.rotation, ssid: $('f-ssid').value, mdp: $('f-mdp').value, code }, hcarte);
    if (avant) { for (const [de, a] of [[5, 136]]) paq.set(avant.subarray(de, a), de); if (!code) paq.set(avant.subarray(156, 172), 156); }      // broches, couleurs, wifi, rotation, deuxieme ecran, nom ; code wifi
    const image = rapide ? null : await lireFirmware(vu), la = rapide ? ici : M.decoupage(image.subarray(M.TABLE, M.TABLE + M.TAILLE_TABLE));
    if (paq.length > la.taille) throw new Error('ces visages prennent trop de place : ' + Math.ceil(paq.length / 1024) + ' Ko sur ' + la.taille / 1024);
    const fichiers = [{ data: await avecAnnexe(paq, la.taille - M.RESERVE), address: la.visages }]; if (image) fichiers.unshift({ data: image, address: 0 });
    const total = fichiers.reduce((s, f) => s + f.data.length, 0); $('prog').hidden = false;
    await ch.writeFlash({ fileArray: fichiers, flashMode: 'keep', flashFreq: 'keep', flashSize: 'keep', eraseAll: false, compress: true, reportProgress: (i, w, t) => { $('prog').value = ((i ? fichiers[0].data.length : 0) + w / t * fichiers[i].data.length) / total; } });
    await ch.after('hard_reset'); if (choisi) { noms[mac] = choisi; ecrire('noms', noms); }
    if (!rapide) ecrire('codeWifi', code); if (code && !serie() && !rapide) { $('w-adr').value = ($('f-ssid').value ? nom + '.local' : '192.168.4.1'); ecrire('adresseWifi', $('w-adr').value); } log('Terminé : ' + nom + '. Si rien ne s\'affiche, appuie sur RESET.'); faits++; finEtapes(); apresEnvoi(partis);
    dire(serie() ? 'Carte ' + faits + ' terminée : ' + nom + '. Débranche-la et branche la suivante.' : rapide ? 'C\'est envoyé. Ton Mokto redémarre avec ses nouveaux visages.' + (ici.majWifi ? '' : ' Son programme date d\'avant la 0.8 : récupère ses visages, puis fais un envoi complet pour les mises à jour par le wifi.') : $('f-ssid').value ? 'C\'est envoyé. Ouvre http://' + nom + '.local sur ton réseau.' : 'C\'est envoyé. Je demande son mot de passe wifi à la carte…'); if (!serie() && !rapide && !$('f-ssid').value) sonWifi = nom.replace('m', 'M');
  } catch (x) { if (x?.annule) dire('Rien n\'a été envoyé.'); else if (x?.name !== 'NotFoundError') { rates++; log('Erreur : ' + (x?.message || x)); dire(x?.vierge ? 'Cette carte n\'a pas encore de visages. La première fois, utilise « Envoyer sur ma carte ».' : x?.nom ? 'Ce nom est déjà pris par une autre de tes cartes.' : 'L\'envoi a échoué, détail sous le bouton. Essaie en maintenant BOOT pendant le branchement.'); } }
  try { await tr?.disconnect(); } catch {}
  if (sonWifi) {
    const w = await lireWifi(port), m = w?.motDePasse ? 'mot de passe : ' + w.motDePasse : w?.ancien ? 'mot de passe : moktofaces' : 'mot de passe affiché sur son écran au démarrage';
    log('Son wifi : ' + (w?.reseau ?? sonWifi) + ', ' + m); dire('C\'est envoyé. Vise le code sur son écran avec ton téléphone, ou rejoins le wifi « ' + (w?.reseau ?? sonWifi) + ' » (' + m + '), puis ouvre http://192.168.4.1.');
  }
  occupe = false; fini = Date.now(); majFlash(); majSerie(); if (suite === 'recup') return recuperer(port); if (suivi && !serie()) reprendreDirect(suivi);
}
let fini = 0;
$('flash').onclick = () => flasher(undefined, false); $('rapide').onclick = () => flasher(undefined, true);

// ---------- annexe : la carte l'ignore ; elle garde les visages en entier (yeux en template ou dessines, coque, auteur) pour tout retrouver en relisant la carte ----------
// Dans l'en-tete, octets reserves 176 a 187 : "MKX1", position et taille de l'annexe, du JSON compresse, place apres le paquet.
const ANNEXE = 176, gz = async (u8, serrer) => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(serrer ? new CompressionStream('gzip') : new DecompressionStream('gzip'))).arrayBuffer());
async function avecAnnexe(a, limite) {
  const j = { v: 1, t: Date.now(), visages: carte.map(({ fond, devant, ...r }) => r), humeurs: hcarte }, z = await gz(new TextEncoder().encode(JSON.stringify(j)), 1), o = a.length + 3 & ~3;
  if (o + z.length > limite) return a;                // pas la place : la carte marche aussi sans
  const r = new Uint8Array(o + z.length), dv = new DataView(r.buffer); r.set(a); r.set(z, o); r.set([77, 75, 88, 49], ANNEXE); dv.setUint32(ANNEXE + 4, o, true); dv.setUint32(ANNEXE + 8, z.length, true); return r;
}
const mot = (a, p, n) => new TextDecoder().decode(a.slice(p, p + n)).replace(/\0.*$/s, ''), u32 = (a, p) => new DataView(a.buffer, a.byteOffset).getUint32(p, true);
async function lireAnnexe(a, lireA) {                 // a : l'en-tete ; lireA(position, taille) lit la suite
  if (mot(a, ANNEXE, 4) !== 'MKX1') return null; const o = u32(a, ANNEXE + 4), n = u32(a, ANNEXE + 8); if (!n || n > 4e6) return null;
  try { return JSON.parse(new TextDecoder().decode(await gz(await lireA(o, n)))); } catch { return null; }
}
// la moitie la plus recente de la memoire des visages : sa position, son en-tete, son annexe
const lireDecoupage = async (ch, M) => M.decoupage(new Uint8Array(await ch.readFlash(M.TABLE, M.TAILLE_TABLE)));
async function lireFirmware(puce) { const r = await fetch('firmware/' + puce + '.bin'); if (!r.ok) throw new Error('firmware introuvable'); return new Uint8Array(await r.arrayBuffer()); }
// carte d'avant la 0.8 : l'envoi complet change le decoupage de sa memoire et efface ses reglages
const prevenir = () => new Promise(ok => { const d = $('ancienne'); d.returnValue = ''; d.onclose = () => ok(d.returnValue); d.showModal(); });
async function lireMoities(ch, { visages, moitie }) {
  const lireF = async (adr, n) => (await ch.readFlash(adr, n + 3 & ~3)).slice(0, n), moities = [];
  for (const m of [0, moitie]) { const h = await lireF(visages + m, 384); if (mot(h, 0, 4) === 'MKT2') moities.push({ m, h, x: await lireAnnexe(h, (o, n) => lireF(visages + m + o, n)) }); }
  if (!moities.length) throw Object.assign(new Error('aucun visage trouvé sur cette carte'), { vierge: true });
  return moities.reduce((a, b) => (b.x?.t ?? 0) > (a.x?.t ?? 0) ? b : a);
}
// broches, couleurs, sens de l'image et deuxieme ecran, tels qu'ils etaient au dernier envoi
function reprendreReglages(a, puce) {
  const p = [...a.subarray(5, 11)], meme = k => MODELES[k][1] === puce, k = Object.keys(MODELES).find(k => meme(k) && MODELES[k][2].every((n, i) => n === p[i])) ?? (meme(cfg.modele) ? cfg.modele : Object.keys(MODELES).find(meme)); if (!k) return;
  const f = u32(a, 188); regler({ modele: k, broches: { [k]: p }, inverse: !!a[11], rotation: a[110] & 3, deux: a[111] > 0, cs2: a[111] ? { [k]: a[111] - 1 } : {}, fondYeux: f === 0x2000000 ? '' : '#' + (f & 0xFFFFFF).toString(16).padStart(6, '0') }); majReglages(); ecrire('cfg', cfg);
}
// relit le paquet de la carte par l'USB : la moitie la plus recente (l'envoi par le wifi ecrit dans l'autre), ses visages, ses humeurs, son nom et son wifi
async function recuperer(deja) {
  if (occupe) return; if (!usb) return dire('Pour relire ta carte, il faut Chrome ou Edge sur un ordinateur, et le câble USB.');
  const info = $('rc-info'), p = $('rc-prog'), texte = info.textContent; let tr; occupe = true; majFlash(); const suivi = await fermerDirect();
  try {
    const port = deja ?? suivi ?? await navigator.serial.requestPort(), { ESPLoader, Transport } = await import('./esptool.js'), M = await import('./carte-memoire.js');
    tr = new Transport(port, false); const ch = new ESPLoader({ transport: tr, baudrate: 460800, terminal: { clean() {}, writeLine() {}, write() {} } });
    info.textContent = 'Connexion à la carte…'; await ch.main(); info.textContent = 'Lecture…';
    const ici = await lireDecoupage(ch, M), { m, h, x } = await lireMoities(ch, ici), taille = u32(h, 152);
    if (taille < 384 || taille > ici.taille - m) throw new Error('paquet illisible');
    p.hidden = false; const a = new Uint8Array(await ch.readFlash(ici.visages + m, taille + 3 & ~3, (_, lu) => { p.value = lu / taille; })).slice(0, taille);
    const vus = Array.from({ length: a[4] }, (_, i) => F.deballer(a.subarray(u32(a, 256 + i * 4))));
    const vis = vus.map((v, i) => F.verifier(F.fermer({ coque: {}, auteur: '', ...(x?.visages?.[i] ?? {}), ...(x?.visages?.[i] ? { fond: v.fond, devant: v.devant } : v) }))).filter(Boolean);
    const nh = a[136], oh = u32(a, 140), oe = u32(a, 148), hum = F.deballerHumeurs(new Uint8Array([...a.subarray(oh, oh + nh * 64), ...a.subarray(oe, oe + a[138] * 16)]), nh);
    carte = vis.slice(0, MAX); hcarte = fichesH(x?.humeurs ?? hum); ecrire('carte3', carte); ecrire('hcarte', hcarte); majCarte(); majCarteH();
    const nom = mot(a, 112, 20), ssid = mot(a, 12, 33), code = mot(a, 156, 16); if (nom) $('f-hote').value = nom; if (ssid) $('f-ssid').value = ssid; if (code) $('f-code').value = code; reprendreReglages(a, NOMP[ch.chip.CHIP_NAME]); majNom(); majWifi();
    dire('Récupéré : ' + carte.length + (carte.length > 1 ? ' visages' : ' visage') + (hcarte.length ? ' et ' + hcarte.length + (hcarte.length > 1 ? ' humeurs' : ' humeur') : '') + (x ? '.' : '. Envoyés avant la 0.2 : les yeux en template reviennent en œil classique.') + (ssid ? ' Retape le mot de passe de ton wifi avant un envoi complet.' : ''));
    await ch.after('hard_reset');
  } catch (e) { if (e?.name !== 'NotFoundError') dire('La lecture a échoué : ' + (e?.message || e) + '. Essaie en maintenant BOOT pendant le branchement.'); }
  try { await tr?.disconnect(); } catch {}
  info.textContent = texte; p.hidden = true; occupe = false; majFlash(); if (suivi) reprendreDirect(suivi);
}
$('recup').onclick = () => recuperer();
// ---------- en direct : la carte branchee en USB dit ce qu'elle fait et obeit (docs/usb.md) ----------
// Une commande a la fois ; sans reponse, on la renvoie : elles disent toutes un resultat (« visage 2 »), les repeter ne change rien.
let direct = null, dQuarts = 0;                       // { port, ecrivain, lecteur, attente, file, etat, fin }
const dStats = [['ips', 'Images/s'], ['msImage', 'ms par image'], ['msMax', 'La plus lente'], ['memoireLibre', 'Mémoire libre']];
$('d-stats').append(...dStats.map(([k, t]) => el('div', {}, el('dt', { textContent: t }), el('dd', { id: 'd-' + k, textContent: '–' }))));
$('z-direct').hidden = !usb;
function ordonner(d, ligne, essais = 5, delai = 800) {
  const attendu = ligne.split(' ')[0], un = async () => {
    for (let i = 0; i < essais && direct === d; i++) {
      const r = await new Promise(ok => { const t = setTimeout(ok, delai); d.attente = m => { if (m.type === attendu || m.commande === attendu) { clearTimeout(t); ok(m); } }; d.ecrivain.write(new TextEncoder().encode((i ? '\n' : '') + ligne + '\n')).catch(() => {}); });
      d.attente = null; if (r?.type === 'erreur') throw new Error(r.erreur); if (r) return r;
    }
    throw new Error('la carte ne répond pas');
  };
  const p = d.file.then(un); d.file = p.catch(() => {}); return p;
}
async function ecouterDirect(d) {
  let reste = ''; const texte = new TextDecoder();
  try {
    for (;;) {
      const { value, done } = await d.lecteur.read(); if (done) break;
      const l = (reste + texte.decode(value, { stream: true })).split('\n'); reste = l.pop().slice(-20000);
      for (const x of l) { let m; try { m = JSON.parse(x); } catch { continue; } if (!m || typeof m !== 'object') continue; d.attente?.(m); if (m.type === 'mesure' && d.etat) { Object.assign(d.etat, m); majDirect(); } }
    }
  } catch {}
  if (direct === d && !d.ferme) { fermerDirect(); dire('Ta carte s\'est débranchée.'); }
}
async function ouvrirDirect(port) {
  if (direct || occupe) return; const d = { port, file: Promise.resolve(), ferme: false }; direct = d; $('d-bouton').textContent = 'Arrêter'; $('d-info').textContent = 'Connexion à la carte…';
  try {
    await port.open({ baudRate: 115200, bufferSize: 16384 }); await port.setSignals({ dataTerminalReady: false, requestToSend: false }).catch(() => {});
    if (direct !== d) { await port.close(); return; }
    d.ecrivain = port.writable.getWriter(); d.lecteur = port.readable.getReader(); d.boucle = ecouterDirect(d);
    d.etat = await ordonner(d, 'etat', 25, 1000);     // l'ouverture du port peut la redemarrer
    if (!Array.isArray(d.etat.visages) || !Array.isArray(d.etat.humeurs)) throw new Error('réponse illisible');
    await ordonner(d, 'mesure 1000'); majDirect(true); d.pret = true; feter();
  } catch (x) { if (direct !== d) return; await fermerDirect(); $('d-info').textContent = x?.message === 'la carte ne répond pas' ? 'La carte ne répond pas. Si son programme date d\'avant la 0.3, fais un envoi complet.' : 'Connexion impossible. Ferme les autres programmes qui parlent à la carte, puis recommence.'; }
}
async function fermerDirect() {                       // rend le port, libre pour un envoi
  const d = direct; if (!d) return null; d.ferme = true;
  if (d.etat) await ordonner(d, 'mesure 0', 2, 300).catch(() => {});
  if (direct === d) direct = null; $('d-oui').hidden = true; $('d-bouton').textContent = 'Se connecter'; $('d-info').textContent = 'Ta carte est branchée en USB ? Regarde ce qu\'elle fait et commande-la d\'ici.';
  try { await d.lecteur?.cancel(); } catch {} await d.boucle; try { d.lecteur?.releaseLock(); } catch {} try { d.ecrivain?.releaseLock(); } catch {} try { await d.port.close(); } catch {}
  return d.port;
}
// version.json : ecrit par outils/apercu.mjs a chaque publication. site : ce qui est en ligne ; programme : celui des firmwares proposes
let enLigne = null; const nombre = v => String(v).split('+')[0].split('.').reduce((a, x) => a * 1000 + (+x || 0), 0), enRetard = v => !!enLigne && nombre(v) < nombre(enLigne.programme);
fetch('version.json').then(r => r.json()).then(v => { enLigne = v; $('version').textContent = 'Version ' + v.site; $('version').hidden = false; majDirect(); if (wifiPret) majWifi(); }).catch(() => {});
function majDirect(tout) {
  const d = direct, e = d?.etat; if (!e) return; $('d-oui').hidden = false; $('d-info').textContent = 'mokto-' + e.nom + ', version ' + e.version.split('+')[0] + (enRetard(e.version) ? '. La ' + enLigne.programme + ' est disponible : ' + (e.majWifi ? '« Par le wifi » l\'installe sans rien effacer.' : 'récupère ses visages, puis « Envoyer sur ma carte » l\'installe.') : enLigne ? ', à jour.' : '');
  for (const [k] of dStats) $('d-' + k).textContent = e[k] == null ? '–' : k === 'memoireLibre' ? Math.round(e[k] / 1024) + ' Ko' : k === 'ips' ? Math.round(e[k]) : Math.round(e[k]) + ' ms';
  const agir = (b, ligne, change) => b.onclick = async () => { try { await ordonner(d, ligne); Object.assign(e, change()); majDirect(); } catch (x) { if (direct === d) dire('Raté : ' + x.message + '.'); } };
  if (tout) {
    $('d-vis').replaceChildren(...e.visages.map((n, i) => { const b = el('button', { textContent: n }); agir(b, 'visage ' + i, () => ({ visage: i })); return b; }));
    $('d-hum').replaceChildren(...[...e.humeurs, { code: 'auto', nom: 'Auto' }].map(h => { const b = el('button', { textContent: h.nom }); b.dataset.code = h.code; agir(b, 'humeur ' + h.code, () => h.code === 'auto' ? { auto: true } : { auto: false, humeur: h.code }); return b; }));
  }
  [...$('d-vis').children].forEach((b, i) => b.setAttribute('aria-pressed', i === e.visage));
  [...$('d-hum').children].forEach(b => b.setAttribute('aria-pressed', b.dataset.code === (e.auto ? 'auto' : e.humeur)));
  $('d-rot').hidden = e.rotation == null; const r = ((e.rotation ?? 0) + 1) % 4; agir($('d-rot'), 'rotation ' + r, () => ({ rotation: r }));
  const q = (e.rotation ?? 0) - dQuarts & 3; dQuarts += q === 3 ? -1 : q; $('d-cv').style.transform = 'rotate(' + dQuarts * 90 + 'deg)';
  const nom = e.visages[e.visage], v = [...carte, ...mes, ...(base ?? [])].find(x => x.nom === nom); $('d-cv').hidden = !v;      // la carte ne dit que les noms : le dessin vient du site
  if (v) { const a = d.vu === v ? acteurs.get($('d-cv')) : animer($('d-cv'), v); d.vu = v; const f = hcarte.find(h => h.code === e.humeur) ?? F.trouver(e.humeur) ?? F.HUMEURS[0]; if (a.humeur !== f) { a.humeur = f; a.jouee = null; if (calme) a.figer(f); }
    const c = e.cercles?.[e.visage] ?? ''; if ((a.cercle ?? '') !== c) { a.cercle = c; a.tout = true; if (calme) a.figer(f); } }
}
$('d-bouton').onclick = async () => {
  if (direct) { fermerDirect(); return; } if (occupe) return dire('Un envoi est en cours.');
  try { await ouvrirDirect(await navigator.serial.requestPort()); } catch {}
};
async function reprendreDirect(port) {                // apres un envoi : la carte redemarre, son port peut disparaitre un instant
  for (let i = 0; i < 4 && !direct && !occupe; i++) { await new Promise(r => setTimeout(r, 1500)); if (!direct && !occupe) await ouvrirDirect(port); }
}

// envoi : par le cable ou par le wifi, un onglet chacun
const ongletEnvoi = w => { $('t-usb').setAttribute('aria-pressed', !w); $('t-wifi').setAttribute('aria-pressed', w); $('p-usb').hidden = w; $('p-wifi').hidden = !w; ecrire('ongletEnvoi', w); };
$('t-usb').onclick = () => ongletEnvoi(false); $('t-wifi').onclick = () => ongletEnvoi(true); ongletEnvoi(lire('ongletEnvoi', false));

// ---------- envoi par le wifi ----------
// Une fenetre s'ouvre sur la page du Mokto, qui recoit le paquet par postMessage puis l'envoie a la carte :
// marche aussi depuis le site en https, qui ne peut pas parler directement a une adresse http.
var wifiPret = false;                                 // var : majFlash peut etre appelee avant cette partie
const CODE = /^[A-Za-z0-9_-]{4,15}$/;
const TABLE = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ n >>> 1 : n >>> 1; return n >>> 0; });
const crc32 = a => { let c = -1; for (const b of a) c = TABLE[(c ^ b) & 255] ^ c >>> 8; return (c ^ -1) >>> 0; };
function adresseCarte(t) {                            // salon, mokto-salon.local, 192.168.1.20, http://… ; '' si invalide
  t = String(t || '').trim().replace(/^https?:\/\//i, '').replace(/[/#?].*$/, '');
  if (/^[a-z0-9-]+$/i.test(t)) { const n = F.nomCarte(t); return n ? 'http://mokto-' + n + '.local' : ''; }
  return /^[a-z0-9.-]+(:\d{1,5})?$/i.test(t) ? 'http://' + t.toLowerCase() : '';
}
$('f-code').value = lire('codeWifi', ''); $('w-adr').value = lire('adresseWifi', '');
$('f-code').oninput = majWifi; $('w-adr').oninput = majWifi;
function majWifi() {
  const code = $('f-code').value.trim();
  $('w-envoi').disabled = occupe || heberge || !carte.length; majProgramme();
  $('w-info').textContent = heberge ? "L'envoi par le wifi marche depuis la version installée sur ton propre site." : !code ? 'Choisis un code, puis fais un envoi par câble USB une fois : ensuite, plus besoin de câble.' : !CODE.test(code) ? 'Le code wifi : 4 à 15 lettres ou chiffres, sans accent ni espace.' : 'Ton ordinateur ou ton téléphone doit être sur le même wifi que ta carte. Une fenêtre s\'ouvre sur sa page le temps de l\'envoi.';
}
// ce que chaque carte a dit d'elle la derniere fois, par adresse : { nom, version, cible, majWifi }
const cartes = lire('cartesWifi', {}), chezMoi = ['localhost', '127.0.0.1'].includes(location.hostname);
function noterCarte(adr, d) { cartes[adr] = { nom: String(d.nom ?? ''), version: String(d.version ?? ''), cible: String(d.cible ?? ''), majWifi: d.majWifi === true }; ecrire('cartesWifi', cartes); majProgramme(); }
function majProgramme() {                             // « Mettre a jour » : seulement si une version plus recente existe. En local, on peut aussi remettre la meme, pour essayer.
  const c = cartes[adresseCarte($('w-adr').value)], v = c?.version.split('+')[0], retard = !!v && enRetard(c.version), peut = !!v && c.majWifi && !!enLigne;
  $('w-verif').disabled = $('w-maj').disabled = occupe || heberge; $('w-maj').hidden = !(peut && (retard || chezMoi)); $('w-maj').textContent = retard || !peut ? 'Mettre à jour' : 'Réinstaller le programme';
  $('w-prog-info').textContent = !c ? 'Regarde si une version plus récente existe pour ta carte.' : !v ? 'Cette carte a un programme d\'avant la 0.8. Un dernier envoi complet par USB est nécessaire : récupère d\'abord ses visages.' : 'mokto-' + c.nom + ', version ' + v + (!enLigne ? '.' : !retard ? ', à jour.' : c.majWifi ? '. La ' + enLigne.programme + ' est disponible.' : '. La ' + enLigne.programme + ' est disponible, par un envoi complet en USB.');
}
function ouvrirCarte() {                              // a appeler dans le clic : sinon le navigateur bloque la fenetre
  const adr = adresseCarte($('w-adr').value); if (!adr) { dire('Indique l\'adresse de ta carte, par exemple mokto-salon.local.'); return null; }
  const w = open(adr + '/?' + Date.now() + '#recevoir', 'mokto-envoi');      // une adresse neuve : la page se recharge meme si la fenetre est deja ouverte
  if (!w) { dire('La fenêtre a été bloquée : autorise les fenêtres pour ce site, puis recommence.'); return null; }
  ecrire('adresseWifi', $('w-adr').value.trim()); return { w, adr, origine: new URL(adr).origin };
}
// Attend que la page de la carte soit prete, puis lui donne ce que rend faire(infos) : un message, { erreur }, ou rien s'il n'y a rien a envoyer.
async function parlerCarte({ w, adr, origine }, p, info, faire) {
  occupe = true; majFlash(); p.hidden = false; p.removeAttribute('value'); info.textContent = 'Connexion au Mokto…';
  const r = await new Promise(rendre => {
    let parti = false, t; const fin = v => { clearTimeout(t); removeEventListener('message', ecoute); rendre(v); }, delai = (ms, erreur) => { clearTimeout(t); t = setTimeout(() => fin({ erreur }), ms); }, long = 'la carte n\'a pas répondu à temps';
    const ecoute = async e => {
      if (e.source !== w || e.origin !== origine || !e.data) return; const d = e.data;
      if (d.type === 'mokto-pret') {
        if (parti) return; parti = true; delai(180000, long); noterCarte(adr, d); info.textContent = 'Envoi…';
        try { const m = await faire(d); if (!m || m.erreur) fin(m ?? { ok: true }); else w.postMessage(m, origine); } catch (x) { fin({ erreur: x?.message || 'erreur inconnue' }); }
      } else if (d.type === 'mokto-attend') { delai(300000, long); p.removeAttribute('value'); info.textContent = String(d.texte ?? ''); }
      else if (d.type === 'mokto-avance') { p.value = d.v; delai(180000, long); }
      else if (d.type === 'mokto-fini') { if (d.version && !d.doute) noterCarte(adr, d); fin(d); }
    };
    addEventListener('message', ecoute); delai(12000, 'pas de réponse');
  });
  occupe = false; p.hidden = true; majFlash();
  if (r.erreur === 'pas de réponse') { try { w.close(); } catch {} dire('Le Mokto ne répond pas. Vérifie l\'adresse et que tu es sur le même wifi. S\'il a un ancien programme, fais d\'abord un envoi par USB.'); }
  else if (!r.ok) dire('Raté : ' + (r.erreur || 'erreur inconnue') + '.');
  return r.ok && r;
}
async function envoyerWifi() {
  if (occupe || !carte.length) return;
  const code = $('f-code').value.trim(); if (!CODE.test(code)) return dire('Indique le code wifi de ta carte.');
  const c = Object.fromEntries(BR.map((b, i) => [b, cfg.broches[cfg.modele][i]])); let a;      // le Mokto garde son cablage, son wifi, son nom et son code
  try { a = F.paquet(carte, { ...c, inverse: cfg.inverse, rotation: cfg.rotation }, hcarte); } catch (x) { return dire(x.message); }
  const v = ouvrirCarte(), partis = [...carte]; if (!v) return; ecrire('codeWifi', code);
  if (await parlerCarte(v, $('w-prog'), $('w-info'), async d => {
    const place = d.place > 0 ? d.place : (await import('./carte-memoire.js')).ANCIENNE_MOITIE;      // la carte garde l'ancien paquet dans l'autre moitie de sa memoire
    if (a.length > place) return { erreur: 'trop de personnages pour le wifi, ' + Math.ceil(a.length / 1024) + ' Ko sur ' + place / 1024 + '. Retires-en ou passe par l\'USB' };
    a = await avecAnnexe(a, place); return { type: 'mokto-paquet', paquet: a.buffer, code, crc: crc32(a) };
  })) { finEtapes(); dire('C\'est envoyé. Ta carte redémarre avec ses nouveaux visages.'); apresEnvoi(partis); }
}
async function verifierCarte() {                      // la fenetre dit la version de la carte, rien n'est envoye
  if (occupe) return; const v = ouvrirCarte(); if (v && await parlerCarte(v, $('w-maj-prog'), $('w-prog-info'), () => null)) { try { v.w.close(); } catch {} }
}
async function majCarteWifi() {                       // le programme seul : ni les visages, ni les reglages, ni la table de la memoire
  if (occupe) return; const v = ouvrirCarte(); if (!v) return;
  const r = await parlerCarte(v, $('w-maj-prog'), $('w-prog-info'), async d => {
    if (d.majWifi !== true) return { erreur: 'cette carte demande un dernier envoi complet par USB' };
    if (!Object.values(NOMP).includes(d.cible)) return { erreur: 'puce inconnue' };
    if (!chezMoi && !enRetard(d.version)) return { erreur: 'ta carte est déjà à jour' };
    const M = await import('./carte-memoire.js'), p = M.programme(await lireFirmware(d.cible), d.cible); return { type: 'mokto-programme', programme: p.buffer, sha256: await M.empreinte(p) };
  }); if (r) dire(r.doute ? 'C\'est envoyé, mais la carte ne répond plus d\'ici. Reconnecte-toi à son wifi, puis « Vérifier ma carte ».' : 'Ta carte est à jour. Elle a gardé ses visages et ses réglages.');
}
$('w-verif').onclick = verifierCarte; $('w-maj').onclick = majCarteWifi;
$('w-envoi').onclick = envoyerWifi; wifiPret = true; majWifi();
// en serie : une carte branchee apres la fin du flash precedent demarre seule. Le redemarrage
// de la carte qui vient d'etre flashee peut aussi la faire reapparaitre : il faut d'abord un debranchement net.
let partie = 0;
if (usb) {
  navigator.serial.addEventListener('disconnect', () => { partie = Date.now(); });
  navigator.serial.addEventListener('connect', e => { const absence = Date.now() - partie; if (serie() && !occupe && faits + rates > 0 && absence > 1500 && Date.now() - fini > 3000) setTimeout(() => flasher(e.target), 800); });
}

// ---------- appli hors ligne ----------
if (!heberge && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
let invite; addEventListener('beforeinstallprompt', e => { e.preventDefault(); invite = e; $('installer').hidden = false; });
$('installer').onclick = () => { invite?.prompt(); $('installer').hidden = true; };

// ---------- accueil : un personnage qui change d'humeur, les quatre portes, et un apercu de la galerie ----------
const tete = (d, h = 0) => { const c = el('canvas', { className: 'rond', ariaHidden: 'true' }), z = el('div', { className: 'z' }, c); perso(c, d); const a = animer(c, d); a.humeur = h; if (calme || h) a.figer(h); return z; };
function vitrine() {
  const f = n => base.find(d => d.ref === n) ?? base[0], d = f('Cyclopin'); if (!d) return;
  perso($('vitrine'), d); const a = animer($('vitrine'), d); let i = 0; if (!calme) setInterval(() => { i = (i + 1) % Math.min(5, F.HUMEURS.length); a.humeur = i; }, 2600);
  const cv = el('canvas', { ariaHidden: 'true' }), coque = x => { const z = el('div', { className: 'z' }); z.innerHTML = '<div class="perso"><i><svg viewBox="0 0 200 210" aria-hidden="true">' + F.coque(x.coque) + '<circle cx="100" cy="115" r="54" fill="#10101a"/></svg></i></div>'; return z; };      // une coque seule : l'ecran est eteint
  $('p-v').append(tete(f('Rocaille')), tete(f('Ferraille'))); $('p-y').append(el('div', { className: 'h-yeux' }, cv)); animer(cv, yeuxSeuls(f('Moustique'))).humeur = 0;
  $('p-h').append(tete(f('Mokto'), 1), tete(f('Mokto'), 2)); $('p-k').append(coque(f('Boulon')), coque(f('Cyclopin'))); ronde();
}
function ronde() {                                    // les derniers de la communaute (4 au plus) entre les notres, qui completent ; la derniere place invite a dessiner
  if (!base.length) return; const c = com.slice(0, 4), n = ['Mokto', 'Boulon', 'Moustique', 'Potiron', 'Flocon', 'Rocaille', 'Bandelette'].map(r => base.find(d => d.ref === r && !d.cache)).filter(Boolean).slice(0, 7 - c.length), l = [];
  for (let i = 0; i < 7; i++) l.push(...[n[i], c[i]].filter(Boolean));
  const toi = el('a', { href: '#creer', className: 'toi' }); toi.innerHTML = '<div class="z"><svg viewBox="0 0 200 210" aria-hidden="true"><rect x="30" y="32" width="140" height="150" rx="46"/><path d="M100 82v50M75 107h50"/></svg></div>Et le tien ?';
  oublier($('ronde')); $('ronde').replaceChildren(...l.map(d => el('button', { onclick: () => montrer(d, 1) }, tete(d), d.nom)), toi);
  $('ap-t').textContent = c.length ? 'Nos personnages, et ceux que la communauté dessine.' : 'Nos personnages, et bientôt les tiens.'; $('ap-b').textContent = c.length ? 'Voir la communauté' : 'Voir la galerie'; $('ap-b').href = c.length ? '#communaute' : '#visages';
}

// ---------- le guide de montage : ce que montrent l'ecran, le telephone et le site, redessine d'apres le programme de la carte ----------
function vuesMontage() {
  if (!base.length || $('montage').hidden || $('montage').dataset.vues) return; $('montage').dataset.vues = 1;
  const f = n => base.find(d => d.ref === n) ?? base[0], bloc = (c, h) => { const e = el('div', { className: c }); e.innerHTML = h; return e; }, visage = d => { const c = el('canvas', { className: 'rond' }); animer(c, d); return c; };
  const b = (t, c = '') => '<span class="v-b ' + c + '">' + t + '</span>', l = (...x) => '<div class="v-l">' + x.join('') + '</div>';
  const rond = (fond, dedans) => bloc('v-rond', '<svg viewBox="0 0 240 240" font-family="DM Sans,sans-serif" font-weight="600" text-anchor="middle"><rect width="240" height="240" fill="' + fond + '"/>' + dedans + '</svg>'), texte = (t, y, taille, c = '#21123a') => '<text x="120" y="' + y + '" font-size="' + taille + '" fill="' + c + '">' + t + '</text>';
  // un faux QR code : les trois reperes et des cases au hasard, aucun lecteur n'y trouve rien
  const qr = (n, vif) => { let h = 7, s = ''; const coin = (x, y) => '<path fill="#21123a" d="M' + x + ' ' + y + 'h7v7h-7z"/><path fill="#fff6dc" d="M' + (x + 1) + ' ' + (y + 1) + 'h5v5h-5z"/><path fill="' + vif + '" d="M' + (x + 2) + ' ' + (y + 2) + 'h3v3h-3z"/>';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { h = h * 1103515245 + 12345 & 0x7fffffff; if (!((x < 8 || x > n - 9) && y < 8 || x < 8 && y > n - 9) && h >> 16 & 1) s += 'M' + x + ' ' + y + 'h1v1h-1z'; } return '<path fill="#21123a" d="' + s + '"/>' + coin(0, 0) + coin(n - 7, 0) + coin(0, n - 7); };
  const ecranQr = (titre, gros, vif) => rond('#fff6dc', '<g transform="translate(57.5 39.5) scale(5)">' + qr(25, vif) + '</g>' + texte(titre, 32, 18, vif) + texte(gros, 189, 18) + texte('salon', 212, 14) + '<circle cx="120" cy="120" r="117.5" fill="none" stroke="' + vif + '" stroke-width="4"/>');
  const LOGO = [[0, 0, 4, 22, 0], [20, 0, 4, 22, 0], [4, 2, 2, 16, 0], [18, 2, 2, 16, 0], [6, 4, 2, 14, 0], [16, 4, 2, 14, 0], [8, 6, 2, 12, 0], [14, 6, 2, 12, 0], [10, 8, 4, 10, 0], [4, 8, 2, 6, 1], [6, 10, 4, 4, 1], [18, 8, 2, 6, 1], [14, 10, 4, 4, 1], [7, 11, 2, 2, 0], [15, 11, 2, 2, 0], [8, 18, 2, 2, 2], [14, 18, 2, 2, 2]].map(q => '<path fill="' + ['#21123a', '#ffcb2e', '#fff6dc'][q[4]] + '" d="M' + (48 + q[0] * 6) + ' ' + (56 + q[1] * 6) + 'h' + q[2] * 6 + 'v' + q[3] * 6 + 'h-' + q[2] * 6 + 'z"/>').join('');
  const anime = d => { const z = el('div', { className: 'v-rond' }); z.append(visage(d)); return z; }, deux = (...x) => { const z = el('div', { className: 'v-deux' }); z.append(...x.map(anime)); return z; }, tel = h => bloc('v-tel', '<b>mokto-salon</b>' + h);
  const mokto = f('Mokto'), v = F.ouvrir(mokto), carte1 = bloc('v-carte', l('Mokto', b('+', 'vise'))), page1 = tel(l(b('↻ Tourner l\'image'), b('Cerclage')) + l(b('Content'), b('Fâché'), b('Auto', 'on')));
  carte1.prepend(tete(mokto)); page1.querySelector('b').after(visage(mokto));
  const VUES_MT = {
    envoi: [[carte1, 'Dans la galerie, touche le +.'], [bloc('v-site', '<b>Ma sélection</b><span>Son nom</span><div class="v-champ">salon</div><span>Ton wifi</span><div class="v-champ">facultatif, en 2,4 GHz</div>' + l(b('Envoyer sur ma carte', 'on'))), 'Le nom, le wifi si tu veux, puis l\'envoi.'], [bloc('v-site', '<b>Le site veut se connecter à un port série</b><div class="v-champ" style="background:#cfe6ff">USB JTAG/serial debug unit</div>' + l(b('Connexion', 'on'), b('Annuler'))), 'Le navigateur demande quelle carte : choisis-la, puis « Connexion ».']],
    demarrage: [[rond('#ffcb2e', LOGO + texte('salon', 213, 17)), 'Au démarrage : le logo et son nom.'], [ecranQr('1. Wifi', 'exemple2', '#ee4438'), 'Vise-le pour rejoindre son wifi. Le mot de passe est dessous.'], [ecranQr('2. Ouvrir', '192.168.4.1', '#044248'), 'Vise-le pour ouvrir sa page.'], [anime(mokto), 'Et le visage s\'anime.']],
    ecrans: [[deux(F.vue(v, -1), F.vue(v, 1)), '« Un œil par écran »'], [deux(mokto, mokto), '« Un seul visage »']],
    code: [[tel('<p>Pour commander ce Mokto, autorise cet appareil une fois.</p>' + l(b('Afficher le code', 'on vise'))), 'Sur la page du Mokto.'], [rond('#fff6dc', texte('Code d\'accès', 80, 17) + texte('482 913', 138, 44, '#ee4438') + texte('salon', 178, 17) + '<path d="M222 61a117.5 117.5 0 1 1-102-58.5" fill="none" stroke="#ee4438" stroke-width="4"/>'), 'Son écran montre le code. L\'anneau est le temps qui reste.'], [tel('<p>Pour commander ce Mokto, autorise cet appareil une fois.</p>' + l('<span class="v-b" style="flex:1">482 913</span>', b('Valider', 'vise'))), 'Tape le code, puis « Valider ».'], [page1, 'C\'est ouvert : tu choisis visage et humeur.']],
    ajouter: [[tel(l(b('Ajouter un appareil', 'vise')) + '<div class="v-qr"><svg viewBox="0 0 29 29">' + qr(29, '#21123a').replaceAll('#fff6dc', '#fff') + '</svg></div><p>Sinon, ouvre http://192.168.1.20 et tape ce code :</p><b class="v-code">730 264</b>'), 'Sur le téléphone déjà autorisé.'], [tel('<p><strong>Cet appareil est autorisé.</strong></p>'), 'Sur l\'autre, après avoir visé le QR code.']],
    maj: [[bloc('v-site', '<b>Par le wifi</b><span>Adresse</span><div class="v-champ">mokto-salon.local</div>' + l(b('Vérifier ma carte'), b('Mettre à jour', 'on'))), 'Sur le site : vérifie, puis mets à jour.'], [tel('<p>Installer la version ' + ($('version').textContent.match(/\d+\.\d+\.\d+/)?.[0] ?? 'plus récente') + ' ? Il garde ses visages et ses réglages. Ne le débranche pas.</p>' + l(b('Installer', 'on vise'), b('Annuler'))), 'Sur la page du Mokto : confirme.']],
  };
  VUES_MT.ajouter[1][0].append(visage(mokto));
  document.querySelectorAll('#montage .vues').forEach(z => z.append(...VUES_MT[z.dataset.vue].map(([image, t]) => { image.ariaHidden = 'true'; return el('figure', {}, image, el('figcaption', { textContent: t.replace(/ (?=[:»])|(?<=«) /g, '\u00a0') })); })));
}

// ---------- depuis du code : une recette (recette.js), ecrite a la main ou par une IA ----------
let recetteV = null, rt = 0;
function lireRecette() {
  const t = $('r-texte').value; ecrire('recette', t); recetteV = null;
  if (!t.trim()) $('r-etat').textContent = 'Colle une recette ici, ou mets un exemple.';
  else try { const { visage, notes } = Recette.lire(t); recetteV = visage; $('r-etat').textContent = '« ' + visage.nom + ' » est prêt.' + (notes.length ? '\n' + notes.join('\n') : ''); perso($('r-cv'), visage); animer($('r-cv'), visage); }
  catch (e) { $('r-etat').textContent = 'À revoir. ' + (e.message || e); }
  $('r-sel').disabled = $('r-ed').disabled = !recetteV;
}
$('r-texte').oninput = () => { clearTimeout(rt); rt = setTimeout(lireRecette, 300); };
$('r-consignes').onclick = async () => { try { await navigator.clipboard.writeText(Recette.consignes()); dire('Consignes copiées. Colle-les dans ton IA, décris le visage que tu veux, puis colle sa réponse ici.'); } catch { dire('La copie n\'a pas marché. Autorise le presse-papier pour ce site.'); } };
$('r-exemple').onclick = () => { $('r-texte').value = JSON.stringify(Recette.ecrire(base[3] ?? F.verifier(vierge())), null, 2); lireRecette(); };
$('r-sel').onclick = () => { if (!recetteV) return; if (dansCarte(recetteV) < 0) basculer(recetteV); dire('« ' + recetteV.nom + ' » est dans ta sélection.'); };
$('r-ed').onclick = () => { if (recetteV) { editer({ ...recetteV }, null); location.hash = 'editeur'; } };
$('v-code').onclick = () => { $('r-texte').value = JSON.stringify(Recette.ecrire(F.verifier(F.fermer(ed))), null, 2); lireRecette(); location.hash = 'code'; dire('La recette garde les yeux, la bouche, la peau et la coque. Pas le dessin à main levée.'); };
$('r-texte').value = lire('recette', '');

// ---------- pages ----------
const PAGES = ['accueil', 'galerie', 'creer', 'code', 'editeur', 'humeurs', 'selection', 'collection', 'compte', 'defi', 'profil', 'legal', 'montage'], ANCIENNES = { flasher: 'selection', mokto: 'selection' }, MENU = { editeur: 'creer', humeurs: 'creer', code: 'creer', montage: 'selection' };
function page() {
  const [h, sous] = location.hash.slice(1).split('/'); if (ANCIENNES[h]) return location.replace('#' + ANCIENNES[h]);
  const p = VUES[h] ? 'galerie' : PAGES.includes(h) ? h : 'accueil'; PAGES.forEach(i => $(i).hidden = i !== p); if ($('fiche').open) $('fiche').close(); if ($('oeil').open) $('oeil').close(); if ($('f-coque').open) $('f-coque').close(); if (p !== 'editeur') { fermerEcran(true); $('choix-yeux')?.close(); }
  document.querySelectorAll('nav a, a.moi').forEach(a => a.hash === '#' + (MENU[p] ?? p) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); scrollTo(0, 0); if (p === 'collection') majImport(); if (p === 'montage') vuesMontage(); if (p === 'compte') majOnglets(); if (p === 'defi') ouvrirDefi(); if (p === 'profil') ouvrirProfil(/^[a-z0-9]{8}$/.test(sous) ? sous : 'x'); if (p === 'editeur' && edEnRetard) tout();
  if (p === 'galerie') { filtreG = VUES[h]; $('z-visages').append(...(h === 'communaute' ? [$('z-com'), $('z-base')] : [$('z-base'), $('z-com')])); filtrer(); }
}
addEventListener('hashchange', page); $('z-hloc').append($('z-hmes')); page(); majHum(); majReglages(); majMes(); majSerie(); if (heberge) $('n-compte').hidden = $('z-parle').hidden = true; else $('publier').textContent = 'Proposer à la communauté';
fetch('galerie/base.json').then(r => r.json()).then(l => {
  base = l.map(F.verifier).filter(Boolean); base.forEach(d => { d.ref = d.nom; d.orig = { nom: d.nom, tags: d.tags }; }); filtrer(); chargerRetouches().then(ouvrirLien); montrer(base[0]); vitrine(); vuesMontage(); demarrerH(); chargerDefi().catch(() => {}); lireRecette();
  if (!lire('carte3', null)) { carte = base.slice(0, 4); } majCarte(); { const m = lire('modifie', false); editer(F.verifier(lire('brouillon', null) || {}) || vierge(), lire('ident', null)); ecrire('modifie', m); }
}).catch(() => dire("Les visages de départ n'ont pas pu être chargés. Recharge la page."));
connecter().then(d => { depot = d; }).catch(() => recevoir(null));
}

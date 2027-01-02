// Éditeur de coques : on pose l'écran, l'ESP32, des trous et des coupes sur la pièce. Les calculs sont dans editeur-calcul.js.
{
const $ = i => document.getElementById(i), T = window.THREE, { geo, stl, zip, donner } = Coques, el = (t, o = {}, ...e) => { const n = Object.assign(document.createElement(t), o); n.append(...e); return n; };
const PRETS = [['Jauge et adaptateur', 'Pour essayer un écran à 7 broches, ou l\'ajouter toi-même à une forme.', [['Jauge', 'jauge'], ['Clips', 'clips'], ['Socle à fusionner', 'adaptateur-socle'], ['Réserve à soustraire', 'adaptateur-reserve']]],
  ['Monstre à cornes', 'Le cube qui a servi de premier essai, pour SuperMini.', [['Corps', 'monstre-corps'], ['Dos', 'monstre-dos'], ['Cornes', 'monstre-cornes'], ['Clips', 'clips']]]];
// Tailles en mm. Écran : image et verre (diamètres), l et h (circuit), ep, prof (place derrière, avec les fiches), dessus (si le rond n'est pas tout en haut du circuit). Carte : l, long, ep.
const ECRANS = {
  courant: ['1,28" à 7 broches, 38 × 45,5 (courant)', { image: 32.4, verre: 36, verreEp: 1.5, l: 38, h: 45.5, ep: 1.8, prof: 28 }],
  carre: ['1,28" carré à 8 broches, 36 × 44 (à vérifier avec le kit)', { image: 32.4, verre: 36, verreEp: 1.5, l: 36, h: 44, ep: 1.3, prof: 28, dessus: 3 }],
  waveshare: ['Waveshare 1,28", 37,5 × 40,4', { image: 32.4, verre: 36, verreEp: 1.5, l: 37.5, h: 40.4, ep: 1.8, prof: 28 }],
  tactile: ['Waveshare 1,28" tactile, 38,5 × 39,9', { image: 32.4, verre: 37.5, verreEp: 2, l: 38.5, h: 39.9, ep: 1.8, prof: 28 }],
  adafruit: ['Adafruit 1,28", 36,2 × 42,4', { image: 32.4, verre: 35.6, verreEp: 1.5, l: 36.2, h: 42.4, ep: 1.8, prof: 28 }] };
const CARTES = {
  c3: ['ESP32-C3 SuperMini, 18 × 22,5', { l: 18, long: 22.5, ep: 1 }],
  s3: ['ESP32-S3 Zero ou SuperMini, 18 × 23,5', { l: 18, long: 23.5, ep: 1 }],
  xiao: ['Seeed XIAO (C3, S3), 17,5 × 21', { l: 17.5, long: 21, ep: 1 }],
  devkit: ['ESP32 DevKit 30 broches, 28,5 × 51,5', { l: 28.5, long: 51.5, ep: 1.6 }],
  s3devkit: ['ESP32-S3 DevKitC-1, 28 × 70', { l: 28, long: 70, ep: 1.6 }] };
const MESURES = { ecran: { l: ['Largeur du circuit', 20, 90], h: ['Hauteur, languette comprise', 20, 110], dessus: ['Du haut du circuit au haut du verre', -5, 60], image: ['Diamètre de l\'image', 10, 80], verre: ['Diamètre du verre', 10, 85], verreEp: ['Épaisseur du verre', .5, 5], ep: ['Épaisseur du circuit', .6, 5], prof: ['Place derrière, fiches comprises', 18, 60] }, esp: { l: ['Largeur', 10, 60], long: ['Longueur', 12, 100], ep: ['Épaisseur du circuit', .6, 3] } };
const TYPES = {
  ecran: { nom: 'Écran', reg: { montre: 'auto', enf: 0, trappe: false, tour: 0, raser: false } },
  esp: { nom: 'ESP32', reg: { enf: 0, entree: 'usb', pied: 0, fils: true, tour: 0, raser: false } },
  trou: { nom: 'Trou', reg: { enf: 0, forme: 'cylindre', mode: 'enlever', l: 12, h: 12, p: 10, tour: 0 } },
  coupe: { nom: 'Coupe', reg: { tetons: true } } };
// le dernier élément « 1 » : réglage rangé dans « Plus de réglages »
const REGLAGES = {
  ecran: [['montre', 'Ce que montre cet écran', { auto: 'Image : automatique', gauche: 'Image : l\'œil gauche', droit: 'Image : l\'œil droit', visage: 'Image : le visage entier' }], ['enf', 'Avancer ou enfoncer', -25, 40, .5], ['tour', 'Tourner', -180, 180, 1], ['trappe', 'Trappe derrière, au lieu d\'une coupe', 1], ['raser', 'Raser ce qui dépasse de la pièce', 1]],
  esp: [['entree', 'Ouverture', { usb: 'La prise USB seulement', carte: 'Toute la carte, elle entre par là' }], ['enf', 'Enfoncer, avec un tunnel pour le câble', 0, 150, .5], ['tour', 'Tourner', -180, 180, 1, 1], ['pied', 'Appui dessous', 0, 60, 1, 1], ['fils', 'Creuser le passage des fils', 1], ['raser', 'Raser ce qui dépasse de la pièce', 1]],
  trou: [['mode', 'Effet', { enlever: 'Enlever de la matière', ajouter: 'Ajouter de la matière' }], ['forme', 'Forme', { cylindre: 'Rond', pave: 'Carré', sphere: 'Boule' }], ['l', 'Taille', 1, 150, .5], ['p', 'Profondeur', 1, 200, .5], ['h', 'Hauteur, si différente', 1, 150, .5, 1], ['enf', 'Enfoncer', 0, 60, .5, 1], ['tour', 'Tourner', -180, 180, 1, 1]],
  coupe: [['tetons', 'Tétons, en plus du bloc qui réunit les morceaux']] };
let p = { rot: '', taille: 100, k: 1, vider: { on: true, ep: 2.4, dessous: false }, objets: [] };
const mat0 = { ecran: 'courant', esp: 'c3', perso: { ecran: { ...ECRANS.courant[1] }, esp: { ...CARTES.c3[1] } } }; let choix = mat0; try { const m = JSON.parse(localStorage.getItem('mokto.materiel')); if (m?.perso?.ecran && m.perso.esp && (m.ecran === 'perso' || ECRANS[m.ecran]) && (m.esp === 'perso' || CARTES[m.esp])) choix = { ...m, perso: { ecran: { ...mat0.perso.ecran, ...m.perso.ecran }, esp: { ...mat0.perso.esp, ...m.perso.esp } } }; } catch { /* réglages illisibles */ }
const mat3 = () => ({ ecran: choix.ecran === 'perso' ? choix.perso.ecran : ECRANS[choix.ecran][1], esp: choix.esp === 'perso' ? choix.perso.esp : CARTES[choix.esp][1] });
let couleurs = ['#8a5bd6', '#ee4438'], perso = null, fleches = false;
let nom = 'mokto', dim = [100, 100, 100], pret = false, choisi = null, pose = null, mode = 'fini', resultat = null, suite = 1, passe = [], futur = [], geste = false;
const mille = n => (Math.round(n / 1000) * 1000).toLocaleString(Langue.langue);
const objet = id => p.objets.find(o => o.id === id);
const dire = (t, e) => { $('etat').textContent = t; $('etat').style.color = e ? 'var(--rouge)' : ''; }, aide = t => { $('aide').textContent = t; $('aide').hidden = !t; $('aide').classList.remove('tourne'); }, attendre = t => { aide(t); $('aide').classList.add('tourne'); };

// ---------- calculs, dans leur fil
const fil = new Worker('editeur-calcul.js', { type: 'module' }), attente = new Map(); let num = 0;
fil.onmessage = ({ data: d }) => { if (d.info) return aide(`Gros modèle : ${mille(d.info)} triangles. Je l'allège, ça peut prendre une minute…`); const a = attente.get(d.id); attente.delete(d.id); d.erreur ? a[1](Error(d.erreur)) : a[0](d.r); };
fil.onerror = () => { for (const a of attente.values()) a[1](Error('Le calcul 3D ne démarre pas sur ce navigateur.')); attente.clear(); };
const calcul = (quoi, o = {}, t = []) => new Promise((a, b) => { attente.set(++num, [a, b]); fil.postMessage({ id: num, quoi, ...o }, t); });

// ---------- scène : z en haut, le devant de la pièce vers -y
let visages = [], rendu, scene, cam, lampe, modele, poignee, groupe, pieces, rouge, angle = .5, haut = .25, zoom = 1; const cible = new T.Vector3(), plan = new T.Plane(new T.Vector3(-1, 0, 0), 0);
const coul = c => new T.Color(c).convertSRGBToLinear(), mat = (c, o = {}) => new T.MeshStandardMaterial({ color: coul(c), roughness: .6, side: T.DoubleSide, ...o });
const VIOLETS = ['#8a5bd6', '#7a4bc6', '#a98be6', '#53309a'].map(c => mat(c)), GENRE = { accent: mat('#ee4438'), blanc: mat('#ffffff'), trappe: mat('#b08cf0'), clips: mat('#f4c34c'), tetons: mat('#ee4438') }, verre = mat('#8a5bd6', { transparent: true, opacity: .28, depthWrite: false });
const M2 = { carte: mat('#1f6b45'), noir: mat('#17131f'), metal: mat('#c9ccd4', { metalness: .4 }), or: mat('#e0b040'), enlever: new T.MeshBasicMaterial({ color: 0xee4438, transparent: true, opacity: .35, depthWrite: false, side: T.DoubleSide }), ajouter: new T.MeshBasicMaterial({ color: 0x2f9e5b, transparent: true, opacity: .4, depthWrite: false, side: T.DoubleSide }), plan: new T.MeshBasicMaterial({ color: 0x2f7fe0, transparent: true, opacity: .16, depthWrite: false, side: T.DoubleSide }), bord: new T.MeshBasicMaterial({ color: 0x2f7fe0 }), dehors: new T.MeshBasicMaterial({ color: 0xee4438, transparent: true, opacity: .8, side: T.DoubleSide, depthTest: false }) };
function peindre(c, a) { couleurs = [c, a]; VIOLETS.forEach((m, i) => m.color.copy(coul(c)).multiplyScalar([1, .86, 1.12, .72][i])); GENRE.trappe.color.copy(coul(c)).multiplyScalar(1.12); GENRE.accent.color.copy(coul(a)); verre.color.copy(coul(c)); }
const jeterGeo = g => { g.traverse(o => o.geometry?.dispose()); g.parent?.remove(g); }, vider = g => { for (const o of [...g.children]) jeterGeo(o); };
let prevu = false; const voir = () => { if (!prevu) { prevu = true; requestAnimationFrame(dessiner); } };
const rayon = () => Math.hypot(...dim) / 2;
function dessiner() {
  prevu = false; const c = rendu.domElement, w = c.clientWidth, h = c.clientHeight; if (!w) return; const rap = Math.min(devicePixelRatio || 1, 2); if (c.width !== Math.floor(w * rap) || c.height !== Math.floor(h * rap)) { rendu.setPixelRatio(rap); rendu.setSize(w, h, false); }
  cam.aspect = w / h; const D = rayon() * 1.12 / Math.sin(Math.atan(Math.tan(cam.fov * Math.PI / 360) * Math.min(1, cam.aspect))) / zoom, b = Math.cos(haut);
  cam.position.set(cible.x + Math.sin(angle) * b * D, cible.y - Math.cos(angle) * b * D, cible.z + Math.sin(haut) * D); cam.near = D / 50; cam.far = D * 10; cam.lookAt(cible); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); lampe.position.copy(cam.position).add(new T.Vector3(0, 0, D * .5)); rendu.render(scene, cam);
}
function scene3d() {
  rendu = new T.WebGLRenderer({ canvas: $('vue'), alpha: true, antialias: true }); rendu.outputEncoding = T.sRGBEncoding; scene = new T.Scene(); cam = new T.PerspectiveCamera(28, 1, 1, 5000); cam.up.set(0, 0, 1);
  const ciel = new T.HemisphereLight(0xffffff, 0x9a86b8, .7); ciel.position.set(0, 0, 1); lampe = new T.DirectionalLight(0xffffff, .65); scene.add(ciel, lampe);
  groupe = new T.Group(); pieces = new T.Group(); rouge = new T.Group(); scene.add(groupe, pieces, rouge);
  for (const k of ['visage', 'gauche', 'droit']) { const cv = document.createElement('canvas'), a = new Mokto.Acteur(cv), t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; M2[k] = new T.MeshBasicMaterial({ map: t }); IMAGES[k] = { a, t }; }
  poignee = new T.TransformControls(cam, $('vue')); poignee.setSpace('local'); poignee.setSize(.9); const libres = []; poignee.traverse(o => { if (/^(XY|YZ|XZ|XYZ)$/.test(o.name)) libres.push(o); }); for (const o of libres) o.parent.remove(o); scene.add(poignee); poignee.addEventListener('change', voir);
  poignee.addEventListener('dragging-changed', e => { if (e.value) { memo(); geste = true; montrer(); } else { geste = false; relire(choisi); recalculer(); } }); poignee.addEventListener('objectChange', () => relire(choisi));
  souris(); new ResizeObserver(voir).observe($('vue'));
}

// ---------- ce que montrent les écrans : un visage, ou un œil par écran
const IMAGES = {}, VIDE = new Uint8Array(240 * 240); let vus = '', yeux = [];
const oeilSeul = (v, cote) => Mokto.vue(v, cote);      // comme la carte avec deux écrans : l'œil agrandi, seul sur fond noir
const nEcrans = () => p.objets.filter(o => o.type === 'ecran').length, genre = () => p.montre?.genre ?? (nEcrans() > 1 ? 'yeux' : 'visage');      // sans choix : deux écrans, donc deux yeux
const source = () => yeux.find(y => y.cle === p.montre?.cle && (genre() === 'yeux' || !y.seuls)) ?? yeux.find(y => !y.seuls);
function imageDe(o) {                                           // le côté est celui vu de face
  if (o.montre && o.montre !== 'auto') return o.montre; if (genre() === 'visage') return 'visage';
  const l = p.objets.filter(q => q.type === 'ecran'), m = l.reduce((a, q) => a + q.pos[0], 0) / l.length; return l.length > 1 && (o.pos[0] > m + .01 || Math.abs(o.pos[0] - m) <= .01 && l.indexOf(o) % 2) ? 'droit' : 'gauche';
}
function majImages() {
  const s = source(), g = genre(); if (!s) return; const h = p.montre?.h ?? -1, c = s.cle + '|' + h;
  if (c !== vus) { vus = c; for (const [k, cote] of [['visage', 0], ['gauche', -1], ['droit', 1]]) { const { a, t } = IMAGES[k]; a.charger(cote ? oeilSeul(s.d, cote) : s.d); a.figer(h >= 0 ? h : cote ? 0 : 1); t.needsUpdate = true; } }
  document.querySelectorAll('[data-genre]').forEach(b => b.setAttribute('aria-pressed', b.dataset.genre === g)); $('humeur').value = h;
  if ($('images').dataset.genre !== g) { $('images').dataset.genre = g; $('images').replaceChildren(...yeux.filter(y => g === 'yeux' || !y.seuls).map(y => { const cv = document.createElement('canvas'), a = new Mokto.Acteur(cv), b = el('button', { title: y.nom, onclick: () => montrerImage({ genre: genre(), cle: y.cle }) }, el('span', { className: 'oeil' }, cv), el('span', { textContent: y.nom })); a.charger(g === 'yeux' ? oeilSeul(y.d, -1) : y.d); a.figer(g === 'yeux' ? 0 : 1); b.dataset.cle = y.cle; b.dataset.mots = y.nom; return b; })); trier('images'); }
  $('images').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.cle === s.cle));
  $('t-images').textContent = g === 'visage' ? 'Chaque écran montre le visage entier.' : nEcrans() > 1 ? 'Un œil par écran, gauche et droite comme sur la vue de face.' : 'Un seul œil, en grand. Ajoute un deuxième écran pour faire la paire.';
}
function montrerImage(o) { memo(); p.montre = { ...p.montre, ...o }; tout(); }
const uni = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
function trier(id) {                                            // le champ de recherche au-dessus d'une grille
  const m = uni($('ch-' + id).value).split(/\s+/).filter(Boolean); let n = 0; for (const b of $(id).children) { b.hidden = !m.every(w => uni(b.dataset.mots).includes(w)); n += !b.hidden; } const v = $('v-' + id); if (v) v.hidden = n > 0 || !m.length;
}
function listerYeux() {                                         // les yeux des personnages, ceux de base, et ceux gardés dans « Mes yeux »
  const v0 = visages.find(v => v.d?.yeux.length === 2)?.d, vs = visages.filter(v => v.d).map(v => ({ cle: 'v:' + v.nom, nom: v.nom, d: v.d })); let mes = []; try { mes = JSON.parse(localStorage.getItem('mokto.mes-yeux') ?? '[]'); } catch { /* illisible */ }
  const faire = (cle, nom, m) => { const M = m && Mokto.modeleOeil(m, '#3b2566', -1); if (!M) return null; const peau = '#' + M.eyes.fond.map(x => x.toString(16).padStart(2, '0')).join(''); return { cle, nom, seuls: true, d: { ...v0, pal: [peau, ...v0.pal.slice(1)], fond: VIDE, devant: VIDE, bouche: null, grain: 1, yeux: v0.yeux.map(o => ({ ...o, modele: m })) } }; };
  yeux = v0 ? [...(Array.isArray(mes) ? mes : []).map((x, i) => faire('m:' + i, String(x?.nom ?? 'Mes yeux').slice(0, 24), Mokto.lireModele(x))), ...Mokto.TEMPLATES.map(t => faire('t:' + t.nom, t.nom, { tpl: t.nom, reglages: {} }))].filter(Boolean).concat(vs) : vs;
  $('humeur').replaceChildren(el('option', { value: -1, textContent: 'Humeur : au repos' }), ...Mokto.HUMEURS.map((h, i) => el('option', { value: i, textContent: 'Humeur : ' + (h.nom ?? i) })));
}

// ---------- à quoi ressemble chaque objet
const boite = (l, pr, h, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(new T.BoxGeometry(l, pr, h), m); o.position.set(x, y, z); return o; };
function visuel(o) {
  const g = new T.Group(); if (o.type !== 'coupe') g.position.y = o.enf;
  const m = mat3(); g.rotation.y = (o.tour || 0) * Math.PI / 180;
  if (o.type === 'ecran') { const E = m.ecran, av = 2 + E.verreEp, cz = E.dessus == null ? E.l / 2 : E.dessus + E.verre / 2, d = new T.Mesh(new T.CircleGeometry(E.image / 2, 48), M2[imageDe(o)]), v = new T.Mesh(new T.CylinderGeometry(E.verre / 2, E.verre / 2, E.verreEp, 48), M2.noir), c = new T.Mesh(new T.CylinderGeometry(E.verre / 2, E.verre / 2, E.ep, 48), M2.carte), bas = E.h - cz, hz = cz > E.verre / 2 + 2 ? cz : 0; d.rotation.x = Math.PI / 2; d.position.y = 1.9; v.position.y = 2.05 + E.verreEp / 2; c.position.y = av + E.ep / 2; g.add(d, v, c, boite(hz ? E.l : E.l * .62, E.ep, bas + hz, M2.carte, 0, av + E.ep / 2, (hz - bas) / 2), boite(18, 9, 2.6, M2.noir, 0, av + E.ep + 4.5, 3 - bas)); }
  if (o.type === 'esp') { const B = m.esp, dy = o.entree === 'usb' ? 1.9 : .7, y = dy + B.long / 2; g.add(boite(B.l, B.long, B.ep, M2.carte, 0, y, 1.6 + B.ep / 2), boite(9, 7.4, 3.2, M2.metal, 0, dy + 2.8, 0), ...[-1, 1].map(s => boite(2.5, B.long - 2, 9, M2.noir, s * (B.l / 2 - 1.4), y, 6.4))); }
  if (o.type === 'trou') {
    const m = M2[o.mode], plus = o.mode === 'ajouter', y0 = plus ? -o.p : -2 - o.enf, y1 = plus ? 2 : o.p; let q; if (o.forme === 'sphere') { q = new T.Mesh(new T.SphereGeometry(.5, 40, 24), m); q.scale.set(o.l, o.p, o.h); } else { q = new T.Mesh(o.forme === 'pave' ? new T.BoxGeometry(1, 1, 1) : new T.CylinderGeometry(.5, .5, 1, 48), m); q.scale.set(o.l, y1 - y0, o.h); q.position.y = (y0 + y1) / 2; } g.add(q);
  }
  if (o.type === 'coupe') { const t = Math.max(...dim) * 1.12, e = t / 130, q = new T.Mesh(new T.PlaneGeometry(t, t), M2.plan); q.userData.fond = true; g.add(q); for (const s of [-1, 1]) g.add(boite(t, e, e, M2.bord, 0, s * t / 2, 0), boite(e, t, e, M2.bord, s * t / 2, 0, 0)); }
  return g;
}
const noeud = id => groupe.children.find(n => n.userData.id === id);
function refaireObjets() { vider(groupe); for (const o of p.objets) { const n = new T.Group(); n.userData.id = o.id; n.position.fromArray(o.pos); n.quaternion.fromArray(o.q); n.add(visuel(o)); groupe.add(n); } }
function relire(id) { const n = noeud(id), o = objet(id); if (n && o) { if (o.type === 'coupe') o.suit = false; o.pos = n.position.toArray(); o.q = [n.quaternion.x, n.quaternion.y, n.quaternion.z, n.quaternion.w]; } }
const matrice = o => { const n = new T.Matrix4().compose(new T.Vector3(...o.pos), new T.Quaternion(...o.q), new T.Vector3(1, 1, 1)); if (o.type !== 'coupe') n.multiply(new T.Matrix4().makeTranslation(0, o.enf, 0)).multiply(new T.Matrix4().makeRotationY((o.tour || 0) * Math.PI / 180)); return n.elements.slice(); };

function montrer() {
  const fini = !!resultat && !geste && !pose; pieces.visible = fini; if (modele) { modele.visible = !fini; modele.material = geste ? verre : VIOLETS[0]; }
  const tr = false, cl = mode === 'coupe' ? [plan] : null; plan.constant = -dim[0] / 2 + dim[0] * $('tranche').value / 100;
  for (const m of [...VIOLETS, GENRE.trappe]) { m.transparent = tr; m.opacity = tr ? .3 : 1; m.depthWrite = !tr; } for (const m of [...VIOLETS, ...Object.values(GENRE)]) m.clippingPlanes = cl; for (const m of [...VIOLETS, ...Object.values(GENRE)]) m.needsUpdate = true; rendu.localClippingEnabled = !!cl;
  for (const m of [...VIOLETS, ...Object.values(GENRE)]) m.side = cl ? T.FrontSide : T.DoubleSide; for (const m of pieces.children) { const f = m.children[0]; f.visible = !!cl; f.material.clippingPlanes = cl; }      // en coupe, l'envers des parois est peint d'une couleur unie : la matière paraît pleine
  const k = $('eclate').value / 100 * Math.max(...dim) * .9; for (const m of pieces.children) { const c = m.userData.dir; m.position.set(c[0] * k, c[1] * k, c[2] * k); }
  for (const n of groupe.children) { const o = objet(n.userData.id); n.visible = o.id === choisi && o.type !== 'ecran' && o.type !== 'esp' || !(cl && o.type !== 'coupe' && o.pos[0] > plan.constant + 1) && (o.type === 'ecran' || o.type === 'esp' || o.type === 'coupe' && !fini); }
  rouge.visible = fini && k < 1; $('z-tranche').hidden = mode !== 'coupe'; $('z-eclate').hidden = pieces.children.length < 2;
  $('dedans').setAttribute('aria-pressed', mode === 'coupe'); document.querySelectorAll('[data-pose]').forEach(b => { b.setAttribute('aria-pressed', b.dataset.pose === pose); b.disabled = !pret; }); $('vue').classList.toggle('pose', !!pose); $('annuler').disabled = !passe.length; $('refaire').disabled = !futur.length; voir();
}

// ---------- recalcul : toujours le dernier état, jamais deux à la fois
let occupe = false, encore = false, tour = 0;
async function recalculer() {
  if (!pret) return; suivre(); montrer(); if (occupe) { encore = true; return; } occupe = true; const t = tour; attendre('Je calcule…');
  try {
    const r = await calcul('calculer', { p: { rot: p.rot, taille: p.taille, k: p.k, mat: mat3(), vider: p.vider, objets: p.objets.map(o => ({ ...o, m: matrice(o) })) } }); if (t !== tour) return;
    resultat = r; vider(pieces); vider(rouge); let nc = 0; const centre = [0, 0, dim[2] / 2], plusieurs = r.pieces.filter(q => q.genre === 'corps').length > 1;
    for (const q of r.pieces) { const m = new T.Mesh(geo(q.vue), q.genre === 'accent' ? GENRE[q.coul] : GENRE[q.genre] ?? VIOLETS[nc++ % 4]); m.userData.dir = q.nom === 'Devant' ? [0, -1, 0] : q.nom === 'Derrière' ? [0, 1, 0] : q.genre === 'clips' || q.genre === 'tetons' ? [0, 0, 0] : q.genre === 'corps' ? plusieurs ? q.centre.map((x, i) => (x - centre[i]) / Math.max(...dim) * 1.6) : [0, 0, 0] : ecarter(q, centre); const f = new T.Mesh(m.geometry, new T.MeshBasicMaterial({ color: m.material.color.clone().multiplyScalar(.45), side: T.BackSide })); f.visible = false; m.add(f); pieces.add(m); }
    for (const m of r.dehors) { const q = new T.Mesh(geo(m), M2.dehors); q.renderOrder = 5; rouge.add(q); }
    $('alertes').replaceChildren(...r.alertes.map(a => el('li', { textContent: a }))); $('juste2').hidden = !r.petit; $('coupe2').hidden = !r.acces; $('liens').replaceChildren(...r.pieces.map(q => el('button', { textContent: q.nom, title: `Environ ${Math.max(1, Math.round(q.poids))} g`, onclick: () => donner(new Blob([stl(q.stl)]), fichier(q)) }))); $('zip').disabled = false; $('total').textContent = `${r.pieces.length} pièces, environ ${Math.round(r.pieces.reduce((a, q) => a + q.poids, 0))} g de filament avec 15 % de remplissage. Support conseillé à l'intérieur.` + p.objets.filter(o => o.type === 'esp' && o.entree === 'usb' && o.enf > 12).map(o => ` La prise USB est à ${cm(o.enf)} du bord : fais entrer le câble par le tunnel et branche-le avant de fermer.`).join('') + (r.pieces.some(q => q.libre) ? ` À ne pas coller au corps, pour pouvoir rouvrir : ${r.pieces.filter(q => q.libre).map(q => q.nom).join(', ')}.` : '') + (r.pieces.some(q => q.devant) ? ` À coller sur le devant seulement : ${r.pieces.filter(q => q.devant).map(q => q.nom).join(', ')}.` : '') + (r.pieces.some(q => q.nom === 'Épingles des cornes') ? ' Les cornes se clipsent : enfonce-les, puis pousse l\'épingle dans leur pied, par l\'intérieur, avant le bloc.' : ''); aide(pose ? CONSIGNE[pose] : '');
  } catch (x) { if (t === tour) { resultat = null; $('juste2').hidden = $('coupe2').hidden = true; vider(pieces); $('liens').replaceChildren(); $('zip').disabled = true; $('alertes').replaceChildren(el('li', { textContent: x.message })); aide(''); } }
  finally { occupe = false; montrer(); if (encore) { encore = false; recalculer(); } }
}
const ecarter = (q, c) => { const d = q.centre.map((x, i) => x - c[i]), n = Math.hypot(...d) || 1; return d.map(x => x / n * (q.genre === 'trappe' ? .7 : 1.1)); };
const fichier = q => `${nom}-${q.nom.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w]+/g, '-').toLowerCase()}.stl`.replace(/-+/g, '-');

// ---------- annuler
const etat = () => JSON.stringify(p); let dernierMemo = '', heure = 0;
function memo(cle = '') { const n = Date.now(); if (cle && cle === dernierMemo && n - heure < 1500) { heure = n; return; } dernierMemo = cle; heure = n; passe.push(etat()); if (passe.length > 80) passe.shift(); futur = []; }
async function remettre(de, vers) { if (!de.length || !pret) return; vers.push(etat()); const avant = p; p = JSON.parse(de.pop()); dernierMemo = ''; pose = null; if (!objet(choisi)) choisi = null; if (avant.rot !== p.rot || avant.taille !== p.taille || avant.k !== p.k) await reformer(); tout(); recalculer(); }

// ---------- poser et déplacer sur la surface
const CONSIGNE = { ecran: 'Clique sur la pièce, là où l\'écran doit regarder.', esp: 'Clique sur la pièce, là où la prise USB doit sortir.', trou: 'Clique sur la pièce, là où tu veux percer.' };
const lancer = new T.Raycaster(), viser = e => { const r = $('vue').getBoundingClientRect(); lancer.setFromCamera({ x: (e.clientX - r.left) / r.width * 2 - 1, y: 1 - (e.clientY - r.top) / r.height * 2 }, cam); };
function surface() { if (!modele) return null; const h = lancer.intersectObject(modele)[0]; if (!h) return null; const n = h.face.normal.clone(); if (n.dot(lancer.ray.direction) > 0) n.negate(); return { pt: h.point, n }; }
function orienter(n) { const y = n.clone().negate(), z = new T.Vector3(0, 0, 1); if (Math.abs(n.z) > .95) z.set(0, n.z > 0 ? 1 : -1, 0); z.addScaledVector(y, -z.dot(y)).normalize(); const x = new T.Vector3().crossVectors(y, z); return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)); }
function sur(o, s) { o.pos = s.pt.toArray(); const q = orienter(s.n); o.q = [q.x, q.y, q.z, q.w]; const n = noeud(o.id); if (n) { n.position.copy(s.pt); n.quaternion.copy(q); } }
async function ajuster(o, tourner) {                            // tourner : aussi l'orientation, droite si la surface l'est à peu près, et la même que l'autre écran
  if (o.type !== 'ecran' && o.type !== 'esp') return; const q = (quoi, m) => calcul(quoi, { p: { rot: p.rot, taille: p.taille, k: p.k, mat: mat3(), type: o.type, m } }), m0 = () => { const e = o.enf; o.enf = 0; const m = matrice(o); o.enf = e; return m; };
  try {
    if (tourner) { const { n } = await q('sens', m0()); if (n) { const v = new T.Vector3(...n), pareils = p.objets.filter(a => a !== o && a.type === o.type).map(a => new T.Vector3(0, -1, 0).applyQuaternion(new T.Quaternion(...a.q))), axes = [[0, -1, 0], [0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]].map(a => new T.Vector3(...a)); o.q = q0([...pareils, ...axes].find(a => a.dot(v) > .87) ?? v); } }
    o.enf = (await q('enfoncer', m0())).enf;
  } catch { /* on garde la valeur */ } refaireObjets(); accrocher();
}
// la coupe posée par Mokto suit l'écran : c'est là que le bloc emboîte les deux moitiés. Déplacée à la main, elle ne suit plus.
const seuls = () => { const E = p.objets.filter(o => o.type === 'ecran'), c = p.objets.filter(o => o.type === 'coupe'); return E.length === 1 && c.length === 1 && c[0].suit ? [E[0], c[0]] : null; };
function suivre() {                                             // plusieurs écrans : derrière le plus enfoncé, à leur inclinaison moyenne
  const E = p.objets.filter(o => o.type === 'ecran'), l = p.objets.filter(o => o.type === 'coupe'), c = l[0]; if (!E.length || l.length !== 1 || !c.suit) return;
  const e = mat3().ecran, y = E.map(o => new T.Vector3(0, 1, 0).applyQuaternion(new T.Quaternion(...o.q))), n = y.reduce((a, v) => a.add(v), new T.Vector3()); if (n.length() < .5 * E.length) return; n.normalize();
  const loin = E.map((o, i) => { const pt = new T.Vector3(...o.pos).addScaledVector(y[i], o.enf + e.verreEp + e.ep + 7), k = Math.min(1, y[i].dot(n)); return [pt, pt.dot(n) + (k > .9998 ? 0 : e.h * .6 * Math.sqrt(1 - k * k))]; }), d = Math.max(...loin.map(x => x[1]));
  const m = loin.reduce((a, x) => a.add(x[0]), new T.Vector3()).divideScalar(E.length), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), n); c.pos = m.addScaledVector(n, d - m.dot(n)).toArray(); c.q = [q.x, q.y, q.z, q.w]; const g = noeud(c.id); if (g) { g.position.fromArray(c.pos); g.quaternion.fromArray(c.q); }
}
// la carte posée par Mokto dans un modèle reste juste derrière les écrans ; déplacée à la main, elle n'y revient plus
async function ranger(force) {
  const B = p.objets.filter(o => o.type === 'esp'), E = p.objets.filter(o => o.type === 'ecran'); if (B.length !== 1 || !E.length || !(B[0].suit || force)) return true; const o = B[0];
  const n = E.reduce((a, e) => a.add(new T.Vector3(0, 1, 0).applyQuaternion(new T.Quaternion(...e.q))), new T.Vector3()); if (n.length() < .5 * E.length) return false; const q = q0(n.normalize());
  const r = await calcul('ranger', { p: { rot: p.rot, taille: p.taille, k: p.k, mat: mat3(), m: matrice({ ...o, pos: [0, 0, 0], q, enf: 0, tour: 0 }), ecrans: E.map(matrice) } }); if (!r.pos) return false; Object.assign(o, { pos: r.pos, enf: r.enf, q, tour: 0, entree: 'usb', suit: true }); return true;
}
function nouveau(type, o = {}) { const n = p.objets.filter(q => q.type === type).length + 1; return { id: suite++, type, nom: TYPES[type].nom + (n > 1 ? ' ' + n : ''), pos: [0, 0, 0], q: [0, 0, 0, 1], ...TYPES[type].reg, ...o }; }
async function poserIci(type, s) { memo(); const o = nouveau(type); p.objets.push(o); if (s) sur(o, s); pose = null; choisi = o.id; aide(''); tout(); await ajuster(o, true); if (type === 'ecran') await ranger(); tout(); recalculer(); }
function choisir(id) { choisi = id; tout(); }
let gizmo = 'translate'; function accrocher() { const o3 = objet(choisi), n = choisi && noeud(choisi); if (n && !pose && (fleches || o3?.type === 'coupe')) { poignee.setMode(gizmo); poignee.attach(n); } else poignee.detach(); voir(); }

function souris() {
  const c = $('vue'), P = new Map(); let d0 = 0, m0 = null, pris = null, bouge = 0, debut = null, attrape = null;
  const pan = (dx, dy) => { const D = cam.position.distanceTo(cible) * 2 * Math.tan(cam.fov * Math.PI / 360) / c.clientHeight, x = new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), y = new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 1); cible.addScaledVector(x, -dx * D).addScaledVector(y, dy * D); };
  const objetVise = () => { for (const h of lancer.intersectObject(groupe, true)) { if (h.object.userData.fond) continue; let n = h.object; while (n && n.userData.id === undefined) n = n.parent; if (n?.visible) return { id: n.userData.id, d: h.distance }; } return null; };
  // Pris par le milieu, l'objet glisse sur la surface ; pris au bout d'une flèche, il se déplace tout droit.
  c.parentElement.addEventListener('pointerdown', e => { if (e.target !== c) return; poignee.enabled = true; const n = choisi && noeud(choisi); if (!n) return; if (pose) { poignee.enabled = false; return; } if (gizmo !== 'translate') return; const r = c.getBoundingClientRect(), v = n.position.clone().project(cam); if (Math.hypot((v.x + 1) / 2 * r.width - e.clientX + r.left, (1 - v.y) / 2 * r.height - e.clientY + r.top) < 32) poignee.enabled = false; }, true);
  c.addEventListener('contextmenu', e => e.preventDefault());
  c.addEventListener('pointerdown', e => {
    c.focus({ preventScroll: true }); if (poignee.dragging) return; try { c.setPointerCapture(e.pointerId); } catch { /* pointeur déjà parti */ } P.set(e.pointerId, [e.clientX, e.clientY]); d0 = 0; m0 = null; bouge = 0; debut = [e.clientX, e.clientY]; pris = attrape = null; if (P.size > 1 || pose || e.button || e.shiftKey) return;
    viser(e); const v = objetVise(); if (v) { const s = pieces.visible && mode !== 'coupe' ? lancer.intersectObjects(pieces.children.filter(m => m.visible))[0] : null; if (v.id === choisi || mode !== 'fini' || !s || v.d < s.distance + 8) attrape = v.id; }
  });
  c.addEventListener('pointermove', e => {
    if (poignee.dragging) return; const o = P.get(e.pointerId); if (!o) return; const dx = e.clientX - o[0], dy = e.clientY - o[1]; P.set(e.pointerId, [e.clientX, e.clientY]); if (debut) bouge = Math.max(bouge, Math.hypot(e.clientX - debut[0], e.clientY - debut[1]));
    if (P.size === 2) { const [u, v] = [...P.values()], d = Math.hypot(u[0] - v[0], u[1] - v[1]), m = [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2]; if (d0) zoom = Math.max(.3, Math.min(12, zoom * d / d0)); if (m0) pan(m[0] - m0[0], m[1] - m0[1]); d0 = d; m0 = m; return voir(); }
    if (bouge < 5) return;
    if (attrape && !pris) { pris = attrape; choisi = pris; memo(); geste = true; tout(); }
    if (pris) {
      const q = objet(pris), n = noeud(pris); viser(e); if (q.type === 'coupe') { const a = new T.Vector3(0, 0, 1).applyQuaternion(n.quaternion), b = n.position.clone().project(cam), f = n.position.clone().add(a).project(cam), vx = (f.x - b.x) * c.clientWidth / 2, vy = (b.y - f.y) * c.clientHeight / 2, k = vx * vx + vy * vy; if (k > .01) n.position.addScaledVector(a, (dx * vx + dy * vy) / k); relire(pris); } else { const s = surface(); if (s) sur(q, s); } return voir();
    }
    if (e.buttons & 6 || e.shiftKey) pan(dx, dy); else { angle -= dx * .008; haut = Math.max(-1.5, Math.min(1.5, haut + dy * .008)); } voir();
  });
  const fin = async e => {
    if (!P.delete(e.pointerId)) return; d0 = 0; m0 = null; if (P.size) return;
    if (pris) { const q = objet(pris); pris = attrape = null; geste = false; if (q) { if (q.type === 'esp') q.suit = false; await ajuster(q, true); if (q.type === 'ecran') await ranger(); tout(); recalculer(); } return; }
    if (e.type === 'pointercancel' || bouge >= 5 || e.button) { attrape = null; return; }
    viser(e); if (pose) { const s = surface(); if (s) poserIci(pose, s); else aide('Raté : clique sur la pièce.'); } else if (attrape || choisi) choisir(attrape); attrape = null;
  };
  c.addEventListener('pointerup', fin); c.addEventListener('pointercancel', fin);
  c.addEventListener('wheel', e => { e.preventDefault(); zoom = Math.max(.3, Math.min(12, zoom * Math.exp(-e.deltaY * .0012))); voir(); }, { passive: false });
  c.addEventListener('keydown', e => { const k = { ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, .12], ArrowDown: [0, -.12] }[e.key]; if (k) { e.preventDefault(); angle += k[0]; haut = Math.max(-1.5, Math.min(1.5, haut + k[1])); voir(); } if ((e.key === 'Delete' || e.key === 'Backspace') && choisi) { e.preventDefault(); enlever(choisi); } });
}

// ---------- panneaux
function enlever(id) { memo(); p.objets = p.objets.filter(o => o.id !== id); if (choisi === id) choisi = null; tout(); recalculer(); }
function miroir(o) { memo(); const c = { ...nouveau(o.type), ...JSON.parse(JSON.stringify({ ...o, id: undefined, nom: undefined })) }, n = nouveau(o.type); c.id = n.id; c.nom = n.nom; c.suit = false; c.montre = { gauche: 'droit', droit: 'gauche' }[o.montre] ?? o.montre; c.pos[0] *= -1; c.q = [o.q[0], -o.q[1], -o.q[2], o.q[3]]; if (c.tour) c.tour *= -1; if (o.type === 'coupe') c.pos[2] += 15; else if (Math.abs(o.pos[0]) < 3) { const d = o.type === 'ecran' ? mat3().ecran.l / 2 + 6 : o.type === 'esp' ? 16 : o.l / 2 + 2, x = new T.Vector3(1, 0, 0).applyQuaternion(new T.Quaternion(...o.q)); o.pos = o.pos.map((v, i) => v - x.getComponent(i) * d); c.pos = c.pos.map((v, i) => v + x.getComponent(i) * d); } p.objets.push(c); choisi = c.id; tout(); ranger().catch(() => {}).then(() => { tout(); recalculer(); }); }
function droit(o) { memo(); if (o.type === 'coupe') o.suit = false; const q = new T.Quaternion(...o.q), arr = v => { const a = v.toArray(), i = a.map(Math.abs).indexOf(Math.max(...a.map(Math.abs))); return new T.Vector3(...a.map((x, k) => k === i ? Math.sign(x) : 0)); }; if (o.type === 'coupe') { const z = arr(new T.Vector3(0, 0, 1).applyQuaternion(q)); q.setFromUnitVectors(new T.Vector3(0, 0, 1), z); } else q.copy(orienter(arr(new T.Vector3(0, 1, 0).applyQuaternion(q)).negate())); o.q = [q.x, q.y, q.z, q.w]; ajuster(o).then(() => { tout(); recalculer(); }); }
function panneau() {
  const o = objet(choisi), z = $('p-objet'); z.hidden = !o; if (!o) return z.replaceChildren(); const L = [], plus = [];
  for (const [k, t, a, b, s, r] of REGLAGES[o.type]) {
    const change = v => { memo(o.id + k); if (k === 'l' && o.h === o.l) o.h = v; o[k] = v; refaireObjets(); accrocher(); }, id = 'o-' + k, unit = k === 'tour' ? '°' : ' mm', ou = (typeof a !== 'object' && a === 1 && b === undefined) || r ? plus : L;
    if (b === undefined && typeof a !== 'object') { const c = el('input', { type: 'checkbox', checked: o[k], onchange: e => { change(e.target.checked); recalculer(); } }); ou.push(el('label', { className: 'l case' }, c, el('span', { textContent: t }))); }
    else if (typeof a === 'object') { const c = el('select', { onchange: e => { change(e.target.value); recalculer(); } }, ...Object.entries(a).map(([v, n]) => el('option', { value: v, textContent: n, selected: o[k] === v }))); c.setAttribute('aria-label', t); ou.push(c); }
    else { const v = el('b', { textContent: String(o[k]).replace('.', ',') + unit }), c = el('input', { type: 'range', id, min: a, max: b, step: s }); c.value = o[k]; c.oninput = () => { geste = true; change(+c.value); v.textContent = c.value.replace('.', ',') + unit; montrer(); }; c.onchange = () => { geste = false; recalculer(); }; const l = el('label', { className: 'r' }, el('span', { textContent: t }), v, c); l.htmlFor = id; ou.push(l); }
  }
  const bouton = (t, f, actif) => { const b = el('button', { textContent: t, onclick: f }); if (actif !== undefined) b.setAttribute('aria-pressed', actif); return b; };
  if (o.type === 'coupe') L.push(el('div', { className: 'l' }, ...[['translate', 'Déplacer'], ['rotate', 'Incliner']].map(([k, t]) => bouton(t, () => { gizmo = k; tout(); }, gizmo === k)), bouton('Remettre droit', () => droit(o))));
  else plus.push(el('div', { className: 'l' }, ...[['translate', 'Flèches'], ['rotate', 'Incliner']].map(([k, t]) => bouton(t, () => { fleches = !(fleches && gizmo === k); gizmo = k; tout(); }, fleches && gizmo === k)), bouton('Remettre droit', () => droit(o))));
  if (o.type === 'esp' && !o.suit && nEcrans()) L.push(bouton('Rapprocher des écrans', async () => { memo(); attendre('Je range la carte…'); const ok = await ranger(true).catch(() => false); aide(''); if (!ok) { passe.pop(); dire('Pas assez de place derrière les écrans pour la carte.', true); } tout(); recalculer(); }));
  if (plus.length) { const d = el('details', { open: ouvertPlus }, el('summary', { textContent: 'Plus de réglages' }), el('div', { className: 'pile' }, ...plus)); d.ontoggle = () => { ouvertPlus = d.open; }; L.push(d); }
  L.push(el('div', { className: 'l' }, bouton(o.type === 'coupe' ? 'Dupliquer' : 'Copie en miroir', () => miroir(o)), bouton('Enlever', () => enlever(o.id)))); z.replaceChildren(el('h3', { textContent: o.nom }), ...L);
}
let ouvertPlus = false;
function tout() {
  majImages();
  refaireObjets(); panneau(); accrocher();
  $('objets').replaceChildren(...(p.objets.length ? p.objets.map(o => { const b = el('button', { textContent: o.nom, onclick: () => choisir(o.id === choisi ? null : o.id) }); b.setAttribute('aria-pressed', o.id === choisi); return el('div', { className: 'ligne' }, b, (() => { const x = el('button', { textContent: '✕', onclick: () => enlever(o.id) }); x.setAttribute('aria-label', 'Enlever ' + o.nom); return x; })()); }) : [el('p', { className: 'petit', textContent: 'Rien pour l\'instant. Ajoute un écran avec les boutons en haut de la vue.' })]));
  $('taille').value = Math.round(Math.max(...dim) * 10) / 10; $('z-marge').hidden = !perso; $('dim').textContent = dim.map(x => Math.round(x)).join(' × ') + ' mm'; $('juste').disabled = !pret || !p.objets.some(o => o.type === 'ecran' || o.type === 'esp'); document.querySelectorAll('[data-creux]').forEach(b => b.setAttribute('aria-pressed', !!+b.dataset.creux === p.vider.on)); $('z-vider').style.display = p.vider.on ? 'grid' : 'none'; $('ep').value = p.vider.ep; $('v-ep').textContent = String(p.vider.ep).replace('.', ',') + ' mm'; $('dessous').checked = p.vider.dessous; montrer();
}

// ---------- le modèle
async function reformer() { const r = await calcul('forme', { p: { rot: p.rot, taille: p.taille, k: p.k } }); if (modele) jeterGeo(modele); modele = new T.Mesh(geo(r.modele), verre); scene.add(modele); dim = r.dim; cible.set(0, 0, dim[2] / 2); resultat = null; }
function vierge() { tour++; pret = false; resultat = null; vider(pieces); vider(rouge); pose = choisi = null; fleches = false; p = { rot: '', taille: 100, k: 1, vider: { on: true, ep: 2.4, dessous: false }, objets: [], montre: p.montre }; passe = []; futur = []; $('alertes').replaceChildren(); $('juste2').hidden = $('coupe2').hidden = true; $('liens').replaceChildren(); $('total').textContent = ''; $('zip').disabled = true; $('eclate').value = 0; angle = .5; haut = .22; zoom = 1; return tour; }
const q0 = v => { const q = orienter(v); return [q.x, q.y, q.z, q.w]; };
let marge = 3; let mini = 0; async function equiper(z) {                                     // Mokto place tout : écran devant, ESP32 derrière, une coupe entre les deux, à la bonne taille
  const t = tour, r = await calcul('equiper', { p: { rot: p.rot, taille: p.taille, k: p.k, mat: mat3(), z, marge, yeux: z ? ecartYeux * p.taille : 0 } }); if (t !== tour || !r.s) { mini = r.mini; return false; }
  const garde = p.objets.filter(o => o.type === 'trou').map(o => ({ ...o, pos: o.pos.map(x => x * r.s) })); if (r.s !== 1 || r.k !== p.k) { p.taille *= r.s; p.k = r.k; await reformer(); if (t !== tour) return false; } p.objets = garde;
  for (const e of r.ecrans ?? [r.ecran]) p.objets.push(nouveau('ecran', { pos: e.pos, enf: e.enf, q: q0(new T.Vector3(0, -1, 0)) })); p.objets.push(nouveau('esp', { pos: r.esp.pos, enf: r.esp.enf, pied: r.esp.pied ?? 0, q: q0(new T.Vector3(0, 1, 0)) }));
  p.objets.push(nouveau('coupe', { suit: true, tetons: Math.max(...dim) > 130 })); suivre(); p.vider.on = !!z; if (!z) { const b = p.objets.find(o => o.type === 'esp'); b.suit = true; await ranger(); if (t !== tour) return false; } return r;
}
const cm = x => Math.round(x) + ' mm';
async function charger(buf, n) {
  const t = vierge(); choisirPerso(null); hauteurEcran = 0; peindre('#8a5bd6', '#ee4438'); attendre('J\'ouvre ton modèle…'); tout();
  nom = n.replace(/\.\w+$/, '').normalize('NFD').replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'mokto';
  try {
    const r = await calcul('lire', { buf, nom: n }, [buf]); if (t !== tour) return; let x = r.taille; const drole = x < 15 || x > 1000; if (drole) x = 100; p.taille = x; if (/\.obj$/i.test(n)) p.rot = 'x'; await reformer(); if (t !== tour) return; pret = true; const avant = etat();
    attendre('Je place l\'écran et l\'ESP32…'); const e = await equiper(); if (t !== tour) return; if (e) passe.push(avant); else p.vider.on = false;
    dire((e ? e.s > 1.02 ? `Agrandi de ${cm(x)} à ${cm(p.taille)} pour que l'écran et l'ESP32 rentrent. ` : 'L\'écran et l\'ESP32 rentrent, à la taille du fichier. ' : `Pour tout cacher dans cette forme, il faudrait l'imprimer à plus de ${cm(mini)}. Je la laisse à ${cm(x)} : pose l'écran où tu veux avec « + Écran », puis un clic sur la pièce. `)
      + (e ? 'Fais-les glisser si tu veux les mettre ailleurs.' : '') + (r.apres < r.avant * .9 ? ` Modèle allégé de ${mille(r.avant)} à ${mille(r.apres)} triangles.` : '') + (r.repare ? ' Le fichier était abîmé : je l\'ai refermé, les petits détails sont un peu lissés.' : ''));
    aide(''); tout(); recalculer();
  } catch (x) { if (t !== tour) return; dire(x.message, true); aide(''); tout(); }
}
let hauteurEcran = 0, ecartYeux = 0, tailleBase = 0;                                           // pour un personnage : la hauteur de son visage, en part de sa taille
async function prendrePerso(v) {
  const t = vierge(); choisirPerso(v); peindre(v.coque.couleur, v.coque.accent); nom = v.nom.normalize('NFD').replace(/[^\w-]+/g, '-').toLowerCase(); p.montre = { cle: 'v:' + (v.image ?? v.nom) }; attendre(`Je prépare ${v.nom}…`); tout();
  try { const r = await calcul('personnage', { nom: v.forme }); if (t !== tour) return; p.taille = tailleBase = r.taille; hauteurEcran = r.z / r.taille; ecartYeux = r.yeux / r.taille; await reformer(); if (t !== tour) return; pret = true; await equiper(r.z); if (t !== tour) return; dire(`${v.nom} : ${cm(dim[2])} de haut. Choisis ton écran et ta carte, puis télécharge.`); aide(''); tout(); recalculer(); }
  catch (x) { if (t !== tour) return; dire(x.message, true); aide(''); tout(); }
}
function choisirPerso(v) { perso = v?.nom ?? null; $('garder').disabled = $('q-nom').disabled = $('q-coul').disabled = $('q-acc').disabled = !v; $('q-note').textContent = v ? '' : 'Une coque faite depuis ton fichier ne s\'enregistre pas : le fichier reste sur ton appareil.'; mienne = null; $('q-mien').hidden = true; if (v) { $('q-nom').value = v.nom; $('q-coul').value = v.coque.couleur; $('q-acc').value = v.coque.accent; } document.querySelectorAll('#persos button').forEach(b => b.setAttribute('aria-pressed', b.dataset.nom === perso)); }
// ---------- garder sa coque : une recette (le personnage et les réglages), jamais les pièces. Contrôlée par serveur/coques.js.
let mienne = null;                                             // la coque de mon compte ouverte ici : { id }, sinon « Enregistrer » en crée une
const api = async (a, corps) => { const r = await fetch('../api/' + a, corps ? { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Mokto': '1' }, body: JSON.stringify(corps) } : {}), j = await r.json().catch(() => ({ erreur: 'serveur injoignable' })); if (!r.ok) throw Object.assign(Error(j.erreur ?? 'erreur inconnue'), { code: r.status }); return j; };
const recette = () => ({ nom: $('q-nom').value.trim() || perso, visage: perso, couleur: couleurs[0], accent: couleurs[1], rot: p.rot, taille: p.taille, k: p.k, marge, dim, vider: p.vider, mat: { ecran: choix.ecran, esp: choix.esp, perso: choix.perso }, montre: p.montre && /^[vt]:/.test(p.montre.cle ?? '') ? p.montre : { ...p.montre, cle: 'v:' + perso }, objets: p.objets.map(({ id, nom, ...o }) => o) });
async function ouvrirCoque(c, id) {                            // refaite à l'identique, avec le matériel de son auteur
  const v = visages.find(x => x.nom === c.visage); if (!v) throw Error('Son personnage n\'existe plus.'); const t = vierge(), mien = choix;
  choisirPerso(v); peindre(c.couleur, c.accent); $('q-nom').value = c.nom; $('q-coul').value = c.couleur; $('q-acc').value = c.accent; nom = c.nom.normalize('NFD').replace(/[^\w-]+/g, '-').toLowerCase().replace(/^-+|-+$/g, '') || 'mokto'; attendre(`Je prépare « ${c.nom} »…`);
  choix = { ecran: c.mat.ecran, esp: c.mat.esp, perso: { ecran: { ...mat0.perso.ecran, ...c.mat.perso?.ecran }, esp: { ...mat0.perso.esp, ...c.mat.perso?.esp } } }; marge = c.marge; $('marge').value = marge; $('v-marge').textContent = marge + ' mm'; champs();
  const r = await calcul('personnage', { nom: v.forme }); if (t !== tour) return; tailleBase = r.taille; hauteurEcran = r.z / r.taille; ecartYeux = r.yeux / r.taille;
  p = { rot: c.rot, taille: c.taille, k: c.k, vider: { ...c.vider }, objets: c.objets.map((o, i) => ({ ...TYPES[o.type].reg, ...o, id: suite + i })), montre: c.montre }; suite += c.objets.length; await reformer(); if (t !== tour) return;
  pret = true; mienne = id ? { id } : null; const autre = k => JSON.stringify(k === choix ? mat3() : (() => { const g = choix; choix = mien; const m = mat3(); choix = g; return m; })());
  if (localStorage.getItem('mokto.materiel') && autre(choix) !== autre(mien)) { $('q-mien').hidden = false; $('q-mien').onclick = () => { choix = mien; $('q-mien').hidden = true; majMateriel(); }; }
  aide(''); tout(); recalculer(); return true;
}
$('q-coul').oninput = $('q-acc').oninput = () => { peindre($('q-coul').value, $('q-acc').value); for (const m of pieces.children) m.children[0].material.color.copy(m.material.color).multiplyScalar(.45); voir(); };
$('garder').onclick = async () => {
  if (!pret || !perso) return; const b = $('garder'), note = (t, h, l) => $('q-note').replaceChildren(t, ...(h ? [el('a', { href: h, textContent: l })] : [])); b.disabled = true; const c = recette(), t = tour;
  try { const r = await api('c-garder', { id: mienne?.id, coque: c }); if (t === tour) mienne = { id: r.id }; localStorage.removeItem('mokto.coque'); note(`« ${c.nom} » est enregistrée. `, '../#collection', 'Voir ma collection'); }
  catch (x) { if (x.code === 401) { try { localStorage.setItem('mokto.coque', JSON.stringify(c)); } catch { /* navigation privée */ } note('Elle est gardée sur cet appareil. Pour la retrouver partout, ', '../#compte', 'connecte-toi, puis reviens ici.'); } else note('Ça n\'a pas marché : ' + x.message + '.'); }
  finally { b.disabled = !perso; }
};
async function depart() {                                      // ?c= une coque publiée, ?m= une des miennes, ?p= un personnage ; sinon celle qui attendait la connexion
  const u = new URLSearchParams(location.search);
  try {
    if (u.get('c')) { const k = await api('coque?code=' + encodeURIComponent(u.get('c'))); if (!k) throw Error('Cette coque n\'est plus publiée.'); if (await ouvrirCoque(k.coque)) dire(`« ${k.coque.nom} », par ${k.auteur}. Ajuste-la si tu veux, puis télécharge.`); return; }
    if (u.get('m')) { const k = (await api('c-mes')).find(x => x.id === +u.get('m')); if (!k) throw Error('Cette coque n\'est plus dans ton compte.'); if (await ouvrirCoque(k.coque, ['public', 'retire'].includes(k.statut) ? null : k.id)) dire(`« ${k.coque.nom} » est ouverte.` + (k.statut === 'public' ? ' Elle est publiée : « Enregistrer » en fait une copie.' : '')); return; }
    const b = localStorage.getItem('mokto.coque'); if (b && !u.get('p')) { if (await ouvrirCoque(JSON.parse(b))) dire('J\'ai repris ta coque. Connecte-toi pour l\'enregistrer dans ton compte.'); return; }
  } catch (x) { console.error(x); await prendrePerso(visages[0]); return dire(x.message, true); }
  return prendrePerso(visages.find(v => v.nom === u.get('p')) ?? visages[0]);
}
const FORMES = ['ronde', 'monstre', 'chat', 'robot', 'citrouille', 'bonnet', 'rocher', 'noel', 'ourson', 'chien', 'grenouille', 'hibou', 'fantome', 'fraise', 'planete', 'arcade', 'vampire', 'momie', 'chevalier', 'pirate', 'sorciere', 'dragon', 'lapin', 'renard', 'lion', 'pingouin', 'requin', 'abeille', 'araignee', 'licorne', 'dinosaure', 'extraterrestre', 'astronaute', 'champignon', 'cactus', 'ananas', 'couronne', 'cupcake', 'poulpe', 'creature'], FORMES_NOM = { Ferraille: 'ferraille' };
const PIXELS = '<g shape-rendering="crispEdges"><path fill="#4a2c86" d="M16 190V22H44V36H58V50H72V64H86V78H114V64H128V50H142V36H156V22H184V190H142V162H58V190Z"/><path fill="#ee4438" d="M72 162H86V176H72ZM114 162H128V176H114Z"/></g>' + [68, 132].map(x => `<circle cx="${x}" cy="116" r="26" fill="#0b0812"/><circle cx="${x}" cy="116" r="19" fill="#fff6dc"/><circle cx="${x}" cy="116" r="10" fill="#ee4438"/><circle cx="${x}" cy="116" r="5" fill="#0b0812"/>`).join('');
async function galerie() {
  const l = await (await fetch('../galerie/base.json')).json(); visages = l.map(v => ({ nom: v.nom, coque: v.coque, forme: FORMES_NOM[v.nom] ?? FORMES[v.coque.type] ?? 'ronde', d: Mokto.ouvrir(v) })); listerYeux();
  visages.splice(1, 0, { nom: 'Mokto Yeux', coque: { type: 1, couleur: '#4a2c86', accent: '#ee4438' }, forme: 'pixels', image: 'Mokto', svg: PIXELS, d: null });      // la coque a deux ecrans : la forme du logo
  $('persos').replaceChildren(...visages.map(v => { const c = document.createElement('canvas'), b = el('button', { title: v.nom, onclick: () => prendrePerso(v) }); b.dataset.nom = v.nom; b.dataset.mots = [v.nom, Mokto.COQUES[v.coque.type], v.forme].flatMap(s => [s, Langue.T(s)]).join(' '); const s = el('span', { className: 'tete' }); s.innerHTML = '<svg viewBox="0 0 200 210" aria-hidden="true">' + (v.svg ?? Mokto.coque(v.coque)) + '</svg>'; if (v.d) { const a = new Mokto.Acteur(c); a.charger(v.d); a.figer(1); s.append(c); } b.append(s, el('span', { textContent: v.nom })); return b; })); trier('persos');
}
let adapte = false, readapte = false;
async function majMateriel() {                                  // un seul à la fois : si une mesure change pendant le calcul, on recommence avec la dernière
  if (adapte) { readapte = true; return; } adapte = true; try { do { readapte = false; await adapter(); } while (readapte); } catch (x) { dire(x.message, true); aide(''); } finally { adapte = false; }
}
async function adapter() {                                  // autre écran ou autre carte : on garde ce qui est posé, on agrandit si ça ne rentre plus
  try { localStorage.setItem('mokto.materiel', JSON.stringify(choix)); } catch { /* navigation privée */ } champs(); if (!pret) return; if (!perso) { tout(); return recalculer(); }
  const t = tour; memo('materiel'); attendre('J\'adapte la coque…'); p.taille = tailleBase; await reformer(); const e = t === tour && await equiper(hauteurEcran * p.taille); if (t !== tour) return; choisi = null; dire(e ? `${perso} : ${cm(dim[2])} de haut avec ce matériel.` : 'Ce matériel est trop grand pour cette coque.', !e); aide(''); tout(); recalculer();
}
function champs() {
  for (const [k, liste] of [['ecran', ECRANS], ['esp', CARTES]]) {
    const s = $('m-' + k); if (!s.options.length) { s.append(...Object.entries(liste).map(([v, [n]]) => el('option', { value: v, textContent: n })), el('option', { value: 'perso', textContent: 'Autre : je donne les mesures' })); s.onchange = () => { if (s.value === 'perso' && choix[k] !== 'perso') choix.perso[k] = { ...liste[choix[k]][1] }; choix[k] = s.value; majMateriel(); }; } s.value = choix[k];
    const z = $('c-' + k); z.hidden = choix[k] !== 'perso'; const g = choix.perso[k], mesure = c => g[c] ?? Math.round((g.l - g.verre) * 5) / 10; z.style.display = z.hidden ? 'none' : 'grid'; if (!z.hidden) z.replaceChildren(...Object.entries(MESURES[k]).map(([c, [t, a, b]]) => el('label', { className: 'mesure' }, t, el('input', { type: 'number', min: a, max: b, step: .1, value: mesure(c), onchange: e => { const v = +e.target.value; if (v >= a && v <= b) { choix.perso[k][c] = v; majMateriel(); } else e.target.value = mesure(c); } }))));
  }
}
async function juste() {                                        // la plus petite taille où tout ce qui est posé rentre
  if (!pret) return; attendre('Je cherche la bonne taille…'); const r = await calcul('juste', { p: { rot: p.rot, taille: p.taille, k: p.k, mat: mat3(), emb: !!seuls(), objets: p.objets.map(o => ({ ...o, enf: 0, m: matrice({ ...o, enf: 0 }) })) } }); aide(''); if (!r.s) return dire('Même en grand, ça ne rentre pas à cet endroit. Déplace le module en rouge.', true);
  memo(); const avant = Math.max(...dim); p.taille *= r.s; for (const o of p.objets) { o.pos = o.pos.map(x => x * r.s); const e = r.enfs.find(x => x.id === o.id); if (e) o.enf = e.enf; }
  await reformer(); dire(`Taille passée de ${cm(avant)} à ${cm(Math.max(...dim))} : au plus juste pour ce qui est posé.`); tout(); recalculer();
}

// ---------- branchements
// sur téléphone, la vue reste en haut pendant les réglages (blocs 1 à 4), puis s'en va : « Garde-la » et « Imprime » sont après l'atelier
{ const petit = matchMedia('(max-width:860px)'), ranger = () => petit.matches ? $('atelier').after($('fin')) : $('cote').append($('fin')); petit.addEventListener('change', ranger); ranger(); }
document.querySelectorAll('[data-pose]').forEach(b => b.onclick = () => { const k = b.dataset.pose; if (k === 'coupe') { memo(); const o = nouveau('coupe', { pos: [0, 0, dim[2] / 2] }); p.objets.push(o); choisi = o.id; pose = null; tout(); return recalculer(); } pose = pose === k ? null : k; choisi = null; aide(pose ? CONSIGNE[pose] : ''); tout(); });
$('dedans').onclick = () => { mode = mode === 'coupe' ? 'fini' : 'coupe'; if (mode === 'coupe' && Math.sin(angle) < .6) angle = 1.05; montrer(); }; $('tranche').oninput = $('eclate').oninput = montrer;
$('marge').oninput = e => { marge = +e.target.value; $('v-marge').textContent = marge + ' mm'; }; $('marge').onchange = () => majMateriel();
document.querySelectorAll('[data-genre]').forEach(b => b.onclick = () => montrerImage({ genre: b.dataset.genre })); $('humeur').onchange = e => montrerImage({ h: +e.target.value });
$('juste').onclick = $('juste2').onclick = () => juste().catch(x => dire(x.message, true));
$('placer').onclick = async () => { if (!pret) return; memo(); attendre('Je place l\'écran et l\'ESP32…'); const r = await equiper(perso ? hauteurEcran * p.taille : 0); aide(''); if (!r) { passe.pop(); dire('Je n\'ai pas su tout placer dans cette forme. Pose l\'écran toi-même.', true); } choisi = null; tout(); recalculer(); };
$('ch-persos').oninput = () => trier('persos'); $('ch-images').oninput = () => trier('images');
const AIDE = ['Kit d\'essai Mokto', 'Écran : {} × {} mm, verre de {} mm', '', 'Imprime en couches de 0,2 mm, sans support, dans le sens des fichiers. Les blocs en PETG de préférence.', '', '1. Glisse l\'écran dans l\'avant, les broches du côté où le fond est le plus large.', '2. Emboîte le bloc à 2 trous derrière l\'écran, son côté ouvert vers les broches.', '3. Pose l\'arrière par-dessus, son ouverture aussi vers les broches. Il doit claquer et fermer sans jour.', '', 'Trop dur : prends le bloc à 3 trous. L\'écran bouge : prends celui à 1 trou.', 'Garde le bon bloc : il va directement dans ta coque, à la place du sien.', 'L\'écran ne rentre pas dans l\'avant ? Mesure-le et choisis « Autre : je donne les mesures » dans l\'atelier.'];
$('essai').onclick = async () => { $('essai').disabled = true; try { const E = mat3().ecran, t = AIDE.map(l => { const v = [E.l, E.h, E.verre]; return (l && Langue.T(l)).replace(/\{\}/g, () => String(v.shift()).replace('.', document.documentElement.lang === 'en' ? '.' : ',')); }).join('\r\n'); donner(zip([...(await calcul('kit', { mat: mat3() })).map(q => [q.nom + '.stl', stl(q.stl)]), ['LISEZMOI.txt', new TextEncoder().encode(t).buffer]]), `mokto-kit-essai-${choix.ecran === 'perso' ? E.l + 'x' + E.h : choix.ecran}.zip`); } catch (x) { dire(x.message, true); } $('essai').disabled = false; };
document.querySelectorAll('[data-vue]').forEach(b => b.onclick = () => { angle = { face: 0, cote: Math.PI / 2, dos: Math.PI, dessus: 0 }[b.dataset.vue]; haut = b.dataset.vue === 'dessus' ? 1.5 : .08; zoom = 1; cible.set(0, 0, dim[2] / 2); voir(); });
$('annuler').onclick = () => remettre(passe, futur); $('refaire').onclick = () => remettre(futur, passe);
addEventListener('keydown', e => { if (/^(TEXTAREA|SELECT)$/.test(e.target.tagName) || ['number', 'search'].includes(e.target.type)) return; const k = e.key.toLowerCase(); if ((e.ctrlKey || e.metaKey) && (k === 'z' || k === 'y')) { e.preventDefault(); k === 'y' || e.shiftKey ? remettre(futur, passe) : remettre(passe, futur); } if (k === 'escape') { pose = null; aide(''); tout(); } });
document.querySelectorAll('[data-creux]').forEach(b => b.onclick = () => { memo(); p.vider.on = !!+b.dataset.creux; tout(); recalculer(); });
$('coupe2').onclick = () => { memo(); p.objets = p.objets.filter(o => o.type !== 'coupe'); p.objets.push(nouveau('coupe', { suit: true })); tout(); recalculer(); }; $('dessous').onchange = e => { memo(); p.vider.dessous = e.target.checked; recalculer(); };
$('ep').oninput = e => { memo('ep'); p.vider.ep = +e.target.value; $('v-ep').textContent = String(p.vider.ep).replace('.', ',') + ' mm'; }; $('ep').onchange = () => recalculer();
$('taille').onchange = async e => { const t = +e.target.value; if (!pret || !(t >= 10 && t <= 1000)) return tout(); memo(); const k = t / Math.max(...dim); p.taille *= k; for (const o of p.objets) o.pos = o.pos.map(x => x * k); await reformer(); tout(); recalculer(); };
document.querySelectorAll('[data-rot]').forEach(b => b.onclick = async () => { if (!pret) return; memo(); const a = b.dataset.rot, r = new T.Quaternion().setFromAxisAngle(new T.Vector3(+(a === 'x'), 0, +(a === 'z')), Math.PI / 2), h = dim[2] / 2; p.rot += a; await reformer(); for (const o of p.objets) { const v = new T.Vector3(...o.pos); v.z -= h; v.applyQuaternion(r); v.z += dim[2] / 2; o.pos = v.toArray(); const q = r.clone().multiply(new T.Quaternion(...o.q)); o.q = [q.x, q.y, q.z, q.w]; } tout(); recalculer(); });
$('ouvrir').onclick = () => $('fichier').click(); $('fichier').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (f) charger(await f.arrayBuffer(), f.name); };
addEventListener('dragover', e => { e.preventDefault(); $('depot').hidden = false; }); addEventListener('dragleave', e => { if (!e.relatedTarget) $('depot').hidden = true; });
addEventListener('drop', async e => { e.preventDefault(); $('depot').hidden = true; const f = e.dataTransfer.files[0]; if (f) charger(await f.arrayBuffer(), f.name); });
const LICENCE = `Coque et personnage : création de Mokto, https://moktofaces.com\nLicence CC BY-NC-SA 4.0 : https://creativecommons.org/licenses/by-nc-sa/4.0/deed.fr\n\nTu peux imprimer, offrir et modifier ces pièces en citant Mokto.\nTu ne peux pas les vendre, ni les fichiers, ni les objets imprimés.\nLes personnages connus appartiennent à leurs titulaires : aucune licence n'est donnée dessus.\n\nPour un usage commercial, demande d'abord : contact@moktofaces.com\n`;
$('zip').onclick = () => { if (resultat) donner(zip([...resultat.pieces.map(q => [fichier(q), stl(q.stl)]), ...(perso ? [['LICENCE.txt', new TextEncoder().encode(LICENCE.split('\n').map(Langue.T).join('\n')).buffer]] : [])]), nom + '-mokto.zip'); };      // un modele depose reste a son auteur : pas de licence jointe
$('prets').innerHTML = PRETS.map(([t, d, l]) => `<div class="bloc"><h3>${t}</h3><p>${d}</p><div class="l">${l.map(([n, f]) => `<a class="bt" href="stl/mokto-${f}.stl" download>${n}</a>`).join('')}</div></div>`).join('');
try { scene3d(); peindre('#8a5bd6', '#ee4438'); champs(); tout(); galerie().then(depart).catch(x => { console.error(x); dire('Ouvre ton STL ou ton OBJ pour commencer.'); }); } catch (x) { console.error(x); dire('La 3D ne marche pas sur ce navigateur. Tu peux quand même télécharger les coques prêtes.', true); $('ouvrir').disabled = true; }
}

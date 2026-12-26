// Éditeur de coques : on pose l'écran, l'ESP32, des trous et des coupes sur la pièce. Les calculs sont dans editeur-calcul.js.
{
const $ = i => document.getElementById(i), T = window.THREE, { geo, stl, zip, donner } = Coques, el = (t, o = {}, ...e) => { const n = Object.assign(document.createElement(t), o); n.append(...e); return n; };
const PRETS = [['Monstre à cornes', 'Le cube qui a servi de premier essai, pour SuperMini.', [['Corps', 'monstre-corps'], ['Dos', 'monstre-dos'], ['Cornes', 'monstre-cornes'], ['Clips', 'clips']]],
  ['Spore, le champignon', 'Figurine à monter : la tête s\'emboîte sur le corps.', [['Tête avant', 'spore-tete-avant'], ['Tête arrière', 'spore-tete-arriere'], ['Corps', 'spore-corps'], ['Fond', 'spore-fond'], ['Clips', 'clips']]],
  ['Jauge et adaptateur', 'Pour vérifier ton écran, ou l\'ajouter toi-même à une forme.', [['Jauge', 'jauge'], ['Clips', 'clips'], ['Socle à fusionner', 'adaptateur-socle'], ['Réserve à soustraire', 'adaptateur-reserve']]]];
const TYPES = {
  ecran: { nom: 'Écran', reg: { enf: 0, trappe: true, raser: false } },
  esp: { nom: 'ESP32', reg: { enf: 0, entree: 'carte', pied: 15, fils: true, raser: false } },
  trou: { nom: 'Trou', reg: { enf: 0, forme: 'cylindre', mode: 'enlever', l: 12, h: 12, p: 10 } },
  coupe: { nom: 'Coupe', reg: { tetons: true } } };
const REGLAGES = {
  ecran: [['enf', 'Enfoncer', 0, 40, .5], ['trappe', 'Trappe derrière, pour monter l\'écran'], ['raser', 'Raser ce qui dépasse de la pièce']],
  esp: [['enf', 'Enfoncer', 0, 40, .5], ['entree', 'Ouverture dans la paroi', { carte: 'Toute la carte, elle entre par là', usb: 'Seulement la prise USB' }], ['pied', 'Appui dessous', 0, 60, 1], ['fils', 'Creuser le passage des fils jusqu\'à l\'écran'], ['raser', 'Raser ce qui dépasse de la pièce']],
  trou: [['mode', 'Effet', { enlever: 'Enlever de la matière', ajouter: 'Ajouter de la matière' }], ['forme', 'Forme', { cylindre: 'Rond', pave: 'Carré', sphere: 'Boule' }], ['l', 'Largeur', 1, 150, .5], ['h', 'Hauteur', 1, 150, .5], ['p', 'Profondeur', 1, 200, .5], ['enf', 'Enfoncer', 0, 60, .5]],
  coupe: [['tetons', 'Tétons pour rassembler les morceaux']] };
let p = { rot: '', taille: 100, vider: { on: false, ep: 2.4, dessous: false }, objets: [] };
let nom = 'mokto', dim = [100, 100, 100], pret = false, choisi = null, pose = null, mode = 'fini', resultat = null, suite = 1, passe = [], futur = [], geste = false;
const mille = n => (Math.round(n / 1000) * 1000).toLocaleString('fr');
const objet = id => p.objets.find(o => o.id === id);
const dire = (t, e) => { $('etat').textContent = t; $('etat').style.color = e ? 'var(--rouge)' : ''; }, aide = t => { $('aide').textContent = t; $('aide').hidden = !t; };

// ---------- calculs, dans leur fil
const fil = new Worker('editeur-calcul.js', { type: 'module' }), attente = new Map(); let num = 0;
fil.onmessage = ({ data: d }) => { if (d.info) return aide(`Gros modèle : ${mille(d.info)} triangles. Je l'allège, ça peut prendre une minute…`); const a = attente.get(d.id); attente.delete(d.id); d.erreur ? a[1](Error(d.erreur)) : a[0](d.r); };
fil.onerror = () => { for (const a of attente.values()) a[1](Error('Le calcul 3D ne démarre pas sur ce navigateur.')); attente.clear(); };
const calcul = (quoi, o = {}, t = []) => new Promise((a, b) => { attente.set(++num, [a, b]); fil.postMessage({ id: num, quoi, ...o }, t); });

// ---------- scène : z en haut, le devant de la pièce vers -y
let rendu, scene, cam, lampe, modele, poignee, groupe, pieces, rouge, texEcran, angle = .5, haut = .25, zoom = 1; const cible = new T.Vector3(), plan = new T.Plane(new T.Vector3(-1, 0, 0), 0);
const coul = c => new T.Color(c).convertSRGBToLinear(), mat = (c, o = {}) => new T.MeshStandardMaterial({ color: coul(c), roughness: .6, side: T.DoubleSide, ...o });
const VIOLETS = ['#8a5bd6', '#6a3fb5', '#a98be6', '#53309a'].map(c => mat(c)), GENRE = { trappe: mat('#b08cf0'), clips: mat('#f4c34c'), tetons: mat('#ee4438') }, verre = mat('#8a5bd6', { transparent: true, opacity: .28, depthWrite: false });
const M2 = { carte: mat('#1f6b45'), noir: mat('#17131f'), metal: mat('#c9ccd4', { metalness: .4 }), or: mat('#e0b040'), enlever: new T.MeshBasicMaterial({ color: 0xee4438, transparent: true, opacity: .35, depthWrite: false, side: T.DoubleSide }), ajouter: new T.MeshBasicMaterial({ color: 0x2f9e5b, transparent: true, opacity: .4, depthWrite: false, side: T.DoubleSide }), plan: new T.MeshBasicMaterial({ color: 0x2f7fe0, transparent: true, opacity: .16, depthWrite: false, side: T.DoubleSide }), bord: new T.MeshBasicMaterial({ color: 0x2f7fe0 }), dehors: new T.MeshBasicMaterial({ color: 0xee4438, transparent: true, opacity: .8, side: T.DoubleSide, depthTest: false }) };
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
  const cv = document.createElement('canvas'), a = new Mokto.Acteur(cv); texEcran = new T.CanvasTexture(cv); texEcran.encoding = T.sRGBEncoding; M2.visage = new T.MeshBasicMaterial({ map: texEcran });
  fetch('../galerie/base.json').then(r => r.json()).then(v => { a.charger(Mokto.ouvrir(v[0])); a.figer(1); texEcran.needsUpdate = true; voir(); }).catch(() => {});
  poignee = new T.TransformControls(cam, $('vue')); poignee.setSpace('local'); poignee.setSize(.9); const libres = []; poignee.traverse(o => { if (/^(XY|YZ|XZ|XYZ)$/.test(o.name)) libres.push(o); }); for (const o of libres) o.parent.remove(o); scene.add(poignee); poignee.addEventListener('change', voir);
  poignee.addEventListener('dragging-changed', e => { if (e.value) { memo(); geste = true; montrer(); } else { geste = false; relire(choisi); recalculer(); } }); poignee.addEventListener('objectChange', () => relire(choisi));
  souris(); new ResizeObserver(voir).observe($('vue'));
}

// ---------- à quoi ressemble chaque objet
const boite = (l, pr, h, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(new T.BoxGeometry(l, pr, h), m); o.position.set(x, y, z); return o; };
function visuel(o) {
  const g = new T.Group(); if (o.type !== 'coupe') g.position.y = o.enf;
  if (o.type === 'ecran') { const d = new T.Mesh(new T.CircleGeometry(16.2, 48), M2.visage), v = new T.Mesh(new T.CylinderGeometry(18, 18, 1.4, 48), M2.noir); d.rotation.x = Math.PI / 2; d.position.y = 3.1; v.position.y = 3.95; g.add(d, v, boite(38.5, 1.6, 46, M2.carte, 0, 5.5, 0)); }
  if (o.type === 'esp') { g.add(boite(18, 22.5, 1, M2.carte, 0, 13, 2.1), boite(9, 7.4, 3.2, M2.metal, 0, 4.4, 0), boite(2.5, 20, 9, M2.noir, -7.6, 13, 7), boite(2.5, 20, 9, M2.noir, 7.6, 13, 7)); if (o.entree === 'usb') for (const q of g.children) q.position.y += .5; }
  if (o.type === 'trou') {
    const m = M2[o.mode], plus = o.mode === 'ajouter', y0 = plus ? -o.p : -2 - o.enf, y1 = plus ? 2 : o.p; let q; if (o.forme === 'sphere') { q = new T.Mesh(new T.SphereGeometry(.5, 40, 24), m); q.scale.set(o.l, o.p, o.h); } else { q = new T.Mesh(o.forme === 'pave' ? new T.BoxGeometry(1, 1, 1) : new T.CylinderGeometry(.5, .5, 1, 48), m); q.scale.set(o.l, y1 - y0, o.h); q.position.y = (y0 + y1) / 2; } g.add(q);
  }
  if (o.type === 'coupe') { const t = Math.max(...dim) * 1.12, e = t / 130, q = new T.Mesh(new T.PlaneGeometry(t, t), M2.plan); q.userData.fond = true; g.add(q); for (const s of [-1, 1]) g.add(boite(t, e, e, M2.bord, 0, s * t / 2, 0), boite(e, t, e, M2.bord, s * t / 2, 0, 0)); }
  return g;
}
const noeud = id => groupe.children.find(n => n.userData.id === id);
function refaireObjets() { vider(groupe); for (const o of p.objets) { const n = new T.Group(); n.userData.id = o.id; n.position.fromArray(o.pos); n.quaternion.fromArray(o.q); n.add(visuel(o)); groupe.add(n); } }
function relire(id) { const n = noeud(id), o = objet(id); if (n && o) { o.pos = n.position.toArray(); o.q = [n.quaternion.x, n.quaternion.y, n.quaternion.z, n.quaternion.w]; } }
const matrice = o => { const n = new T.Matrix4().compose(new T.Vector3(...o.pos), new T.Quaternion(...o.q), new T.Vector3(1, 1, 1)); if (o.type !== 'coupe') n.multiply(new T.Matrix4().makeTranslation(0, o.enf, 0)); return n.elements.slice(); };

function montrer() {
  const fini = !!resultat && !geste && !pose; pieces.visible = fini; if (modele) { modele.visible = !fini; modele.material = pose && mode === 'fini' ? VIOLETS[0] : verre; }
  const tr = mode === 'transparent', cl = mode === 'coupe' ? [plan] : null; plan.constant = -dim[0] / 2 + dim[0] * $('tranche').value / 100;
  for (const m of [...VIOLETS, GENRE.trappe]) { m.transparent = tr; m.opacity = tr ? .3 : 1; m.depthWrite = !tr; } for (const m of [...VIOLETS, ...Object.values(GENRE)]) m.clippingPlanes = cl; for (const m of [...VIOLETS, GENRE.trappe]) m.needsUpdate = true; rendu.localClippingEnabled = !!cl;
  const k = $('eclate').value / 100 * Math.max(...dim) * .9; for (const m of pieces.children) { const c = m.userData.dir; m.position.set(c[0] * k, c[1] * k, c[2] * k); }
  for (const n of groupe.children) { const o = objet(n.userData.id); n.visible = o.id === choisi || k < 1 && (o.type === 'ecran' || o.type === 'esp' || o.type === 'coupe' && !fini); }
  rouge.visible = tr && fini && k < 1; $('z-tranche').hidden = mode !== 'coupe'; $('z-eclate').hidden = pieces.children.length < 2;
  document.querySelectorAll('[data-aff]').forEach(b => b.setAttribute('aria-pressed', b.dataset.aff === mode)); document.querySelectorAll('[data-pose]').forEach(b => { b.setAttribute('aria-pressed', b.dataset.pose === pose); b.disabled = !pret; }); $('vue').classList.toggle('pose', !!pose); $('annuler').disabled = !passe.length; $('refaire').disabled = !futur.length; voir();
}

// ---------- recalcul : toujours le dernier état, jamais deux à la fois
let occupe = false, encore = false, tour = 0;
async function recalculer() {
  if (!pret) return; montrer(); if (occupe) { encore = true; return; } occupe = true; const t = tour; aide('Je calcule…');
  try {
    const r = await calcul('calculer', { p: { rot: p.rot, taille: p.taille, vider: p.vider, objets: p.objets.map(o => ({ ...o, m: matrice(o) })) } }); if (t !== tour) return;
    resultat = r; vider(pieces); vider(rouge); let nc = 0; const centre = [0, 0, dim[2] / 2], plusieurs = r.pieces.filter(q => q.genre === 'corps').length > 1;
    for (const q of r.pieces) { const m = new T.Mesh(geo(q.vue), GENRE[q.genre] ?? VIOLETS[nc++ % 4]); m.userData.dir = q.genre === 'corps' ? plusieurs ? q.centre.map((x, i) => (x - centre[i]) / Math.max(...dim) * 1.6) : [0, 0, 0] : ecarter(q, centre); pieces.add(m); }
    for (const m of r.dehors) { const q = new T.Mesh(geo(m), M2.dehors); q.renderOrder = 5; rouge.add(q); }
    $('alertes').replaceChildren(...r.alertes.map(a => el('li', { textContent: a }))); $('liens').replaceChildren(...r.pieces.map(q => el('button', { textContent: q.nom, title: `${Math.round(q.volume / 1000)} cm³`, onclick: () => donner(new Blob([stl(q.stl)]), fichier(q)) }))); $('zip').disabled = false; aide(pose ? CONSIGNE[pose] : '');
  } catch (x) { if (t === tour) { resultat = null; vider(pieces); $('liens').replaceChildren(); $('zip').disabled = true; $('alertes').replaceChildren(el('li', { textContent: x.message })); aide(''); } }
  finally { occupe = false; montrer(); if (encore) { encore = false; recalculer(); } }
}
const ecarter = (q, c) => { const d = q.centre.map((x, i) => x - c[i]), n = Math.hypot(...d) || 1; return d.map(x => x / n * (q.genre === 'trappe' ? .7 : 1.1)); };
const fichier = q => `${nom}-${q.nom.normalize('NFD').replace(/[^\w]+/g, '-').toLowerCase()}.stl`.replace(/-+/g, '-');

// ---------- annuler
const etat = () => JSON.stringify(p); let dernierMemo = '', heure = 0;
function memo(cle = '') { const n = Date.now(); if (cle && cle === dernierMemo && n - heure < 1500) { heure = n; return; } dernierMemo = cle; heure = n; passe.push(etat()); if (passe.length > 80) passe.shift(); futur = []; }
async function remettre(de, vers) { if (!de.length || !pret) return; vers.push(etat()); const avant = p; p = JSON.parse(de.pop()); dernierMemo = ''; pose = null; if (!objet(choisi)) choisi = null; if (avant.rot !== p.rot || avant.taille !== p.taille) await reformer(); tout(); recalculer(); }

// ---------- poser et déplacer sur la surface
const CONSIGNE = { ecran: 'Clique sur la pièce, là où l\'écran doit regarder.', esp: 'Clique sur la pièce, là où la prise USB doit sortir.', trou: 'Clique sur la pièce, là où tu veux percer.' };
const lancer = new T.Raycaster(), viser = e => { const r = $('vue').getBoundingClientRect(); lancer.setFromCamera({ x: (e.clientX - r.left) / r.width * 2 - 1, y: 1 - (e.clientY - r.top) / r.height * 2 }, cam); };
function surface() { if (!modele) return null; const h = lancer.intersectObject(modele)[0]; if (!h) return null; const n = h.face.normal.clone(); if (n.dot(lancer.ray.direction) > 0) n.negate(); return { pt: h.point, n }; }
function orienter(n) { const y = n.clone().negate(), z = new T.Vector3(0, 0, 1); if (Math.abs(n.z) > .95) z.set(0, n.z > 0 ? 1 : -1, 0); z.addScaledVector(y, -z.dot(y)).normalize(); const x = new T.Vector3().crossVectors(y, z); return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)); }
function sur(o, s) { o.pos = s.pt.toArray(); const q = orienter(s.n); o.q = [q.x, q.y, q.z, q.w]; const n = noeud(o.id); if (n) { n.position.copy(s.pt); n.quaternion.copy(q); } }
async function ajuster(o) { if (o.type !== 'ecran' && o.type !== 'esp') return; const e = o.enf; o.enf = 0; const m = matrice(o); o.enf = e; try { o.enf = (await calcul('enfoncer', { p: { rot: p.rot, taille: p.taille, type: o.type, m } })).enf; } catch { /* on garde la valeur */ } refaireObjets(); accrocher(); }
function nouveau(type, o = {}) { const n = p.objets.filter(q => q.type === type).length + 1; return { id: suite++, type, nom: TYPES[type].nom + (n > 1 ? ' ' + n : ''), pos: [0, 0, 0], q: [0, 0, 0, 1], ...TYPES[type].reg, ...o }; }
async function poserIci(type, s) { memo(); const o = nouveau(type); p.objets.push(o); if (s) sur(o, s); pose = null; choisi = o.id; aide(''); tout(); await ajuster(o); tout(); recalculer(); }
function choisir(id) { choisi = id; tout(); }
let gizmo = 'translate'; function accrocher() { const n = choisi && noeud(choisi); if (n && !pose) { poignee.setMode(gizmo); poignee.attach(n); } else poignee.detach(); voir(); }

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
    if (pris) { const q = objet(pris); pris = attrape = null; geste = false; if (q) { await ajuster(q); tout(); recalculer(); } return; }
    if (e.type === 'pointercancel' || bouge >= 5 || e.button) { attrape = null; return; }
    viser(e); if (pose) { const s = surface(); if (s) poserIci(pose, s); else aide('Raté : clique sur la pièce.'); } else if (attrape || choisi) choisir(attrape); attrape = null;
  };
  c.addEventListener('pointerup', fin); c.addEventListener('pointercancel', fin);
  c.addEventListener('wheel', e => { e.preventDefault(); zoom = Math.max(.3, Math.min(12, zoom * Math.exp(-e.deltaY * .0012))); voir(); }, { passive: false });
  c.addEventListener('keydown', e => { const k = { ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, .12], ArrowDown: [0, -.12] }[e.key]; if (k) { e.preventDefault(); angle += k[0]; haut = Math.max(-1.5, Math.min(1.5, haut + k[1])); voir(); } if ((e.key === 'Delete' || e.key === 'Backspace') && choisi) { e.preventDefault(); enlever(choisi); } });
}

// ---------- panneaux
function enlever(id) { memo(); p.objets = p.objets.filter(o => o.id !== id); if (choisi === id) choisi = null; tout(); recalculer(); }
function miroir(o) { memo(); const c = { ...nouveau(o.type), ...JSON.parse(JSON.stringify({ ...o, id: undefined, nom: undefined })) }, n = nouveau(o.type); c.id = n.id; c.nom = n.nom; c.pos[0] *= -1; c.q = [o.q[0], -o.q[1], -o.q[2], o.q[3]]; if (o.type === 'coupe') c.pos[2] += 15; else if (Math.abs(o.pos[0]) < 3) { const d = o.type === 'ecran' ? 25 : o.type === 'esp' ? 16 : o.l / 2 + 2, x = new T.Vector3(1, 0, 0).applyQuaternion(new T.Quaternion(...o.q)); o.pos = o.pos.map((v, i) => v - x.getComponent(i) * d); c.pos = c.pos.map((v, i) => v + x.getComponent(i) * d); } p.objets.push(c); choisi = c.id; tout(); recalculer(); }
function droit(o) { memo(); const q = new T.Quaternion(...o.q), arr = v => { const a = v.toArray(), i = a.map(Math.abs).indexOf(Math.max(...a.map(Math.abs))); return new T.Vector3(...a.map((x, k) => k === i ? Math.sign(x) : 0)); }; if (o.type === 'coupe') { const z = arr(new T.Vector3(0, 0, 1).applyQuaternion(q)); q.setFromUnitVectors(new T.Vector3(0, 0, 1), z); } else q.copy(orienter(arr(new T.Vector3(0, 1, 0).applyQuaternion(q)).negate())); o.q = [q.x, q.y, q.z, q.w]; ajuster(o).then(() => { tout(); recalculer(); }); }
function panneau() {
  const o = objet(choisi), z = $('p-objet'); z.hidden = !o; if (!o) return z.replaceChildren(); const L = [el('h3', { textContent: o.nom })];
  L.push(el('div', { className: 'l' }, ...[['translate', 'Déplacer'], ['rotate', 'Tourner']].map(([k, t]) => { const b = el('button', { textContent: t, onclick: () => { gizmo = k; tout(); } }); b.setAttribute('aria-pressed', gizmo === k); return b; }), el('button', { textContent: 'Mettre droit', onclick: () => droit(o) })));
  for (const [k, t, a, b, s] of REGLAGES[o.type]) {
    const change = v => { memo(o.id + k); o[k] = v; refaireObjets(); accrocher(); }, id = 'o-' + k;
    if (a === undefined) { const c = el('input', { type: 'checkbox', checked: o[k], onchange: e => { change(e.target.checked); recalculer(); } }); L.push(el('label', { className: 'l case' }, c, el('span', { textContent: t }))); }
    else if (typeof a === 'object') { const c = el('select', { onchange: e => { change(e.target.value); recalculer(); } }, ...Object.entries(a).map(([v, n]) => el('option', { value: v, textContent: n, selected: o[k] === v }))); L.push(el('label', { className: 'petit' }, t, c)); }
    else { const v = el('b', { textContent: String(o[k]).replace('.', ',') + ' mm' }), c = el('input', { type: 'range', id, min: a, max: b, step: s, value: o[k] }); c.oninput = () => { geste = true; change(+c.value); v.textContent = c.value.replace('.', ',') + ' mm'; montrer(); }; c.onchange = () => { geste = false; recalculer(); }; const l = el('label', { className: 'r' }, el('span', { textContent: t }), v, c); l.htmlFor = id; L.push(l); }
  }
  L.push(el('div', { className: 'l' }, el('button', { textContent: o.type === 'coupe' ? 'Dupliquer' : 'Copie en miroir', onclick: () => miroir(o) }), el('button', { textContent: 'Enlever', onclick: () => enlever(o.id) }))); z.replaceChildren(...L);
}
function tout() {
  refaireObjets(); panneau(); accrocher();
  $('objets').replaceChildren(...(p.objets.length ? p.objets.map(o => { const b = el('button', { textContent: o.nom, onclick: () => choisir(o.id === choisi ? null : o.id) }); b.setAttribute('aria-pressed', o.id === choisi); return el('div', { className: 'ligne' }, b, (() => { const x = el('button', { textContent: '✕', onclick: () => enlever(o.id) }); x.setAttribute('aria-label', 'Enlever ' + o.nom); return x; })()); }) : [el('p', { className: 'petit', textContent: 'Rien pour l\'instant. Choisis un module en haut de la vue, puis clique sur la pièce.' })]));
  $('taille').value = Math.round(p.taille * 10) / 10; $('dim').textContent = dim.map(x => Math.round(x)).join(' × ') + ' mm (largeur, profondeur, hauteur)'; $('vider').checked = p.vider.on; $('z-vider').style.display = p.vider.on ? 'grid' : 'none'; $('ep').value = p.vider.ep; $('v-ep').textContent = String(p.vider.ep).replace('.', ',') + ' mm'; $('dessous').checked = p.vider.dessous; montrer();
}

// ---------- le modèle
async function reformer() { const r = await calcul('forme', { p: { rot: p.rot, taille: p.taille } }); if (modele) jeterGeo(modele); modele = new T.Mesh(geo(r.modele), verre); scene.add(modele); dim = r.dim; cible.set(0, 0, dim[2] / 2); resultat = null; }
async function charger(buf, n, exemple) {
  tour++; pret = false; resultat = null; vider(pieces); vider(rouge); pose = choisi = null; p = { ...p, rot: '', vider: { on: false, ep: 2.4, dessous: false }, objets: [] }; passe = []; futur = []; $('alertes').replaceChildren(); $('liens').replaceChildren(); $('zip').disabled = true; $('eclate').value = 0; aide('J\'ouvre le modèle…'); tout();
  nom = n.replace(/\.\w+$/, '').normalize('NFD').replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'mokto';
  try {
    const r = await calcul('lire', { buf, nom: n }, [buf]); let t = r.taille; const drole = t < 15 || t > 1000; if (drole) t = 120; p.taille = t; if (/\.obj$/i.test(n)) p.rot = 'x'; await reformer(); pret = true; angle = .5; haut = .25; zoom = 1;
    if (!exemple) dire(`${n} est ouvert.` + (drole ? ' Sa taille paraissait fausse : je l\'ai mis à 120 mm, change-la si besoin.' : '') + (r.apres < r.avant * .9 ? ` Allégé de ${mille(r.avant)} à ${mille(r.apres)} triangles.` : '') + (r.repare ? ' Le fichier était ouvert ou abîmé : je l\'ai refermé, les petits détails sont un peu lissés.' : ''));
    tout(); if (!exemple) { aide(''); recalculer(); } return true;
  } catch (x) { dire(x.message, true); aide(''); tout(); return false; }
}
async function exemple() {                                      // Spore, déjà équipé, pour montrer ce que fait la page
  try {
    const r = await fetch('stl/mokto-spore-plein.stl'); if (!r.ok) return; const b = await r.arrayBuffer(); if (tour || !await charger(b, 'spore.stl', true)) return; const t = tour;
    for (const [type, o, d] of [['ecran', [0, -300, 88], [0, 1, 0]], ['esp', [0, 300, 10], [0, -1, 0]]]) { lancer.set(new T.Vector3(...o), new T.Vector3(...d)); const s = surface(); if (!s) continue; s.n.set(0, -d[1], 0); const q = nouveau(type); p.objets.push(q); sur(q, s); await ajuster(q); if (t !== tour) return; }
    dire('Voici Spore, pour essayer. Ouvre ton STL ou ton OBJ, ou glisse-le dans la vue. Rien n\'est envoyé : tout se calcule sur ton appareil.'); tout(); recalculer();
  } catch { aide(''); }
}

// ---------- branchements
document.querySelectorAll('[data-pose]').forEach(b => b.onclick = () => { const k = b.dataset.pose; if (k === 'coupe') { memo(); const o = nouveau('coupe', { pos: [0, 0, dim[2] / 2] }); p.objets.push(o); choisi = o.id; pose = null; tout(); return recalculer(); } pose = pose === k ? null : k; choisi = null; aide(pose ? CONSIGNE[pose] : ''); tout(); });
document.querySelectorAll('[data-aff]').forEach(b => b.onclick = () => { mode = b.dataset.aff; montrer(); }); $('tranche').oninput = $('eclate').oninput = montrer;
document.querySelectorAll('[data-vue]').forEach(b => b.onclick = () => { angle = { face: 0, cote: Math.PI / 2, dos: Math.PI, dessus: 0 }[b.dataset.vue]; haut = b.dataset.vue === 'dessus' ? 1.5 : .08; zoom = 1; cible.set(0, 0, dim[2] / 2); voir(); });
$('annuler').onclick = () => remettre(passe, futur); $('refaire').onclick = () => remettre(futur, passe);
addEventListener('keydown', e => { if (/^(TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.type === 'number') return; const k = e.key.toLowerCase(); if ((e.ctrlKey || e.metaKey) && (k === 'z' || k === 'y')) { e.preventDefault(); k === 'y' || e.shiftKey ? remettre(futur, passe) : remettre(passe, futur); } if (k === 'escape') { pose = null; aide(''); tout(); } });
$('vider').onchange = e => { memo(); p.vider.on = e.target.checked; tout(); recalculer(); }; $('dessous').onchange = e => { memo(); p.vider.dessous = e.target.checked; recalculer(); };
$('ep').oninput = e => { memo('ep'); p.vider.ep = +e.target.value; $('v-ep').textContent = String(p.vider.ep).replace('.', ',') + ' mm'; }; $('ep').onchange = recalculer;
$('taille').onchange = async e => { const t = +e.target.value; if (!pret || !(t >= 10 && t <= 1000)) return tout(); memo(); const k = t / p.taille; p.taille = t; for (const o of p.objets) o.pos = o.pos.map(x => x * k); await reformer(); tout(); recalculer(); };
document.querySelectorAll('[data-rot]').forEach(b => b.onclick = async () => { if (!pret) return; memo(); const a = b.dataset.rot, r = new T.Quaternion().setFromAxisAngle(new T.Vector3(+(a === 'x'), 0, +(a === 'z')), Math.PI / 2), h = dim[2] / 2; p.rot += a; await reformer(); for (const o of p.objets) { const v = new T.Vector3(...o.pos); v.z -= h; v.applyQuaternion(r); v.z += dim[2] / 2; o.pos = v.toArray(); const q = r.clone().multiply(new T.Quaternion(...o.q)); o.q = [q.x, q.y, q.z, q.w]; } tout(); recalculer(); });
$('ouvrir').onclick = () => $('fichier').click(); $('fichier').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (f) charger(await f.arrayBuffer(), f.name); };
addEventListener('dragover', e => { e.preventDefault(); $('depot').hidden = false; }); addEventListener('dragleave', e => { if (!e.relatedTarget) $('depot').hidden = true; });
addEventListener('drop', async e => { e.preventDefault(); $('depot').hidden = true; const f = e.dataTransfer.files[0]; if (f) charger(await f.arrayBuffer(), f.name); });
$('zip').onclick = () => { if (resultat) donner(zip(resultat.pieces.map(q => [fichier(q), stl(q.stl)])), nom + '-mokto.zip'); };
$('prets').innerHTML = PRETS.map(([t, d, l]) => `<div class="bloc"><h3>${t}</h3><p>${d}</p><div class="l">${l.map(([n, f]) => `<a class="bt" href="stl/mokto-${f}.stl" download>${n}</a>`).join('')}</div></div>`).join('');
try { scene3d(); tout(); exemple(); } catch (x) { console.error(x); dire('La 3D ne marche pas sur ce navigateur. Tu peux quand même télécharger les coques prêtes.', true); $('ouvrir').disabled = true; }
}

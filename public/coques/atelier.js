// Atelier des coques : interface et vue 3D. Les calculs sont dans travail.js.
{
const $ = i => document.getElementById(i), T = window.THREE;
const CURSEURS = { h: ['Hauteur totale', 80, 260, 1], ez: ['Hauteur de l\'écran', 40, 230, 1], fy: ['Enfoncer l\'écran', -90, 40, .5], ex: ['Décaler l\'écran', -20, 20, .5], cou: ['Hauteur de la coupe', 47, 200, .5], bas: ['Couper le bas', 0, 20, .5] };
const ALERTES = { tete: 'La tête est trop petite ou l\'écran est mal placé : le rouge sort de la forme.', corps: 'Le corps est trop étroit en bas pour l\'ESP32 : agrandis le modèle.', cou: 'Le cou est trop fin ici : déplace la coupe.', dos: 'La tête n\'est pas assez profonde : agrandis, ou avance l\'écran.', coupe: 'La coupe doit passer sous l\'écran et au-dessus de l\'ESP32.', tetons: 'Les tétons sortent de la forme au niveau du cou : déplace la coupe, ou choisis la bague.', dupont: 'La place des fiches Dupont, sous l\'écran, sort de la forme : agrandis, ou monte l\'écran.' };
const PRETS = [['Monstre à cornes', 'Le cube qui a servi de premier essai, pour SuperMini.', [['Corps', 'monstre-corps'], ['Dos', 'monstre-dos'], ['Cornes', 'monstre-cornes'], ['Clips', 'clips']]],
  ['Spore, le champignon', 'Figurine à monter : la tête s\'emboîte sur le corps.', [['Tête avant', 'spore-tete-avant'], ['Tête arrière', 'spore-tete-arriere'], ['Corps', 'spore-corps'], ['Fond', 'spore-fond'], ['Clips', 'clips']]],
  ['Jauge et adaptateur', 'Pour vérifier ton écran, ou l\'ajouter toi-même à une forme.', [['Jauge', 'jauge'], ['Clips', 'clips'], ['Socle à fusionner', 'adaptateur-socle'], ['Réserve à soustraire', 'adaptateur-reserve']]]];
const ECART = { tete: [0, 34], couvercle: [62, 34], clips: [30, 34], corps: [0, 0], fond: [0, -46], tetons: [0, 17] }, NOMS = { tete: 'Tête', corps: 'Corps', couvercle: 'Couvercle arrière', fond: 'Fond', clips: 'Clips', tetons: 'Tétons' };
let p = { h: 130, ez: 88, fy: -24, ex: 0, cou: 56, bas: 0, couper: true, liaison: 'cle' }, orient = { rx: 0, rz: 0 }, nom = 'mokto', charge = false, resultat = null, tour = 0, repare = false;
const dire = (t, e) => { $('etat').textContent = t; $('etat').style.color = e ? 'var(--rouge)' : ''; };

const fil = new Worker('travail.js', { type: 'module' }), attente = new Map(); let num = 0;
fil.onmessage = ({ data: d }) => { const a = attente.get(d.id); attente.delete(d.id); d.erreur ? a[1](Error(d.erreur)) : a[0](d.r); };
fil.onerror = () => { for (const a of attente.values()) a[1](Error('Le calcul 3D ne démarre pas sur ce navigateur.')); attente.clear(); };
const calcul = (quoi, o = {}, t = []) => new Promise((a, b) => { attente.set(++num, [a, b]); fil.postMessage({ id: num, quoi, ...o }, t); });

// ---------- vue 3D
let rendu, scene, cam, monde, fixe, interieur, rouge, pieces, modele, ecran, angle = .5, haut = .2, zoom = 1;
const coul = c => new T.Color(c).convertSRGBToLinear(), mat = (c, o = {}) => new T.MeshStandardMaterial({ color: coul(c), roughness: .6, side: T.DoubleSide, ...o });
const COUL = { tete: mat('#8a5bd6'), corps: mat('#6a3fb5'), couvercle: mat('#8a5bd6'), fond: mat('#ee4438'), clips: mat('#f4c34c'), tetons: mat('#ee4438') };
const plein = mat('#8a5bd6'), verre = mat('#8a5bd6', { transparent: true, opacity: .3, depthWrite: false }), gris = mat('#2f7fe0'), alerte = new T.MeshBasicMaterial({ color: 0xee4438, side: T.DoubleSide, depthTest: false, transparent: true, opacity: .85 });
function geo({ v, f }) {                              // aretes vives nettes, courbes lissees
  const n = f.length / 3, fn = new Float32Array(n * 3), deb = new Uint32Array(v.length / 3 + 1), pos = new Float32Array(n * 9), nor = new Float32Array(n * 9), L = new Float32Array(n);
  for (const i of f) deb[i + 1]++; for (let i = 1; i < deb.length; i++) deb[i] += deb[i - 1]; const pris = deb.slice(), qui = new Uint32Array(f.length);
  for (let t = 0; t < n; t++) { const [a, b, c] = [f[t * 3] * 3, f[t * 3 + 1] * 3, f[t * 3 + 2] * 3], ux = v[b] - v[a], uy = v[b + 1] - v[a + 1], uz = v[b + 2] - v[a + 2], wx = v[c] - v[a], wy = v[c + 1] - v[a + 1], wz = v[c + 2] - v[a + 2]; fn[t * 3] = uy * wz - uz * wy; fn[t * 3 + 1] = uz * wx - ux * wz; fn[t * 3 + 2] = ux * wy - uy * wx; L[t] = Math.hypot(fn[t * 3], fn[t * 3 + 1], fn[t * 3 + 2]) || 1; for (let k = 0; k < 3; k++) qui[pris[f[t * 3 + k]]++] = t; }
  for (let t = 0; t < n; t++) for (let k = 0; k < 3; k++) {
    const i = f[t * 3 + k], q = t * 9 + k * 3; let x = 0, y = 0, z = 0;
    for (let j = deb[i]; j < deb[i + 1]; j++) { const o = qui[j]; if ((fn[t * 3] * fn[o * 3] + fn[t * 3 + 1] * fn[o * 3 + 1] + fn[t * 3 + 2] * fn[o * 3 + 2]) / (L[t] * L[o]) > .88) { x += fn[o * 3]; y += fn[o * 3 + 1]; z += fn[o * 3 + 2]; } }
    const m = Math.hypot(x, y, z) || 1; pos[q] = v[i * 3]; pos[q + 1] = v[i * 3 + 1]; pos[q + 2] = v[i * 3 + 2]; nor[q] = x / m; nor[q + 1] = y / m; nor[q + 2] = z / m;
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); return g;
}
const vider = g => { for (const o of [...g.children]) { o.geometry?.dispose(); g.remove(o); } };
let dessinePrevu = false; const voir = () => { if (!dessinePrevu) { dessinePrevu = true; requestAnimationFrame(dessiner); } };
function dessiner() {
  dessinePrevu = false; if (!rendu) return; const c = rendu.domElement, w = c.clientWidth, h = c.clientHeight; if (!w) return;
  rendu.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); rendu.setSize(w, h, false); cam.aspect = w / h;
  const k = resultat ? $('eclate').value / 100 : 0, D = (p.h * .62 + k * 62) * 4.5 * Math.max(1, .95 / cam.aspect) / zoom; monde.position.y = -p.h / 2 + k * 4;
  for (const o of pieces.children) if (ECART[o.name]) o.position.set(0, ECART[o.name][0] * k, (p.couper || o.name === 'fond' ? ECART[o.name][1] : 0) * k);
  ecran.position.set(p.ex, p.fy + 3.15, p.ez + (resultat && p.couper ? 34 * k : 0)); ecran.visible = charge;
  cam.position.set(Math.sin(angle) * Math.cos(haut) * D, Math.sin(haut) * D, Math.cos(angle) * Math.cos(haut) * D); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix(); rendu.render(scene, cam);
}
function montrer() {
  const r = $('rayon').getAttribute('aria-pressed') === 'true'; if (modele) { modele.visible = !resultat; modele.material = r ? verre : plein; modele.scale.setScalar(p.h); modele.position.z = -p.bas; }
  interieur.visible = r && !resultat; rouge.visible = !resultat; pieces.visible = !!resultat; for (const n of ['tete', 'corps', 'couvercle']) { COUL[n].transparent = r && !!resultat && $('eclate').value < 5; COUL[n].opacity = COUL[n].transparent ? .35 : 1; COUL[n].depthWrite = !COUL[n].transparent; COUL[n].needsUpdate = true; } voir();
}
function scene3d() {
  rendu = new T.WebGLRenderer({ canvas: $('vue'), alpha: true, antialias: true }); rendu.outputEncoding = T.sRGBEncoding; scene = new T.Scene(); cam = new T.PerspectiveCamera(24, 1, 10, 5000);
  monde = new T.Group(); fixe = new T.Group(); fixe.rotation.x = -Math.PI / 2; monde.add(fixe); scene.add(monde, new T.HemisphereLight(0xffffff, 0x9a86b8, .75));
  for (const [x, y, z, i] of [[-60, 110, 120, .65], [90, 30, -120, .45]]) { const l = new T.DirectionalLight(0xffffff, i); l.position.set(x, y, z); scene.add(l); }
  interieur = new T.Group(); rouge = new T.Group(); pieces = new T.Group(); const cv = document.createElement('canvas'), tex = new T.CanvasTexture(cv), a = new Mokto.Acteur(cv); tex.encoding = T.sRGBEncoding;
  ecran = new T.Mesh(new T.CircleGeometry(16.2, 64), new T.MeshBasicMaterial({ map: tex })); ecran.rotation.x = Math.PI / 2; const verre2 = new T.Mesh(new T.CircleGeometry(18.2, 64), new T.MeshBasicMaterial({ color: 0x0c0a12 })); verre2.position.z = -.15; ecran.add(verre2); fixe.add(interieur, rouge, pieces, ecran);
  fetch('../galerie/base.json').then(r => r.json()).then(v => { a.charger(Mokto.ouvrir(v[0])); a.figer(1); tex.needsUpdate = true; voir(); }).catch(() => {});
  const c = $('vue'), P = new Map(); let d0 = 0;
  c.onpointerdown = e => { c.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); d0 = 0; };
  c.onpointermove = e => { const o = P.get(e.pointerId); if (!o) return; if (P.size === 1) { angle -= (e.clientX - o[0]) * .009; haut = Math.max(-1.4, Math.min(1.4, haut + (e.clientY - o[1]) * .009)); } P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 2) { const [u, v] = [...P.values()], d = Math.hypot(u[0] - v[0], u[1] - v[1]); if (d0) zoom = Math.max(.5, Math.min(5, zoom * d / d0)); d0 = d; } voir(); };
  c.onpointerup = c.onpointercancel = e => { P.delete(e.pointerId); d0 = 0; };
  c.addEventListener('wheel', e => { e.preventDefault(); zoom = Math.max(.5, Math.min(5, zoom * Math.exp(-e.deltaY * .0012))); voir(); }, { passive: false });
  c.onkeydown = e => { const k = { ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, .12], ArrowDown: [0, -.12] }[e.key]; if (!k) return; e.preventDefault(); angle += k[0]; haut = Math.max(-1.4, Math.min(1.4, haut + k[1])); voir(); };
  new ResizeObserver(voir).observe(c);
}
// ---------- etapes
function remplir() { for (const k in CURSEURS) { $('c-' + k).value = p[k]; $('v-' + k).textContent = String(p[k]).replace('.', ','); } $('couper').checked = p.couper; $('c-cou').disabled = !p.couper; $('z-liaison').hidden = !p.couper; document.querySelectorAll('[name=liaison]').forEach(b => b.checked = b.value === p.liaison); }
let occupe = false, encore = false;
async function controler() {
  if (!charge || resultat) return; montrer(); if (occupe) { encore = true; return; } occupe = true; const n = tour;
  try {
    const r = await calcul('controler', { p }); if (n !== tour || resultat) return;
    vider(interieur); vider(rouge); for (const m of r.interieur) interieur.add(new T.Mesh(geo(m), gris)); interieur.add(new T.Mesh(geo(r.clips), COUL.clips)); for (const m of r.dehors) { const o = new T.Mesh(geo(m), alerte); o.renderOrder = 5; rouge.add(o); }
    dire(r.alertes.length ? ALERTES[r.alertes[0]] : `Tout rentre. Taille : ${r.taille.join(' × ')} mm.${repare ? ' Le fichier était ouvert ou abîmé : je l\'ai refermé, les petits détails sont un peu lissés.' : ''}`, r.alertes.length); $('creuser').dataset.alerte = r.alertes.length; montrer();
  } catch (x) { dire(x.message, true); } finally { occupe = false; if (encore) { encore = false; controler(); } }
}
async function placer(premier) {
  dire('Je cherche la meilleure place pour l\'écran…'); const r = await calcul('placer', { p }); p = { ...p, h: r.h, ez: r.ez, fy: r.fy, cou: r.cou, ex: 0 }; remplir(); await controler();
  if (!r.trouve && premier) { for (const rx of [90, 270]) { const m = await calcul('orienter', { orient: { rx, rz: 0 } }), q = await calcul('placer', { p }); if (q.trouve) { orient = { rx, rz: 0 }; afficher(m.modele); p = { ...p, h: q.h, ez: q.ez, fy: q.fy, cou: q.cou }; remplir(); await controler(); return; } } const m = await calcul('orienter', { orient }); afficher(m.modele); await controler(); }
  if (!r.trouve) dire('Je n\'ai pas trouvé de place tout seul. Vérifie que le visage regarde vers toi, puis règle à la main.', true);
}
async function charger(buf, n) {
  dire('Lecture du modèle…'); tour++; resultat = null; $('resultat').hidden = true; $('reglages').hidden = true; nom = n.replace(/\.\w+$/, '').normalize('NFD').replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'mokto';
  try { const r = await calcul('lire', { buf, nom: n }, [buf]); repare = r.repare; orient = r.orient; p = { ...p, bas: repare ? 1 : 0, ex: 0 }; afficher(r.modele); charge = true; $('reglages').hidden = false; angle = .5; haut = .2; zoom = 1; await placer(true); } catch (x) { charge = !!modele && charge; dire(x.message, true); if (charge) $('reglages').hidden = false; }
}
function afficher(m) { if (modele) { modele.geometry.dispose(); fixe.remove(modele); } modele = new T.Mesh(geo(m), verre); fixe.add(modele); }
async function tourner(o) { orient = o; tour++; try { const r = await calcul('orienter', { orient }); afficher(r.modele); await placer(); } catch (x) { dire(x.message, true); } }
async function creuser() {
  $('creuser').disabled = true; dire('Je creuse et je découpe…');
  try {
    const r = await calcul('creuser', { p }); resultat = r; vider(pieces); $('liens').replaceChildren();
    for (const [n, q] of Object.entries(r.pieces)) { const o = new T.Mesh(geo(q.vue), COUL[n]); o.name = n; pieces.add(o); const b = document.createElement('button'); b.textContent = NOMS[n]; b.onclick = () => donner(new Blob([stl(q.stl)]), `${nom}-${n}.stl`); $('liens').append(b); }
    const libres = Object.entries(r.pieces).filter(([n, q]) => n !== 'clips' && n !== 'tetons' && q.morceaux > 1).map(([n]) => NOMS[n].toLowerCase()), rouge = +$('creuser').dataset.alerte;
    $('bilan').textContent = rouge ? 'Attention : une partie du mécanisme sort de la forme. Il y aura des trous ou des parois manquantes.' : r.chocs.length ? 'Attention : des pièces se touchent (' + r.chocs.map(c => NOMS[c[0]] + ' et ' + NOMS[c[1]]).join(', ') + ').' : libres.length ? 'Attention : des morceaux sont détachés dans : ' + libres.join(', ') + '.' : (p.couper ? 'De face, une seule ligne se voit : celle du cou. ' : 'De face, aucune coupe ne se voit. ') + 'L\'écran entre par le couvercle arrière. Pour le rouvrir, pousse le couvercle de l\'intérieur, par le ' + (p.couper ? 'cou.' : 'dessous.');
    $('reglages').hidden = true; $('resultat').hidden = false; $('eclate').value = 60; dire('C\'est prêt.'); montrer(); $('resultat').scrollIntoView({ block: 'nearest' });
  } catch (x) { dire(x.message, true); } finally { $('creuser').disabled = false; }
}
// ---------- fichiers
function stl({ v, f }) { const n = f.length / 3, b = new ArrayBuffer(84 + n * 50), d = new DataView(b); d.setUint32(80, n, true); for (let t = 0; t < n; t++) for (let k = 0; k < 3; k++) for (let a = 0; a < 3; a++) d.setFloat32(96 + t * 50 + k * 12 + a * 4, v[f[t * 3 + k] * 3 + a], true); return b; }
function zip(l) {                                     // archive sans compression
  const tab = Uint32Array.from({ length: 256 }, (_, i) => { for (let k = 0; k < 8; k++) i = i & 1 ? 0xEDB88320 ^ i >>> 1 : i >>> 1; return i; }), crc = b => { let c = ~0; for (const x of b) c = tab[(c ^ x) & 255] ^ c >>> 8; return ~c >>> 0; };
  const out = [], rep = []; let pos = 0; const D = new Date(), jour = (D.getFullYear() - 1980) << 9 | (D.getMonth() + 1) << 5 | D.getDate();
  for (const [n, buf] of l) { const b = new Uint8Array(buf), e = new TextEncoder().encode(n), t = (sig, plus) => { const h = new DataView(new ArrayBuffer(plus ? 46 : 30)); let o = 0; const s = x => { h.setUint16(o, x, true); o += 2; }, i = x => { h.setUint32(o, x, true); o += 4; }; i(sig); if (plus) s(20); s(20); s(2048); s(0); s(0); s(jour); i(crc(b)); i(b.length); i(b.length); s(e.length); s(0); if (plus) { s(0); s(0); s(0); i(0); i(pos); } return h; }; rep.push(t(0x02014b50, 1), e); out.push(t(0x04034b50), e, b); pos += 30 + e.length + b.length; }
  const T2 = rep.reduce((a, x) => a + x.byteLength, 0), f = new DataView(new ArrayBuffer(22)); f.setUint32(0, 0x06054b50, true); f.setUint16(8, l.length, true); f.setUint16(10, l.length, true); f.setUint32(12, T2, true); f.setUint32(16, pos, true); return new Blob([...out, ...rep, f], { type: 'application/zip' });
}
function donner(b, n) { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = n; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
// ---------- depart
$('curseurs').innerHTML = Object.entries(CURSEURS).map(([k, [t, a, b, s]]) => `<label class="r" for="c-${k}"><span>${t}</span><b id="v-${k}"></b><input type="range" id="c-${k}" min="${a}" max="${b}" step="${s}"></label>`).join('');
for (const k in CURSEURS) $('c-' + k).oninput = e => { p[k] = +e.target.value; remplir(); controler(); };
$('prets').innerHTML = PRETS.map(([t, d, l]) => `<div class="bloc"><h3>${t}</h3><p>${d}</p><div class="l">${l.map(([n, f]) => `<a class="bt" href="stl/mokto-${f}.stl" download>${n}</a>`).join('')}</div></div>`).join('');
$('couper').onchange = e => { p.couper = e.target.checked; remplir(); controler(); };
document.querySelectorAll('[name=liaison]').forEach(b => b.onchange = () => { p.liaison = b.value; remplir(); controler(); });
$('ouvrir').onclick = () => $('fichier').click(); $('fichier').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (f) charger(await f.arrayBuffer(), f.name); };
$('exemple').onclick = async () => { try { dire('Chargement de Spore…'); const r = await fetch('stl/mokto-spore-plein.stl'); if (!r.ok) throw 0; charger(await r.arrayBuffer(), 'spore.stl'); } catch { dire('L\'exemple n\'a pas pu être chargé.', true); } };
$('bascule').onclick = () => tourner({ ...orient, rx: (orient.rx + 90) % 360 }); $('quart').onclick = () => tourner({ ...orient, rz: (orient.rz + 90) % 360 }); $('auto').onclick = () => placer().catch(x => dire(x.message, true));
$('creuser').onclick = creuser; $('retour').onclick = () => { resultat = null; $('resultat').hidden = true; $('reglages').hidden = false; controler(); }; $('eclate').oninput = montrer;
$('zip').onclick = () => donner(zip(Object.entries(resultat.pieces).map(([n, q]) => [`${nom}-${n}.stl`, stl(q.stl)])), nom + '-mokto.zip');
$('rayon').onclick = e => { e.currentTarget.setAttribute('aria-pressed', e.currentTarget.getAttribute('aria-pressed') !== 'true'); montrer(); };
document.querySelectorAll('[data-vue]').forEach(b => b.onclick = () => { angle = { face: 0, cote: Math.PI / 2, dos: Math.PI }[b.dataset.vue]; haut = .08; voir(); });
addEventListener('dragover', e => { e.preventDefault(); $('vue').classList.add('dep'); }); addEventListener('dragleave', () => $('vue').classList.remove('dep'));
addEventListener('drop', async e => { e.preventDefault(); $('vue').classList.remove('dep'); const f = e.dataTransfer.files[0]; if (f) charger(await f.arrayBuffer(), f.name); });
try { scene3d(); } catch { dire('La 3D ne marche pas sur ce navigateur. Tu peux quand même télécharger les coques prêtes.', true); $('ouvrir').disabled = $('exemple').disabled = true; }
}

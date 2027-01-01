// Une coque de l'atelier 3D, en recette : un personnage de Mokto et des reglages. Jamais de fichier 3D : le navigateur de chacun refabrique les pieces (public/coques/editeur.js).
// Ne garde que les champs connus, avec des valeurs valides. Bornes : celles de l'atelier, un peu plus larges pour ce qu'il calcule tout seul.
const COMMUN = { enf: [-300, 300], tour: [-180, 180] };
const OBJETS = {
  ecran: { nom: 'Écran', nombres: COMMUN, choix: { montre: ['auto', 'gauche', 'droit', 'visage'] }, oui: ['trappe', 'raser'] },
  esp: { nom: 'ESP32', nombres: { ...COMMUN, pied: [0, 60] }, choix: { entree: ['usb', 'carte'] }, oui: ['fils', 'raser', 'suit'] },
  trou: { nom: 'Trou', nombres: { ...COMMUN, l: [1, 150], h: [1, 150], p: [1, 200] }, choix: { mode: ['enlever', 'ajouter'], forme: ['cylindre', 'pave', 'sphere'] }, oui: [] },
  coupe: { nom: 'Coupe', nombres: {}, choix: {}, oui: ['tetons', 'suit'] } };
const MATERIEL = { ecran: [['courant', 'carre', 'waveshare', 'tactile', 'adafruit'], { l: [20, 90], h: [20, 110], image: [10, 80], verre: [10, 85], verreEp: [.5, 5], ep: [.6, 5], prof: [18, 60], dessus: [-5, 60] }], esp: [['c3', 's3', 'xiao', 'devkit', 's3devkit'], { l: [10, 60], long: [12, 100], ep: [.6, 3] }] };

// des coques de l'atelier qui n'ont pas de visage a elles dans la galerie
const SANS_VISAGE = [{ nom: 'Mokto Yeux', coque: { type: 1 }, image: 'Mokto' }];

// base : les personnages de public/galerie/base.json. refus(message) arrete tout.
export function verifierCoque(d, base, propre, refus) {
  const n = (v, [a, b]) => typeof v === 'number' && v >= a && v <= b ? Math.round(v * 1e4) / 1e4 : refus('réglage de la coque hors limites'), un = (v, l) => l.includes(v) ? v : refus('réglage de la coque inconnu');
  const c = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : refus('couleur invalide'), liste = (v, k) => Array.isArray(v) && v.length === k ? v : refus('format inconnu');
  if (!d || typeof d !== 'object' || !Array.isArray(d.objets) || !d.objets.length || d.objets.length > 40) refus('format inconnu');
  const perso = [...base, ...SANS_VISAGE].find(x => x.nom === d.visage) ?? refus('seules les coques parties d\'un personnage de Mokto peuvent être enregistrées'), M = d.mat ?? {}, V = d.vider ?? {}, S = d.montre, compte = {};
  const mat = {}; for (const [k, [connus, mesures]] of Object.entries(MATERIEL)) { mat[k] = un(M[k], [...connus, 'perso']); if (mat[k] === 'perso') (mat.perso ??= {})[k] = Object.fromEntries(Object.entries(mesures).filter(([m]) => m !== 'dessus' || M.perso?.[k]?.[m] !== undefined).map(([m, b]) => [m, n(M.perso?.[k]?.[m], b)])); }
  return {
    nom: propre(d.nom, 24) || perso.nom, visage: perso.nom, type: perso.coque.type, couleur: c(d.couleur), accent: c(d.accent),
    rot: typeof d.rot === 'string' && /^[xz]{0,60}$/.test(d.rot) ? d.rot : refus('format inconnu'), taille: n(d.taille, [10, 2000]), k: n(d.k, [.2, 6]), marge: n(d.marge, [0, 15]), dim: liste(d.dim, 3).map(v => Math.round(n(v, [1, 3000]))),
    vider: { on: V.on === true, ep: n(V.ep, [1.2, 8]), dessous: V.dessous === true }, mat,
    // ce que montrent les ecrans : un personnage (v:) ou un modele d'yeux (t:). Les yeux dessines restent sur l'appareil.
    ...(S && typeof S === 'object' ? { montre: { ...(S.genre === undefined ? {} : { genre: un(S.genre, ['yeux', 'visage']) }), ...(typeof S.cle === 'string' && /^[vt]:[^\u0000-\u001f<>]{1,24}$/.test(S.cle) && (S.cle[0] === 't' || base.some(x => 'v:' + x.nom === S.cle)) ? { cle: S.cle } : { cle: 'v:' + (perso.image ?? perso.nom) }), ...(Number.isInteger(S.h) && S.h >= -1 && S.h < 5 ? { h: S.h } : {}) } } : {}),
    objets: d.objets.map(o => {
      const T = (o && Object.hasOwn(OBJETS, o.type) && OBJETS[o.type]) || refus('format inconnu'), k = compte[o.type] = (compte[o.type] ?? 0) + 1;
      return { type: o.type, nom: T.nom + (k > 1 ? ' ' + k : ''), pos: liste(o.pos, 3).map(v => n(v, [-3000, 3000])), q: liste(o.q, 4).map(v => n(v, [-1.001, 1.001])), ...Object.fromEntries(Object.entries(T.nombres).map(([x, b]) => [x, n(o[x] ?? 0, b)])), ...Object.fromEntries(Object.entries(T.choix).map(([x, l]) => [x, un(o[x], l)])), ...Object.fromEntries(T.oui.map(x => [x, o[x] === true])) };
    })
  };
}
// un personnage connu n'a pas de licence : sa coque reste pour soi
export const coqueConnue = (k, base) => [k.visage, k.montre?.cle?.[0] === 'v' ? k.montre.cle.slice(2) : ''].some(n => base.find(x => x.nom === n)?.tags?.includes('Pop culture'));
// le nom et les couleurs ne suffisent pas a en faire une autre
export const memeCoque = (a, b) => { const f = k => JSON.stringify([k.visage, k.rot, Math.round(k.taille), k.vider, k.objets.map(o => [o.type, o.pos.map(Math.round), o.l, o.h, o.p, o.mode, o.forme])]); return f(a) === f(b); };

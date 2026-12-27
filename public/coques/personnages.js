// Les coques des personnages, en 3D : une tête creusable avec sa place d'écran, et ses accessoires de couleur à imprimer à part.
// En mm : -y devant, z en haut. Le devant est coupé à plat en y = -F, le centre de l'écran est en (0, -F, C).
import { M, cyl, pave } from './solide.js';
const R = 45, F = 28, C = 50, { hypot, min, max, abs, sin, cos, PI } = Math;
const unir = l => M.Manifold.union(l), hull = l => M.Manifold.hull(l), boule = (r, x = 0, y = 0, z = 0, n = 48) => M.Manifold.sphere(r, n).translate([x, y, z]), deux = f => [-1, 1].map(f);
// ---- formes douces : une distance à la surface, positive dedans
const fondre = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return max(a, b) + h * h * k / 4; };
const dBoule = (x, y, z, r) => r - hypot(x, y, z), dOeuf = (x, y, z, a, b, c) => { const k = hypot(x / a, y / b, z / c), g = hypot(x / a / a, y / b / b, z / c / c); return g ? k * (1 - k) / g : min(a, b, c); };
const dPave = (x, y, z, a, b, c, r) => { const u = abs(x) - a + r, v = abs(y) - b + r, w = abs(z) - c + r; return r - hypot(max(u, 0), max(v, 0), max(w, 0)) - min(max(u, v, w), 0); };
const pieds = (x, y, z, o = 18) => dPave(abs(x) - o, y - 1, z - 5, 14, 27, 11, 9);
const mouler = (d, pas = 1.5, l = 62, h = 122) => M.Manifold.levelSet(p => d(p[0], p[1], p[2]), { min: [-l, -l, -4], max: [l, l, h] }, pas).trimByPlane([0, 0, 1], 0).trimByPlane([0, 1, 0], -F);
const avecPieds = (d, o, pas) => mouler((x, y, z) => fondre(d(x, y, z - C), pieds(x, y, z, o), 9), pas);
const chaine = (pts, n = 32) => unir(pts.slice(1).map((b, i) => hull([pts[i], b].map(([x, y, z, r]) => M.Manifold.sphere(r, n).translate([x, y, z])))));
const courbe = (a, b, c, r0, r1, n = 9) => chaine(Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [...[0, 1, 2].map(k => u * u * a[k] + 2 * u * t * b[k] + t * t * c[k]), r0 + (r1 - r0) * t]; }));
const tore = (rr, r, n = 96) => M.CrossSection.circle(r, 32).translate([rr, 0]).revolve(n);

const cornes = (x, z, dx, dz, r) => deux(s => courbe([s * x, 2, C + z], [s * (x + dx), 2, C + z + dz * .35], [s * (x + dx * .85), 0, C + z + dz], r, 1.4));
const oreille = (s, ep = 0) => hull([boule(7 - ep, s * 13, 2 - ep * 1.6, C + 37 - ep), boule(7 - ep, s * 38, 2 - ep * 1.6, C + 18 + ep), boule(3.2 - ep * .3, s * 38, -ep * 1.2, C + 60 - ep * 2.6)]);
function bonnet(rouge, tete, pointe) {                          // posé sur la tête : plus haut devant, plus bas derrière
  const d = 21, t = -20, rr = Math.sqrt(R * R - d * d), pose = m => m.rotate([t, 0, 0]).translate([0, 0, C]); let c = boule(R + 4.5, 0, 0, 0, 96).trimByPlane([0, 0, 1], d); if (pointe) c = c.add(pointe);
  const bord = tore(rr + 2.5, 6).translate([0, 0, d + 1]);
  return [{ nom: 'Bonnet', coul: rouge, m: pose(c.subtract(bord)).subtract(tete) }, { nom: 'Bord du bonnet', coul: 'blanc', m: pose(bord).subtract(tete) }];
}
const hasard = g => () => { g = g + 0x6D2B79F5 | 0; let t = Math.imul(g ^ g >>> 15, 1 | g); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

const FORMES = {
  ronde: () => ({ corps: avecPieds((x, y, z) => dBoule(x, y, z, R)) }),
  momie: () => ({ corps: avecPieds((x, y, z) => {               // des bandes qui se chevauchent
    const bande = (t, l) => { const u = ((t / l) % 1 + 1) % 1; return u < .8 ? u / .8 : (1 - u) / .2; }, a = bande(z + x * .3 + 4 * sin(y * .06), 13), b = bande(z - x * .55 + y * .15, 21); return dBoule(x, y, z, R - .8) + 1.9 * max(a, b * .9); }, 18, 1.2) }),
  monstre: () => ({ corps: avecPieds((x, y, z) => dPave(x, y - 6, z, 45, 40, 42, 27)), accents: cornes(31, 33, 17, 30, 9.5).map((m, i) => ({ nom: i ? 'Corne droite' : 'Corne gauche', coul: 'accent', m })) }),
  chat: () => { const corps = avecPieds((x, y, z) => dBoule(x, y, z, R)).add(unir(deux(s => oreille(s))));
    return { corps, accents: deux(s => ({ nom: s > 0 ? 'Oreille droite' : 'Oreille gauche', coul: 'accent', m: oreille(s, 3).intersect(oreille(s).translate([0, -1.2, 0])).trimByPlane([0, -1, 0], 1.5) })) }; },
  robot: () => ({ corps: mouler((x, y, z) => fondre(dPave(x, y - 5, z - C, 43, 37, 41, 11), dPave(abs(x) - 18, y - 1, z - 5, 14, 27, 10, 4), 4)).add(unir(deux(s => cyl(27, 4).rotate([0, 90, 0]).translate([s > 0 ? 42.5 : -46.5, 6, C])))),
    accents: [...deux(s => ({ nom: s > 0 ? 'Boulon droit' : 'Boulon gauche', coul: 'accent', m: cyl(18, 9.5, 18, 6).rotate([0, 90, 0]).translate([s > 0 ? 44.9 : -54.4, 6, C]) })), { nom: 'Antenne', coul: 'accent', m: unir([cyl(6, 21).translate([0, 6, C + 39.4]), cyl(16, 4.6, 10).translate([0, 6, C + 40.9]), boule(8, 0, 6, C + 64)]) }] }),
  ferraille: () => { const rivets = []; for (const s of [-1, 1]) for (const y of [-14, 6, 26]) for (const z of [-26, 26]) rivets.push(M.Manifold.sphere(3.4, 32).scale([.75, 1, 1]).translate([s * 45, y, C + z])); for (const x of [-33, 33]) for (const z of [-31, 31]) rivets.push(M.Manifold.sphere(3, 32).scale([1, .7, 1]).translate([x, -F, C + z]));
    const plaque = (x, y, z, l, p, h) => pave(x - l / 2, y - p / 2, C + z - h / 2, l, p, h);
    return { corps: unir([mouler((x, y, z) => fondre(dPave(x, y - 6, z - C, 45, 40, 42, 13), dPave(abs(x) - 18, y - 1, z - 5, 14, 27, 10, 4), 4)), ...rivets, plaque(0, 6, 41.5, 16, 50, 4), plaque(45, 6, 0, 3, 50, 12), plaque(-45, 6, 0, 3, 50, 12)]), accents: cornes(31, 38, 18, 28, 8.5).map((m, i) => ({ nom: i ? 'Corne droite' : 'Corne gauche', coul: 'accent', m })) }; },
  citrouille: () => ({ corps: mouler((x, y, z) => { const t = Math.atan2(x, y - 4), k = 1 - .1 * (1 - Math.pow(abs(cos(t * 5)), .55)), c = z - 43, creux = 9 * Math.exp(-(x * x + (y - 4) ** 2) / 260); return dOeuf(x, y - 4, c + (c > 0 ? creux : 0), 55 * k, 49 * k, 47); }, 1.5, 62, 96),
    accents: [{ nom: 'Tige', coul: 'accent', m: courbe([0, 4, 78], [1, 4, 98], [-14, 0, 108], 7.5, 5).trimByPlane([.75, 0, -.66], -82) }], c: 43 }),
  bonnet: () => { const corps = avecPieds((x, y, z) => dBoule(x, y, z, R)), tete = boule(R + .15, 0, 0, C, 128); return { corps, accents: [...bonnet('accent', tete), { nom: 'Pompon', coul: 'blanc', m: boule(10.5, 0, 18, C + 54) }] }; },
  noel: () => { const corps = avecPieds((x, y, z) => dBoule(x, y, z, R)), tete = boule(R + .15, 0, 0, C, 128), pied = corps.trimByPlane([0, 0, -1], -14);
    const l = bonnet('accent', tete, courbe([4, 0, 30], [14, 0, 82], [50, 0, 56], 25, 6.5, 12)), b = []; for (let i = 0; i <= 12; i++) { const a = PI * (i / 12); b.push([cos(a) * (38 - 2 * sin(a)), -17 - 4 * sin(a), C - 3 - sin(a) * 35, 10.5 + 4 * sin(a)]); }
    const barbe = unir([chaine(b)]).subtract(unir([tete, pied, cyl(56, 60).rotate([90, 0, 0]).translate([0, -F + .5, C])])).subtract(pave(-70, -90, -5, 140, 150, 5)).trimByPlane([0, 1, 0], -40);
    const pt = M.Manifold.sphere(9.5, 40).translate([52, 0, 50]).rotate([-20, 0, 0]).translate([0, 0, C]); return { corps, accents: [...l, { nom: 'Pompon', coul: 'blanc', m: pt }, { nom: 'Barbe', coul: 'blanc', m: barbe }] }; },
  rocher: () => { const h = hasard(11), p = []; for (let i = 0; i < 60; i++) { const z = 1 - 2 * (i + .5) / 60, r = Math.sqrt(1 - z * z), t = i * 2.39996 + h() * .5, k = 47 + h() * 7, q = v => Math.sign(v) * Math.pow(abs(v), .78); p.push([q(r * cos(t)) * k, 5 + q(r * sin(t)) * k * .86, C - 2 + q(z) * k * .92]); }
    const roc = M.Manifold.hull(p), pied = deux(s => hull([pave(s * 20 - 15, -24, 0, 30, 50, 9), pave(s * 19 - 12, -18, 0, 25, 40, 20)])), corps = unir([roc, ...pied]).trimByPlane([0, 0, 1], 0).trimByPlane([0, 1, 0], -F);
    const g = []; for (let i = 0; i < 11; i++) g.push(boule(9 + h() * 9, -24 + h() * 46, -8 + h() * 34, C + 38 + h() * 6, 14)); return { corps, accents: [{ nom: 'Mousse', coul: 'accent', m: unir(g).intersect(roc.translate([0, -5, -C]).scale([1.07, 1.07, 1.07]).translate([0, 5, C])).subtract(roc) }] }; },
  chevalier: () => { const dome = (r, x, y, z) => z > 0 ? dBoule(x, y - 4, z, r) : r - hypot(x, y - 4), corps = mouler((x, y, z) => { const c = z - C, col = dPave(hypot(x, y - 4), 0, z - 2, 50, 20, 9, 5); return fondre(min(dome(44, x, y, c), z + 3), col, 5); }, 1.5, 62).add(boule(47.5, 0, 4, C, 128).intersect(pave(-2.6, -F, C + 14, 5.2, 90, 50)));
    const fentes = [-2, -1, 0, 1, 2].map(i => hull([boule(1.5, i * 8, -F, C - 25 - 2 * abs(i) + 3, 16), boule(1.5, i * 8, -F, C - 35 + abs(i) * .8, 16)])), anneau = cyl(74, 5).subtract(cyl(47, 9).translate([0, 0, -2])).rotate([90, 0, 0]).translate([0, -F, C]), visiere = anneau.trimByPlane([.0, 0, 1], C - 4).intersect(hull([boule(38, 0, 0, C, 64), boule(38, 0, -20, C, 64)]));
    const pivots = deux(s => ({ nom: s > 0 ? 'Pivot droit' : 'Pivot gauche', coul: 'accent', m: unir([cyl(20, 6, 16).rotate([0, s * 90, 0]).translate([s * 42.5, 4, C]), boule(4.5, s * 48, 4, C, 32)]) }));
    const plume = hull([boule(6, 0, 0, C + 46, 32), boule(5, 0, 14, C + 46, 32)]).add(chaine([[0, 4, C + 50, 7], [0, 6, C + 66, 10], [0, 18, C + 77, 12], [0, 36, C + 76, 11], [0, 51, C + 64, 8.5], [0, 60, C + 48, 5], [0, 63, C + 36, 2]]));
    return { corps: corps.subtract(unir(fentes)), accents: [{ nom: 'Plume', coul: 'accent', m: plume }, { nom: 'Visière', coul: 'accent', m: visiere }, ...pivots] }; },
};
// Plus profond, donc moins large à matériel égal : l'écran et la carte se suivent dans la profondeur, et ça ne se voit pas de face.
const PROFOND = { ronde: 1.2, momie: 1.2, monstre: 1.2, chat: 1.2, robot: 1.2, ferraille: 1.2, bonnet: 1.2, noel: 1.2, rocher: 1.2, chevalier: 1.1 };
export function personnage(nom) {
  const p = (FORMES[nom] ?? FORMES.ronde)(), accents = []; for (const a of p.accents ?? []) { let m = a.m; for (const b of accents) if (m.intersect(b.m).volume() > .5) m = m.subtract(b.m); accents.push({ ...a, m }); }
  const k = PROFOND[nom] ?? 1, etirer = m => k === 1 ? m : m.scale([1, k, 1]);
  return { corps: etirer(p.corps.simplify(.025)), accents: accents.map(a => ({ ...a, m: etirer(a.m) })), z: p.c ?? C };
}
export const NOMS = Object.keys(FORMES);

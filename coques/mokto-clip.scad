// Mokto Clip : le support d'ecran a ajouter dans n'importe quelle forme 3D. Sans vis.
// Ecran rond 1,28" (GC9A01). MESURE TON ECRAN avant d'imprimer : les modules changent d'un vendeur a l'autre.
//
// Dans un logiciel 3D (Tinkercad, Fusion, Bambu Studio...) :
//   1. "reserve" : a placer dans ta forme et a soustraire ;
//   2. "socle"   : a placer au meme endroit et a fusionner ;
//   3. "clips"   : a imprimer a part, deux pieces, a plat, en PETG de preference.
// Dans OpenSCAD :
//   include <mokto-clip.scad>
//   piece_clip = "aucune";
//   difference() { ta_forme(); mokto_reserve(); }  mokto_socle();
//
// Repere : la face avant est a z = 0, l'interieur de la forme est vers +z, le haut de l'ecran vers +y.

/* [Piece a afficher] */
piece_clip = "tout"; // [tout, socle, reserve, clips, aucune]

/* [Ecran, en mm] */
image_d = 32.4;      // diametre de l'image
verre_d = 36.0;      // diametre du verre
verre_ep = 1.5;      // epaisseur du verre, devant le circuit
circuit_l = 38.5;    // largeur du circuit
circuit_h = 46;      // hauteur du circuit, pour la place a reserver
circuit_ep = 1.8;    // epaisseur du circuit, sans les picots

/* [Reglages] */
jeu = 0.3;           // jeu par cote
serrage = 0.2;       // appui du clip sur le circuit

levre = 0.8; avant = 2.4 + levre + verre_ep;         // biseau, levre, logement du verre
clip_y = 9; clip_h = 8;                              // position et hauteur des deux clips
ergot_x = circuit_l / 2 + jeu; ergot_ep = 1.8;       // ergots de chaque cote du circuit
cran = 0.7; bras_ep = 1.4; bras_x = ergot_x + ergot_ep + 0.15;
cran_z = avant + 2.4; pont_z = avant + circuit_ep + 10;
socle_l = 2 * (bras_x + bras_ep + cran + 0.5); socle_h = circuit_h + 4;

module mokto_percage() {                             // trou du visage : biseau, levre, logement du verre
  translate([0, 0, -1]) cylinder(d = image_d + 0.8, h = avant + 2, $fn = 96);
  translate([0, 0, -0.01]) cylinder(d1 = image_d + 8.4, d2 = image_d + 0.8, h = 2.4, $fn = 96);
  translate([0, 0, 2.4 + levre]) cylinder(d = verre_d + 2 * jeu, h = verre_ep + 5, $fn = 96);
}
module mokto_ergots() for (s = [-1, 1], y = [-clip_y, clip_y]) difference() {
  translate([s * (ergot_x + ergot_ep / 2), y, avant + 2]) cube([ergot_ep, clip_h + 2.4, 6], center = true);
  translate([s * (ergot_x + ergot_ep / 2), y, avant + 1.35]) cube([ergot_ep + 2, clip_h + 0.8, 2.3], center = true);   // fenetre du cran
}
module mokto_socle() {
  difference() {
    translate([-socle_l / 2, -socle_h / 2, 0]) cube([socle_l, socle_h, avant]);
    mokto_percage();
  }
  mokto_ergots();
}
module mokto_reserve(profondeur = 30) {
  translate([-socle_l / 2 + 0.05, -socle_h / 2 + 0.05, 0]) cube([socle_l - 0.1, socle_h - 0.1, profondeur]);
  translate([0, 0, -15]) cylinder(d = image_d + 8.4, h = 15.01, $fn = 96);
}
// Rails de la SuperMini, pour les coques : la carte se glisse Dupont branches vers le haut, composants vers le bas.
// Les Dupont couvrent les bords longs du dessus : on tient la carte par des appuis dessous, des murs sur les cotes
// et une languette au milieu de l'avant, entre les deux rangees de picots. y0 : avant de la carte, zb : dessous de la carte.
module mokto_rails(larg, ep, y0, y1, base, zb) {
  g = 0.25; m = 2.4; lz = zb + ep + 0.3;
  for (s = [0, 1]) mirror([s, 0, 0]) {
    translate([larg / 2 - 0.5, y0 - 0.01, base]) cube([0.5 + g + m, y1 - y0, zb - base]);          // appui sous le bord
    translate([larg / 2 + g, y0 - 1.8, base]) cube([m, y1 - y0 + 1.8, lz + 1.6 - base]);          // mur, a cote des Dupont
  }
  translate([-larg / 2 - g - m, y0 - 1.8, base]) cube([larg + 2 * g + 2 * m, 1.8, lz + 1.6 - base]);   // butee avant
  hull() {                                                                                     // languette, biseautee pour l'entree
    translate([-4, y0 - 1.8, lz]) cube([8, 1.8 + 3, 1.6]);
    translate([-4, y0 - 1.8, lz + 0.6]) cube([8, 1.8 + 4, 1]);
  }
}
module profil_clip() {                               // dessine a plat : x = largeur, y = profondeur
  appui = avant + circuit_ep - serrage;
  translate([-bras_x - bras_ep, pont_z]) square([2 * (bras_x + bras_ep), 2.6]);
  for (s = [0, 1]) mirror([s, 0]) {
    translate([13, appui]) square([ergot_x - 13.6, pont_z - appui + 0.1]);                    // pied qui appuie sur le bord du circuit
    polygon([[bras_x, pont_z + 0.1], [bras_x + bras_ep, pont_z + 0.1], [bras_x + bras_ep, avant + 0.4], [bras_x + 0.5, avant + 0.4],
             [bras_x - cran, cran_z - 0.6], [bras_x - cran, cran_z], [bras_x, cran_z]]);       // bras et cran
  }
}
module mokto_clip() translate([0, clip_h / 2, 0]) rotate([90, 0, 0]) linear_extrude(clip_h) profil_clip();
module mokto_clips_en_place() for (y = [-clip_y, clip_y]) translate([0, y, 0]) mokto_clip();
module mokto_clips_a_imprimer() for (i = [0, 1]) translate([0, i * 18, 0]) linear_extrude(clip_h) translate([0, -avant]) profil_clip();

if (piece_clip == "tout") { mokto_socle(); color("orange") mokto_clips_en_place(); }
if (piece_clip == "socle") mokto_socle();
if (piece_clip == "reserve") mokto_reserve();
if (piece_clip == "clips") mokto_clips_a_imprimer();

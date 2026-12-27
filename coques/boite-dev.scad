// Boite de dev : deux ecrans ronds 1,28", un ESP32, les fils et les Dupont doubles. Sans vis ni support.
//   bac + facade (deux ecrans) + deux barrettes + couvercle
// MESURE TES ECRANS avant d'imprimer : les modules changent d'un vendeur a l'autre.
// Repere : devant vers -y, haut vers +z, y = 0 a l'avant.
include <mokto-clip.scad>
piece_clip = "aucune";

/* [Piece a afficher] */
piece = "tout"; // [tout, bac, facade, barrettes, couvercle, essai, controle]

/* [Ecran, en mm] */
e_image = 32.4; e_verre = 36; e_verre_ep = 1.5;
e_l = 38;            // largeur du circuit
e_h = 45.5;          // hauteur du circuit, languette des broches comprise (en bas)
e_ep = 1.8;          // epaisseur du circuit
ecart = 50;          // entre le centre des deux ecrans

/* [Carte, en mm] */
c_l = 18; c_long = 22.5; c_ep = 1;      // SuperMini, Dupont vers le haut, prise USB vers l'arriere

/* [Boite, en mm] */
larg = 112; prof = 88; haut = 62;       // interieur en largeur, exterieur en profondeur et en hauteur
mur = 2.4; fond = 2;

$fn = 64;
j = 0.3; T = 2 + e_verre_ep;             // epaisseur de la facade
X = larg / 2; Y1 = prof - mur; ry = 2.2; // rainure de la facade
el = e_l / 2 + j; yc = 31; bz = T + e_ep;              // dos du circuit
fl = 2 * (X + 0.4) - 0.6; fh = haut - fond - 0.3;
crochet = bz + 4.7;                      // dessous des crochets

module boite_arrondie(l, p, h, r) translate([-l / 2, 0, 0]) hull() for (x = [r, l - r], y = [r, p - r]) translate([x, y, 0]) cylinder(r = r, h = h);
module lien(x, y) for (d = [-4, 4]) translate([x + d - 1, y - 2.5, -1]) cube([2, 5, fond + 2]);      // deux fentes pour un collier

module bac() {
  zb = fond + 6.6; y0 = Y1 - c_long - 0.3;
  difference() {
    union() {
      difference() {
        boite_arrondie(larg + 2 * mur, prof, haut, 3);
        translate([-X, -1, fond]) cube([larg, Y1 + 1, haut]);
      }
      for (s = [-1, 1]) translate([s > 0 ? X - 4 : -X - mur, 0, 0]) intersection() { cube([4 + mur, 8.4, haut]); translate([s > 0 ? -X + 4 : X + mur, 0, 0]) boite_arrondie(larg + 2 * mur, prof, haut, 3); }
      translate([-X, 0, 0]) cube([larg, ry, fond + 3]);                      // seuil, devant la facade
      translate([-X, ry + T + 0.4, 0]) cube([larg, 1.8, fond + 3]);          // et derriere
      mokto_rails(c_l, c_ep, y0, Y1, fond - 0.01, zb);
      for (s = [-1, 1]) translate([s * 20 - 0.8, 46, 0]) cube([1.6, Y1 - 46 + 0.1, fond + 14]);      // les fils d'un cote, la carte de l'autre
    }
    for (s = [0, 1]) mirror([s, 0, 0]) translate([X - 5, ry, fond]) cube([5.4, T + 0.4, haut]);      // rainures
    translate([-7.25, Y1 - 1, zb - 1.6 - 4.75]) cube([14.5, mur + 2, 9.5]);  // prise USB
    for (s = [-1, 1]) translate([s * 38 - 6, Y1 - 1, haut - 9]) cube([12, mur + 2, 10]);             // sorties de fils
    for (s = [-1, 1], y = [22, 54, 74]) lien(s * 38, y);
    lien(0, 22);
  }
}

module poche(n = 1) {                      // tout ce qui s'ajoute derriere la facade pour un ecran
  for (s = [0, 1]) mirror([s, 0, 0]) {
    translate([el, -8, T - 0.01]) cube([2, 27.5, crochet + 1.8 - T]);
    translate([el - 1.2, -8, crochet]) cube([1.3, 27.5, 1.8]);               // crochet de la barrette
    translate([el - 1.8, -8, bz + 2.4]) cube([1.9, 1.6, crochet - bz - 2.3]); // elle s'arrete la
  }
}
module percage() {
  translate([0, 0, -1]) cylinder(d = e_image + 0.8, h = T + 2, $fn = 128);
  translate([0, 0, -0.01]) cylinder(d1 = e_image + 3.6, d2 = e_image + 0.8, h = 1.3, $fn = 128);
  translate([0, 0, 2]) cylinder(d = e_verre + 0.6, h = T, $fn = 128);
}
module facade() {
  difference() {
    union() { translate([-fl / 2, 0, 0]) cube([fl, fh, T]); for (s = [-1, 1]) translate([s * ecart / 2, yc, 0]) poche(); }
    for (s = [-1, 1]) translate([s * ecart / 2, yc, 0]) percage();
  }
}
module barrette() {                        // a plat : le dos en bas, les pieds vers le haut
  l = 2 * el - 0.4;
  translate([-l / 2, 0, 0]) cube([l, 14, 2.3]);
  for (s = [-1, 1]) translate([s * (l / 2 - 1.6) - 1.6, 0, 0]) cube([3.2, 14, 4.6]);
  translate([-7, 13.9, 0]) cube([14, 7, 2.3]);                               // languette pour la retirer
}
module couvercle() {
  difference() {
    union() {
      boite_arrondie(larg + 2 * mur, prof, 2, 3);
      difference() { translate([-X + 0.3, 11, 1.9]) cube([larg - 0.6, Y1 - 11.3, 3.1]); translate([-X + 1.9, 12.6, 1.8]) cube([larg - 3.8, Y1 - 14.5, 4]); }
    }
    for (x = [-40:10:40]) translate([x - 1.5, 30, -1]) cube([3, 34, 4]);     // aeration
    for (s = [-1, 1]) translate([s * (X + mur), prof / 2, -1]) cylinder(r = 7, h = 2.2);      // prises pour l'ouvrir
  }
}
module essai() difference() { union() { translate([-24, -29, 0]) cube([48, 51, T]); poche(); } percage(); }

// pour controler : ecrans, fiches, carte et prise a leur place
module ecran_faux() { translate([0, 0, 2.01]) cylinder(d = e_verre, h = e_verre_ep); translate([-e_l / 2, e_l / 2 - e_h, T + 0.01]) cube([e_l, e_h, e_ep - 0.02]); translate([-9, e_l / 2 - e_h, bz]) cube([18, 3, 16]); }
module facade_en_place() translate([0, ry + 0.2, fond + 0.1]) rotate([90, 0, 180]) children();
module barrettes_en_place() for (s = [-1, 1]) translate([s * ecart / 2, yc - 6.3, bz + 4.65]) mirror([0, 0, 1]) barrette();
module materiel() {
  facade_en_place() for (s = [-1, 1]) translate([s * ecart / 2, yc, 0]) ecran_faux();
  zb = fond + 6.6; translate([-c_l / 2, Y1 - c_long - 0.1, zb + 0.02]) cube([c_l, c_long, c_ep]); translate([-4.5, Y1 - 6, zb - 3.2]) cube([9, 5.9, 3.2]);
  translate([-6.2, Y1 + 0.1, zb - 1.6 - 3.5]) cube([12.4, 20, 7]);
  for (s = [-1, 1]) translate([s * 7.62 - 1.27, Y1 - c_long + 1, zb + c_ep + 0.05]) cube([2.54, 20.3, 14]);
}
module couvercle_en_place() translate([0, 0, haut + 2.02]) mirror([0, 0, 1]) couvercle();

if (piece == "bac") bac();
if (piece == "facade") facade();
if (piece == "barrettes") for (i = [0, 1]) translate([0, i * 26, 0]) barrette();
if (piece == "couvercle") couvercle();
if (piece == "essai") essai();
if (piece == "tout") { color("#5b3a95") bac(); color("#ffcb2e") facade_en_place() facade(); color("orange") facade_en_place() barrettes_en_place(); color("#222") materiel(); }
if (piece == "controle") { intersection() { union() { bac(); facade_en_place() facade(); facade_en_place() barrettes_en_place(); couvercle_en_place(); } materiel(); }
  intersection() { bac(); facade_en_place() { facade(); barrettes_en_place(); } } intersection() { couvercle_en_place(); union() { bac(); facade_en_place() { facade(); barrettes_en_place(); } } } intersection() { facade(); barrettes_en_place(); } }

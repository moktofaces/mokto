// Mokto Figurine : transforme n'importe quelle forme PLEINE en figurine creuse a monter.
//   tete avant (ecran) + tete arriere (couvercle) + corps (ESP32) + fond (rails et prise USB) + 2 clips
// A garder dans le meme dossier que mokto-clip.scad, qui contient les mesures de l'ecran.
//
// Ton modele : mets le STL a cote de ce fichier, ecris son nom dans "fichier", puis regle hauteur et decalage
// avec la piece "controle" : tout ce qui est rouge doit rester cache dans la forme.
include <mokto-clip.scad>
piece_clip = "aucune";

/* [Piece a afficher] */
piece = "tout"; // [tout, controle, tete_avant, tete_arriere, corps, fond, clips]

/* [Ton modele] */
fichier = "";        // par exemple "perso.stl" ; vide = personnage d'exemple
hauteur = 132;       // hauteur totale voulue
tourne = 0;          // pour que le visage regarde vers l'avant (-y)
decale = [0, 0, 0];  // pour centrer le modele et le poser a z = 0

/* [Position du noyau] */
cou_z = 56;          // hauteur de la coupe entre le corps et la tete
ecran_z = 88;        // hauteur du centre de l'ecran, au moins cou_z + 32
face_y = -24;        // position de la facade de l'ecran
arriere = 8;         // creux dans la tete arriere

/* [SuperMini, en mm] */
carte_larg = 18; carte_long = 22.5; carte_ep = 1.0;
// La carte se glisse dans le fond, Dupont branches vers le haut, composants vers le bas, prise USB vers l'arriere.

$fn = 72;
corps_d = 52;        // creux du corps
corps_h = 30;        // hauteur de ce creux, puis cone a 45 degres, imprimable sans support
pcb_z = 6.8; carte_y = 24.1;
G = 400;

module forme() if (fichier == "") exemple(); else translate(decale) rotate([0, 0, tourne]) resize([0, 0, hauteur], auto = true) import(fichier);
module exemple() {                                   // Spore, le champignon
  difference() {
    union() {
      rotate_extrude($fn = 96) polygon([[0, 0], [33, 0], [35, 4], [35.5, 12], [34.5, 22], [32, 32], [28, 42], [24, 50], [22, 57], [0, 57]]);
      hull() for (x = [-19, 19], y = [-15, 13], z = [-20, 20]) translate([x, y, 88 + z]) rotate([x + 3.7, y + z * 1.3, z + 1.1]) sphere(12, $fn = 60);
      for (s = [-1, 1]) { translate([s * 15, -27, 0]) scale([1, 1.15, .8]) sphere(10); hull() { translate([s * 31, -6, 40]) sphere(6); translate([s * 37, -13, 25]) rotate([17, 23, 9]) sphere(6.5); } }
      intersection() { translate([0, -3, 108]) scale([48, 43, 27]) sphere(1, $fn = 96); translate([-G / 2, -G / 2, 109]) cube(G); }
      translate([0, -3, 109]) scale([48, 43, 5]) sphere(1, $fn = 96);
      for (p = [[0, -62, 8], [75, -48, 6], [-75, -48, 6], [150, -55, 7], [-140, -35, 8], [30, -20, 6]]) translate([0, -3, 108]) scale([48, 43, 27]) rotate([0, 0, p[0]]) rotate([p[1], 0, 0]) translate([0, -1, 0]) scale([p[2] / 48, .05, p[2] / 34]) sphere(1);
    }
    translate([-G / 2, -G / 2, -G]) cube(G);
  }
}
module ecran() translate([0, face_y, ecran_z]) rotate([-90, 0, 0]) children();
module passage() translate([0, 0, cou_z - 12]) cylinder(d = 20, h = ecran_z - cou_z - 8);          // fils entre la tete et le corps
module emboitement(j = 0) { translate([0, 0, cou_z - 1]) cylinder(d = 26 + 2 * j, h = 6 + j); translate([-1.5 - j, -14.5 - j, cou_z - 1]) cube([3 + 2 * j, 4, 6 + j]); }
module creux_corps() {
  translate([0, 0, -1]) cylinder(d = corps_d, h = corps_h + 1);
  translate([0, 0, corps_h - 0.01]) cylinder(d1 = corps_d, d2 = 20, h = (corps_d - 20) / 2);
  passage();
  rotate_extrude() translate([corps_d / 2 - 0.5, 8]) polygon([[0, -1.2], [1, -0.2], [1, 0.2], [0, 1.2]]);   // gorge ou le fond s'accroche
  translate([-7, 0, -1]) cube([14, G, 15]);          // prise USB
}
module creux_tete() {
  ecran() mokto_reserve(-face_y + 0.01);
  translate([-socle_l / 2 + 3, -0.01, ecran_z - socle_h / 2 + 3]) cube([socle_l - 6, arriere, socle_h - 6]);
  passage(); emboitement(0.25);
}
module tete() difference() { intersection() { forme(); translate([-G / 2, -G / 2, cou_z]) cube(G); } creux_tete(); }
module tete_avant() {
  intersection() { tete(); translate([-G / 2, -G, 0]) cube(G); }
  ecran() mokto_socle();
}
module tete_arriere() difference() {
  union() {
    intersection() { tete(); translate([-G / 2, 0, 0]) cube(G); }
    translate([-socle_l / 2 + 0.25, -3.5, ecran_z - socle_h / 2 + 0.25]) difference() {          // levre qui entre dans la tete avant
      cube([socle_l - 0.5, 3.6, socle_h - 0.5]); translate([1.8, -1, 1.8]) cube([socle_l - 4.1, 6, socle_h - 4.1]);
    }
    for (s = [-1, 1]) translate([s * (socle_l / 2 - 1.65) - 1.4, -0.1, ecran_z - 15]) cube([2.8, 0.2, 30]);
  }
  passage();
}
module corps() difference() {
  union() { intersection() { forme(); translate([-G / 2, -G / 2, 0]) cube([G, G, cou_z]); } emboitement(); }
  creux_corps();
}
module fond() {
  y0 = carte_y - carte_long;
  difference() { cylinder(d = corps_d - 0.4, h = 3); translate([-7, corps_d / 2 - 6, -1]) cube([14, 10, 10]); }
  intersection() {
    cylinder(d = corps_d - 0.6, h = 40);
    mokto_rails(carte_larg, carte_ep, y0, y0 + carte_long - 0.8, 2.9, pcb_z);
  }
  for (a = [180, 270, 360]) rotate([0, 0, a]) intersection() {                                    // trois languettes a declic
    rotate_extrude() translate([corps_d / 2 - 2, 2.9]) polygon([[0, 0], [1.8, 0], [1.8, 4], [2.25, 5], [1.8, 6.1], [1, 7], [0, 7]]);
    translate([0, -7, 0]) cube([40, 14, 20]);
  }
}
module clips() ecran() mokto_clips_en_place();

if (piece == "tout") { corps(); fond(); tete_avant(); tete_arriere(); color("orange") clips(); }
if (piece == "controle") { %forme(); color("red") { difference() { creux_tete(); ecran() translate([0, 0, -20]) cylinder(d = 45, h = 20.1); } difference() { creux_corps(); translate([-8, corps_d / 2, -2]) cube([16, G, 20]); } } }
if (piece == "corps") corps();
if (piece == "fond") fond();
if (piece == "tete_avant") tete_avant();
if (piece == "tete_arriere") tete_arriere();
if (piece == "clips") mokto_clips_a_imprimer();

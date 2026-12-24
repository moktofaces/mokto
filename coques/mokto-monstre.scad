// Coque Mokto "Monstre a cornes" pour ecran rond 1,28" (GC9A01).
// A garder dans le meme dossier que mokto-clip.scad, qui contient les mesures de l'ecran et les clips.
// MESURE TON ECRAN avant d'imprimer : les modules changent d'un vendeur a l'autre.

/* [Piece a afficher] */
piece = "tout"; // [tout, jauge, corps, dos, clips, cornes]

/* [Carte] */
carte = "supermini"; // [supermini:SuperMini C3 S3 ou C6, devkit:ESP32-S3 ou ESP32 a deux rangees]

include <mokto-clip.scad>
piece_clip = "aucune";

/* [SuperMini, en mm] */
carte_larg = 18;     // largeur de la carte
carte_long = 22.5;   // longueur du circuit, sans la prise USB
carte_ep = 1.0;      // epaisseur du circuit
// La carte se glisse par l'arriere, Dupont branches vers le haut, composants et prise USB vers le bas.

/* [Reglages] */
paroi = 2.4;
profondeur = 48;
cornes = true;

$fn = 72;
carte_h = carte == "devkit" ? 64 : 26;
L = max(52, circuit_l + 2 * paroi + 9.4);           // largeur
H = max(56, carte_h + 2 * paroi + 9);               // hauteur
P = profondeur;
Z = H - 27;                                         // hauteur du centre de l'ecran
R = 13;                                             // arrondi

module arrondi(l, p, h, r) translate([0, 0, 0]) hull()
  for (x = [-1, 1], z = [r, h - r]) translate([x * (l / 2 - r), 0, z]) rotate([-90, 0, 0]) cylinder(r = r, h = p);
module bloc(l, p, h, r, b) hull() {                  // aretes avant adoucies
  translate([0, b, 0]) arrondi(l, p - b, h, r);
  translate([0, 0, b]) arrondi(l - 2 * b, p, h - 2 * b, r - b / 2);
}
module percage_ecran() translate([0, 0, Z]) rotate([-90, 0, 0]) mokto_percage();
module rails() mokto_rails(carte_larg, carte_ep, P - 0.2 - carte_long, P - 5.6, 0, 6.2);   // le dos bloque la carte
module corps() difference() {
  union() {
    bloc(L, P, H, R, 3);
    for (s = [-1, 1]) hull() {                       // pieds
      translate([s * 13, 11, 0]) cylinder(r = 9.5, h = 3);
      translate([s * 13, 11, 0]) cylinder(r = 7.5, h = 8);
      translate([s * 13, 26, 0]) cylinder(r = 9, h = 3);
    }
  }
  difference() {                                     // interieur, ouvert a l'arriere
    translate([0, avant, paroi]) arrondi(L - 2 * paroi, P, H - 2 * paroi, R - paroi);
    translate([0, 0, Z]) rotate([-90, 0, 0]) mokto_ergots();
    if (carte == "supermini") rails();
  }
  percage_ecran();
  if (cornes) for (s = [-1, 1]) translate([s * (L / 2 - 14), P * 0.42, 0]) {
    translate([0, 0, H - paroi - 3]) cylinder(d = 6 + jeu, h = 20);      // tenon
    translate([0, 0, H - 1.2]) cylinder(d = 15.8, h = 20);               // assise de la corne
  }
}
module dos() {
  difference() {
    union() {
      arrondi(L, 2.4, H, R);
      translate([0, -5, paroi + jeu]) difference() {
        arrondi(L - 2 * paroi - 2 * jeu, 5.01, H - 2 * paroi - 2 * jeu, R - paroi - jeu);
        translate([0, -1, 1.8]) arrondi(L - 2 * paroi - 2 * jeu - 3.6, 8, H - 2 * paroi - 2 * jeu - 3.6, R - paroi - jeu - 1.8);
      }
    }
    translate([-7, -10, -1]) cube([14, 20, 14]);       // passage du cable USB
    for (i = [-2:2]) translate([i * 6 - 1.2, -1, H - 26]) cube([2.4, 6, 14]);   // aeration
  }
}
module corne(s) {
  n = 14; function c(i) = [s * (sin(i / n * 75) * 9 + i * 0.35), 0, i / n * 26]; function r(i) = 6.4 * pow(1 - i / n, 0.75) + 0.7;
  difference() {
    for (i = [0:n - 1]) hull() { translate(c(i)) sphere(r(i), $fn = 40); translate(c(i + 1)) sphere(r(i + 1), $fn = 40); }
    translate([-30, -30, -20]) cube([60, 60, 20]);
  }
  translate([0, 0, -6]) cylinder(d1 = 5.2, d2 = 6 - jeu, h = 6.5);
}
module jauge() intersection() {                      // facade seule : 15 minutes d'impression pour verifier l'ajustement
  corps(); translate([-L / 2 + 3, -1, Z - 25]) cube([L - 6, 1 + avant + circuit_ep + 4, 50]);
}
if (piece == "tout") {
  corps(); translate([0, P, 0]) dos(); translate([0, 0, Z]) rotate([-90, 0, 0]) mokto_clips_en_place();
  if (cornes) for (s = [-1, 1]) translate([s * (L / 2 - 14), P * 0.42, H - 1.2]) corne(s);
}
if (piece == "corps") translate([0, 0, 0]) rotate([90, 0, 0]) corps();
if (piece == "jauge") rotate([90, 0, 0]) jauge();
if (piece == "dos") rotate([-90, 0, 0]) dos();
if (piece == "clips") mokto_clips_a_imprimer();
if (piece == "cornes") for (s = [-1, 1]) translate([s * 14, 0, 0]) corne(s);

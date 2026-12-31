// Mokto : moteur de visages lisses, 240 x 240. Meme calcul entier que moteur.js du site.
// Aucune image complete en memoire : chaque ligne est calculee puis envoyee a l'ecran.
#pragma once
#pragma GCC optimize("O3")
#include <stdint.h>
#include <string.h>
#include <stdlib.h>
#include <math.h>

enum { NEUTRE, CONTENT, FACHE, SURPRIS, DODO, NB_HUMEURS };          // numeros officiels : ils ne changent jamais
static const int N = 240;
static const int STYLES = 30;                // styles de bouche ; un style plus recent que ce programme devient « petite ronde »
static const uint32_t POILS = 1u << 8 | 1u << 16 | 1u << 21 | 1u << 22 | 1u << 24 | 1u << 26 | 1u << 28 | 1u << 29;      // ceux ou quelque chose se dessine par-dessus (POIL, dans moteur.js)

#pragma pack(push, 1)
struct Oeil   { uint8_t x, y, rx, ry; int8_t cote; uint8_t ri, fente, lueur; uint32_t blanc, iris, paup, trt; };   // 24 octets, unites de 2 pixels
struct Bouche { uint8_t x, y, w, style, actif, lueur, ep, haut; uint32_t trt, dedans, dent, langue; };             // 24 octets ; actif : 0 sans bouche, 1 oui, 50 a 200 oui et taille des dents en % ; ep, haut : epaisseur et hauteur en %, 0 = 100
struct Visage { char nom[32]; uint32_t pal[32]; uint8_t nbYeux, grain, res0[2]; Oeil yeux[4]; Bouche bouche; uint32_t fond, devant, calques[4], cercle[2], jeux; };  // 320 octets ; cercle : couleurs du cerclage, celle du personnage puis une autre, + 0x1000000 si elles sont donnees ; calques : position des yeux en calques (YeuxC) ; jeux : position des yeux qui changent avec l'humeur (un nombre, puis des JeuC), 0 = aucun, 0 = oeil classique ; grain : taille des pixels des yeux et de la bouche, 1, 2, 4 ou 8
struct Humeur {                              // une humeur est une fiche de reglages, officielle ou custom : 64 octets
  char code[16], nom[24];                    // code : "content" ou "k7x2p9" ; nom affiche
  uint8_t num, base, drapeaux, forme;        // num : 255 = custom ; base : officielle de secours ; forme de pupille : 0 ronde, 1 coeur
  uint8_t haut, bas; int8_t incl, sourire; uint8_t ouvert, large, pupille; int8_t oeil;      // paupieres, bouche, pupille en centiemes (sourire et ouvert en dixiemes) ; oeil : en ferme un seul
  int8_t rx, ry; uint8_t regard, clin, vitesse, souffle, souffleV, duree, alea, poids, nbEtapes, etape;   // regard, clignements, rythme, duree en dixiemes de seconde, chances en automatique
};
struct Etape {                               // une etape d'une humeur animee : 16 octets
  uint8_t haut, bas; int8_t incl, sourire; uint8_t ouvert, large, pupille; int8_t oeil, rx, ry;      // comme dans Humeur
  uint8_t tenue, passage, effet; int8_t bx, coin; uint8_t tire;      // dixiemes de seconde ; effet : 0 doux, 1 sec, 2 rebond, 3 tremblement ; la bouche : de cote, en coin, langue tiree, en centiemes
};
struct Alias { char de[16], vers[16]; };     // ancien code d'une custom devenue officielle
struct Pack {
  char magie[4]; uint8_t nb, sclk, mosi, dc, cs, rst, bl, inverse;
  char ssid[33], mdp[65]; uint8_t rotation, cs2; char nom[24]; uint8_t nbHumeurs, nbAlias, nbEtapes, res1; uint32_t humeurs, alias, etapes;   // cs2 : broche CS du deuxieme ecran + 1, 0 = un seul ecran ; nom : a l'octet 112, vide = nom automatique ; humeurs : a l'octet 136
  uint32_t taille; char code[16]; uint32_t jeton;        // a l'octet 152 : taille du paquet, code de l'envoi par wifi, nombre tire au hasard a chaque envoi
  uint8_t annexe[12]; uint32_t fondYeux;     // annexe : pour le site seulement ; fondYeux, a l'octet 188 : derriere un oeil seul. 0 noir, une couleur + 0x1000000, ou FOND_PERSO
  uint8_t res[256 - 12 - 33 - 65 - 2 - 24 - 16 - 24 - 16];
  uint32_t debut[32];                        // position de chaque visage
};
#pragma pack(pop)
static_assert(sizeof(Visage) == 320 && sizeof(Pack) == 384 && sizeof(Humeur) == 64 && sizeof(Etape) == 16 && sizeof(Alias) == 32, "format");

static const uint32_t FOND_NOIR = 0x1000000, FOND_PERSO = 0x2000000;      // derriere un oeil seul : une couleur unie, ou le visage agrandi
enum { SANS_FENTE = 1, BOUCHE_FERMEE = 2, UNE_FOIS = 4 };  // drapeaux
static const Humeur OFFICIELLES[NB_HUMEURS] = {          // les memes fiches que dans moteur.js
  { "neutre",  "Neutre",           0, 0, 0, 0,   10,  0,  0,  30,   0, 100, 55, 0,  0, 0, 100, 10, 9,  0,  0, 50, 50, 3, 0, 0 },
  { "content", "Content",          1, 1, 0, 0,    2, 26,  0, 100,  90, 110, 55, 0,  0, 0, 100, 10, 9,  0,  0, 50, 50, 2, 0, 0 },
  { "fache",   "F\xC3\xA2" "ch\xC3\xA9", 2, 2, 0, 0,   20,  6, 55, -80,  40, 100, 55, 0,  0, 0, 100, 10, 9,  0,  0, 50, 50, 1, 0, 0 },
  { "surpris", "Surpris",          3, 3, SANS_FENTE, 0,   0,  0,  0,   0, 140,  50, 40, 0,  0, 0, 100, 10, 9,  0,  0, 25,  0, 1, 0, 0 },
  { "dodo",    "Dodo",             4, 4, BOUCHE_FERMEE, 0, 100, 0, 0,  20,  30,  40, 55, 0,  0, 0,   0, 10, 9, 20, 18, 50, 50, 1, 0, 0 },
};

// lumiere pleine (lueur 2) : l'oeil est une lampe, sans pupille ni paupiere ; sa couleur suit l'humeur (numero de base), au neutre c'est le blanc de l'oeil
static const uint32_t TEINTES[NB_HUMEURS] = { 0, 0x4CF08C, 0xFF2814, 0x28D2FF, 0x1E3C96 }, FONDU = 500;

static inline uint32_t mix(uint32_t a, uint32_t b, int t) {
  return ((((a & 0xFF00FF) * (256 - t) + (b & 0xFF00FF) * t) >> 8) & 0xFF00FF) | ((((a >> 8 & 255) * (256 - t) + (b >> 8 & 255) * t) >> 8) << 8);
}
static inline uint32_t mel(uint32_t a, uint32_t b, int t) { return t <= 0 ? a : t >= 256 ? b : mix(a, b, t); }      // mix, sans calcul aux deux bouts
static inline int borne(int v) { return v < 0 ? 0 : v > 256 ? 256 : v; }
static inline uint32_t racine(uint32_t n) { uint32_t r = 0, b = 1u << 30; while (b > n) b >>= 2; while (b) { if (n >= r + b) { n -= r + b; r = (r >> 1) + b; } else r >>= 1; b >>= 2; } return r; }      // entiere : le C3 et le C6 n'ont pas de calcul a virgule
static inline int couv(int d) { return borne(d * 16 + 128); }      // distance en 1/16 de pixel -> opacite
static inline int disque(int n, int m) { return n <= -8 * m ? 0 : n >= 8 * m ? 256 : couv(n / m); }      // couv(n / m), ne divise que sur le bord

// ---- yeux en calques : le meme rendu que public/yeux/calques.js, en entiers, a quelques niveaux de couleur pres sur les bords ----
// Le bloc est ecrit par public/yeux/carte.js, juste apres le visage. Il est lu tel quel dans la flash.
#pragma pack(push, 1)
struct YeuxC { uint8_t version, nb; int8_t base, dernier; uint8_t ecrase, res[3]; float brx, bry, bsuit, ep, kh, kb, ki, courbe, maxi, pas; uint32_t coul, bord, taille; };      // 60 octets ; base, dernier : premier et dernier calque coupes par les paupieres ; couleur 0xFFFFFFFF = aucune
struct CalqueC {                             // 88 octets
  uint8_t forme, drapeaux; int8_t dans; uint8_t nbLiens; uint16_t n, h;      // n, h : nombre de points, ou cases en largeur et en hauteur
  float x, y, rot, op, suit, pas, halo, etx, ety, a, b, c, ext, demi, ep; uint32_t coul, cont, deg, liens, donnees;
};
struct JeuC { char code[16]; uint32_t calques[4]; };      // 32 octets : les yeux d'une humeur, ranges comme dans Visage ; 0 = classique
struct LienC { uint8_t si, alors, res[2]; float fois, autour; };      // 12 octets : propriete += fois * (variable - autour)
#pragma pack(pop)
static_assert(sizeof(YeuxC) == 60 && sizeof(CalqueC) == 88 && sizeof(LienC) == 12 && sizeof(JeuC) == 32, "format");
enum { C_ROND, C_RECT, C_ANNEAU, C_POLY, C_PIXELS };
enum { C_PAUPIERE = 1, C_MIROIR = 2, C_LUEUR = 4, C_CONTOUR = 8, C_DEGRADE = 16, C_RADIAL = 32, C_LARGE = 64 };
static const int MAXC = 16, MAXARETES = 256;      // calques par oeil, aretes de polygone par visage

static inline const JeuC *trouverJeu(const Visage &v, const char *code) {      // les yeux de cette humeur, ou rien : ceux de tous les jours. Le site a deja range chaque humeur du paquet sous son code.
  if (!v.jeux) return nullptr; const uint8_t *p = (const uint8_t *)&v + v.jeux; const JeuC *j = (const JeuC *)(p + 4);
  for (uint32_t n = *(const uint32_t *)p; n--; j++) if (!strncmp(j->code, code, 16)) return j;
  return nullptr;
}
static inline const YeuxC *yeuxC(uint32_t o, const Visage &source) { const YeuxC *c = (const YeuxC *)((const uint8_t *)&source + o); return o && c->version == 1 ? c : nullptr; }
// les blocs d'un visage sont-ils entiers ? reste : octets lisibles depuis le debut du visage
static inline bool jeuValide(const Visage &v, const uint32_t *calques, uint32_t reste) {
  uint32_t aretes = 0;
  for (int i = 0; i < 4; i++) {
    const uint32_t o = calques[i]; if (!o) continue;
    if (o & 3 || o < sizeof(Visage) || o > reste || reste - o < sizeof(YeuxC)) return false;
    const YeuxC &y = *(const YeuxC *)((const uint8_t *)&v + o); if (y.version != 1) continue;      // un format plus recent : l'oeil classique
    const uint32_t T = y.taille; if (T > reste - o || !y.nb || y.nb > MAXC || T < sizeof(YeuxC) + y.nb * sizeof(CalqueC) || y.base >= y.nb || y.dernier >= y.nb || !(y.brx >= 1 && y.bry >= 1)) return false;
    const CalqueC *l = (const CalqueC *)(&y + 1);
    for (int j = 0; j < y.nb; j++) {
      const CalqueC &c = l[j]; if (c.forme > C_PIXELS || c.dans >= j || c.dans < -1 || c.liens & 3 || c.liens > T || T - c.liens < c.nbLiens * sizeof(LienC)) return false;
      const LienC *k = (const LienC *)((const uint8_t *)&y + c.liens); for (int m = 0; m < c.nbLiens; m++) if (k[m].si > 14 || k[m].alors > 6) return false;
      if (c.forme < C_POLY) continue;
      const uint32_t d = c.forme == C_POLY ? c.n * 8 : c.drapeaux & C_LARGE ? 1024 + (uint32_t)c.n * c.h : 64 + (uint32_t)(c.n + 1) / 2 * c.h;
      if (c.donnees & 3 || c.donnees > T || T - c.donnees < d || c.n > 256 || c.h > 256 || !c.n) return false;
      if (c.forme == C_POLY) aretes += c.n; else if (!(c.a > 0) || !c.h) return false;
    }
  }
  return aretes <= MAXARETES;
}
static inline bool calquesValides(const Visage &v, uint32_t reste) {
  if (!jeuValide(v, v.calques, reste)) return false; if (!v.jeux) return true;
  if (v.jeux & 3 || v.jeux < sizeof(Visage) || v.jeux > reste - 4) return false;
  const uint8_t *p = (const uint8_t *)&v + v.jeux; const uint32_t n = *(const uint32_t *)p; const JeuC *j = (const JeuC *)(p + 4); if (n > 64 || reste - v.jeux - 4 < n * sizeof(JeuC)) return false;
  for (uint32_t i = 0; i < n; i++) if (!jeuValide(v, j[i].calques, reste)) return false;
  return true;
}

struct Couches {                             // calcule une fois par image ; alloue au premier visage qui en a besoin
  struct Arete { int32_t xa, ya, xb, yb, ua, wa, ub, wb, ex, ey, len; };      // ecran et repere du calque en 1/64 de pixel, direction en 1/16384
  struct Calque {
    uint8_t forme; int8_t dans; bool paupiere, garde, contour, degrade, radial, large; int x0, x1, y0, y1;      // garde : un autre calque a besoin de sa couverture
    int32_t u0, ux, uy, w0, wx, wy;          // position dans le calque : u = u0 + x * ux + y * uy, en 1/65536 de pixel (ou de case)
    int op, halo, ihalo, ep, a, b, c, dehors; uint32_t dedans2, dehors2, coul, cont, deg;
    int kx, ky, mx, my, idemi, demi, marge; int milieu, parPixel; uint16_t arete, n, h; const uint32_t *pal; const uint8_t *g; int demiCase;
  } q[4][MAXC];
  struct Yeux { int nb, base, dernier, x0, x1, y0, y1, bord, pas, hmax, bmin; int32_t dy; float cy, sk, pasU, dyU; uint32_t coul, bordC; } o[4];
  int16_t haut[4][N], bas[4][N];             // paupieres, une hauteur par colonne, en 1/32 de pixel depuis le centre de la boite
  uint16_t cov[MAXC][N], ouv[N], plein[N]; uint32_t halo[129], haloDe = 1, haloSur = 1;      // halo : ses couleurs sur un fond uni
  Arete ar[MAXARETES]; int nbAr;
};
static inline Couches *couches() { static Couches *c = nullptr; if (!c && (c = (Couches *)calloc(1, sizeof(Couches)))) for (int i = 0; i < N; i++) c->plein[i] = 256; return c; }      // un seul pour tous les moteurs : prepare et lu dans la foulee
static inline int couv6(int d) { return borne(d * 4 + 128); }      // distance en 1/64 de pixel -> opacite
struct Racine {                              // racine entiere (n < 2^31), en partant de celle du pixel d'a cote : pas de division, sauf quand elle a beaucoup change
  int r, ref = 0, inv = 0; Racine(int r0) : r(r0) {}
  int de(uint32_t n) {
    for (int i = 0; i < 24; i++) {
      if (r < 1) r = 1; if (abs(r - ref) > ref >> 4) { ref = r; inv = r > 1 ? 0x80000000u / r : 0x7FFFFFFF; }
      const int e = (int)((int64_t)(int32_t)(n - (uint32_t)r * r) * inv >> 32); if (e > r) { r *= 2; continue; } if (e < -(r >> 1)) { r >>= 1; continue; } r += e; if (e <= 24 && e >= -24) break;
    }
    return r;
  }
};

// ---- deux ecrans, un oeil sur chacun : le visage agrandi autour d'un oeil. Meme calcul que vue dans moteur.js ----
struct Vue { Visage v; const Visage *source; int pas; uint32_t fond; uint8_t X[N], Y[N], de[4]; };      // v : les yeux deplaces et agrandis ; X, Y : quel pixel du visage montre chaque pixel d'ecran ; de : le numero de chaque oeil dans le visage
static inline bool faireVue(Vue &u, const Visage &s, int cote, uint32_t fond = FOND_NOIR) {      // faux si le visage n'a pas d'yeux : il se montre en entier
  const int nb = s.nbYeux > 4 ? 4 : s.nbYeux; bool cc = false; for (int i = 0; i < nb; i++) if (s.yeux[i].cote == cote) cc = true;
  if (!nb) return false;
  int x0 = 999, x1 = -999, y0 = 999, y1 = -999, n = 0; bool calques = s.jeux != 0; u.v = s; u.source = &s; u.fond = fond; memset(u.v.calques, 0, sizeof u.v.calques);
  for (int i = 0; i < nb; i++) {
    const Oeil &e = s.yeux[i]; if (cc && e.cote != cote) continue; if (e.x - e.rx < x0) x0 = e.x - e.rx; if (e.x + e.rx > x1) x1 = e.x + e.rx; if (e.y - e.ry < y0) y0 = e.y - e.ry; if (e.y + e.ry > y1) y1 = e.y + e.ry;
    u.v.yeux[n] = e; u.de[n++] = i; if (s.calques[i]) calques = true;
  }
  const int cx = x0 + x1, cy = y0 + y1, w = x1 - x0 > y1 - y0 ? x1 - x0 : y1 - y0; int pas = w * 65536 / (calques ? 76 : 84); if (pas < 16384) pas = 16384; if (pas > 65536) pas = 65536;
  auto d = [&](int k) { k = (k * 65536 + (pas >> 1)) / pas; return (uint8_t)(k > 255 ? 255 : k); };
  for (int i = 0; i < n; i++) { Oeil &e = u.v.yeux[i]; e.x = 60 + (e.x * 2 - cx) * 32768 / pas; e.y = 60 + (e.y * 2 - cy) * 32768 / pas; e.rx = d(e.rx); e.ry = d(e.ry); if (e.ri > 1) e.ri = d(e.ri); }
  for (int i = 0; i < N; i++) { const int k = (2 * i + 1 - N) * (pas >> 1), a = (cx * 65536 + k) >> 16, b = (cy * 65536 + k) >> 16; u.X[i] = a < 0 ? 0 : a > N - 1 ? N - 1 : a; u.Y[i] = b < 0 ? 0 : b > N - 1 ? N - 1 : b; }
  u.pas = pas; u.v.nbYeux = n; u.v.bouche.actif = 0; const int g = s.grain > 1 ? s.grain * (pas <= 21845 ? 4 : pas <= 43690 ? 2 : 1) : 1; u.v.grain = g > 8 ? 8 : g; return true;
}

struct Moteur {
  int humeur = NEUTRE, nbFiches = NB_HUMEURS; const Humeur *fiches = OFFICIELLES, *jouee = nullptr; const Etape *etapes = nullptr; int nbEtapes = 0; uint32_t debut = 0;      // humeur : position dans les fiches
  const Humeur &fiche() const { return fiches[humeur >= 0 && humeur < nbFiches ? humeur : 0]; }
  uint32_t t = 0, finClin = 0, prochClin = 1500, prochRegard = 800, graine = 12345;
  float gx = 0, gy = 0, cgx = 0, cgy = 0, clin = 0;
  float p[8] = { .1f, 0, 0, 3, 0, 1, .55f, 0 };      // paupiere haute, basse, inclinaison, sourire, ouverture, largeur, pupille, oeil ferme
  float mv[3] = { 0, 0, 0 };                 // bouche d'une humeur animee : de cote, en coin, langue tiree
  struct PO { int x, y, rx, ry, ax, ay, rm, ix, iy, ri, inv, rp, invp, fente, coeur, h0, sl, hk, b0, bk, vi, vp; bool seul, plein, nu; uint32_t blanc, iris, sombre, paup, trt; } o[4];
  struct PB { int style, x, y0, y1, xa, xb, pas, n, r; int16_t haut[N], bas[N], dh[N], db[N], lg[N], oh[N], ob[N], lh[N], lb[N], lc[N]; int16_t hy[9], hh[9], hx[9]; uint32_t trt, dedans, dent, langue, rose; float fx; int fx16; bool tire; } b;
  int hp = 0, hc = 0;                        // humeurs de base, d'avant et du moment : couleur des lumieres pleines
  uint32_t cercle = 0;                       // cerclage de couleur au bord de l'ecran, + 0x1000000 ; 0 = plein ecran
  const Visage *vu = nullptr; const JeuC *jeu = nullptr; const Humeur *jeuDe = nullptr;      // les yeux du moment, choisis par l'humeur ; vu : remis a zero si les visages changent de place
  const Vue *vue = nullptr; int zoom = 0;    // un seul oeil, agrandi
  mutable uint8_t vd[N]; mutable uint32_t vs[N]; mutable bool vdv = false; mutable int vy = -1, vx0 = 0, vx1 = 0;      // la derniere ligne du visage, depliee, agrandie et en couleurs : elle sert souvent deux ou trois fois de suite
  int nb = 0, nbC = 0; bool enCalques[4] = {}; bool aBouche = false; const Bouche *bFaite = nullptr; float bP[6]; uint8_t bD = 0;      // bouche deja calculee, et avec quels reglages
  int g = 0, bord = 34, trait = 36; int16_t cx[N];      // taille des pixels, et centre de chacun en 1/16 : yeux et bouche sont calcules au centre
  int X0 = 0, Y0 = 0, X1 = N, Y1 = N;        // zone animee
  struct Rect { int16_t x0, y0, x1, y1; } zones[5]; int nbZones = 0;      // la meme en detail : chaque oeil, puis la bouche

  int hasard(int n) { graine = graine * 1664525u + 1013904223u; return (graine >> 16) % n; }
  static int ent(float v) { return (int)floorf(v + .5f); }
  int teinte() const { int h = fiche().base; return h < NB_HUMEURS ? h : 0; }
  uint32_t lampe(uint32_t blanc) const {     // couleur d'une lumiere pleine : fondu entre deux humeurs, baisse au clignement
    const uint32_t age = t - debut; const int th = jouee && age < FONDU ? age * 256 / FONDU : 256;
    return mix(mix(hp ? TEINTES[hp] : blanc, hc ? TEINTES[hc] : blanc, th), 0, ent(clin * 200));
  }
  uint32_t lueur(uint32_t k, bool oui) { return oui ? mix(0, k, ent((.94f + .06f * sinf(t * .004f)) * 256)) : k; }

  void preparer(const Vue &u) { vue = &u; vy = -1; calculer(u.v); }
  void preparer(const Visage &v) { vue = nullptr; calculer(v); }
  void calculer(const Visage &v) {           // calculs faits une fois par image
    const Humeur &fi = fiche(); const int gr = v.grain == 2 || v.grain == 4 || v.grain == 8 ? v.grain : 1, zo = vue ? vue->pas : 0;
    if (g != gr || zoom != zo) { g = gr; zoom = zo; for (int i = 0; i < N; i++) cx[i] = (i - i % g) * 16 + g * 8; bord = zo ? 2228224 / zo : 34; if (bord > 56) bord = 56; if (bord < g * 8) bord = g * 8; trait = zo ? 2359296 / zo : 36; if (trait > 140) trait = 140; if (trait < g * 12) trait = g * 12; bFaite = nullptr; }
    const Visage &src = vue ? *vue->source : v; if (vu != &src || (jeuDe != &fi && t - debut >= 110)) { vu = &src; jeuDe = &fi; jeu = trouverJeu(src, fi.code); }      // les yeux changent quand les paupieres sont fermees
    nb = v.nbYeux > 4 ? 4 : v.nbYeux; X0 = Y0 = N; X1 = Y1 = 0; nbZones = 0; nbC = 0;
    for (int i = 0; i < nb; i++) {
      if ((enCalques[i] = preparerCalques(v, i))) continue;
      const Oeil &e = v.yeux[i]; PO &q = o[i]; q.nu = e.ri <= 1; float p0 = p[0], p1 = p[1]; if (q.nu) { p0 = p0 * 2.2f; if (p0 > 1) p0 = 1; p1 = p1 * 1.5f; if (p1 > .6f) p1 = .6f; }      // sans iris, le blanc seul porte l'expression : paupieres amplifiees
      float RX = e.rx * 32, RY = e.ry * 32, f = p0 + (p[7] * e.cote > 0 ? fabsf(p[7]) : 0); if (f < clin) f = clin; if (f > 1) f = 1;
      q.x = e.x * 32; q.y = e.y * 32; q.rx = RX; q.ry = RY; q.ax = 268435456.0f / (RX * RX); q.ay = 268435456.0f / (RY * RY); q.rm = RX < RY ? RX : RY;
      float ri = e.ri * 32, rp = ent(ri * p[6]); if (rp < 16) rp = 16;
      q.ri = ri; q.inv = 32768.0f / ri; q.rp = rp; q.invp = 32768.0f / rp; q.vi = 458752 / q.inv; q.vp = 458752 / q.invp; q.fente = e.fente && !(fi.drapeaux & SANS_FENTE) && !fi.forme; q.coeur = fi.forme == 1;
      q.ix = ent(gx * (RX - ri * .6f)); q.iy = ent(gy * (RY - ri * .6f));
      float s = f < .6f ? 0 : (f - .6f) / .4f; s = s * s * (3 - 2 * s);
      q.h0 = ent(RY * (-1.12f + f * 1.5f)); q.hk = ent(RY * (.22f - .5f * f)); q.sl = ent(p[2] * 256);
      float bas = RY * (1.12f - p1 * 1.7f), bk = p1 * RY * .9f;
      q.b0 = ent(bas + (q.h0 - bas) * s); q.bk = ent(bk + (-q.hk - bk) * s);
      q.seul = !e.cote; if (e.cote) q.sl *= -e.cote;
      q.plein = e.lueur == 2; q.blanc = lueur(q.plein ? lampe(e.blanc) : e.blanc, e.lueur); q.iris = e.iris; q.sombre = mix(e.iris, 0x08060C, 130); q.paup = e.paup; q.trt = e.trt;
      zone(e.x * 2 - e.rx * 2 - 4, e.y * 2 - e.ry * 2 - 4, e.x * 2 + e.rx * 2 + 4, e.y * 2 + e.ry * 2 + 4);
    }
    const Bouche &m = v.bouche; aBouche = m.actif; if (!aBouche) return;
    const float E = (m.ep ? m.ep : 100) / 100.0f, HT = (m.haut ? m.haut : 100) / 100.0f, D = (m.actif > 1 ? m.actif : 100) / 100.0f;      // reglages de forme
    b.style = m.style < STYLES ? m.style : 11; b.fx = m.x * 2 + mv[0] * m.w; b.x = ent(b.fx); b.fx16 = ent(b.fx * 16); const int db1 = mv[0] != 0; b.tire = false; b.rose = m.langue != m.dedans ? m.langue : 0xFF7088; b.trt = b.style == 4 || b.style == 5 || b.style == 10 || b.style == 17 ? lueur(m.trt, m.lueur) : m.trt; b.dedans = lueur(m.dedans, m.lueur); b.dent = m.dent; b.langue = m.langue;
    float op = p[4] * 2 * HT, cour = p[3] * 2 * HT, Y = m.y * 2;
    if (b.style == 4 || b.style == 5) {                      // 4 = charbons, 5 = barres LED
      bFaite = nullptr;
      float pas = m.w * .5f * p[5]; int mx = 0;
      for (int i = -4; i <= 4; i++) {
        float q = i * i / 16.0f; b.hx[i + 4] = ent((b.fx + i * pas) * 16); b.hy[i + 4] = ent((Y + cour * .8f * (.5f - q) + mv[1] * .35f * pas * i) * 16);
        float h = b.style == 5 ? (p[4] > 2 ? fabsf(sinf(t * .006f + i * 1.7f)) * op * .45f : 0) + 2 : op * .5f * (1 - q);
        b.hh[i + 4] = ent(h * 16); if (b.hh[i + 4] > mx) mx = b.hh[i + 4];
      }
      b.pas = ent(pas * 16); if (b.pas < 1) b.pas = 1; b.r = ent((b.style == 5 ? (b.pas * 2 / 5 < 44 ? b.pas * 2 / 5 + 1 : 44) : 74) * E); if (g > 1 && b.r < g * 8) b.r = g * 8;
      int e = 28 + mx / 16 + (E > 1 || HT > 1 ? 16 : 0) + ent(fabsf(mv[1]) * 1.4f * pas); b.y0 = ((int)Y - e) & -g; b.y1 = ((int)Y + e + g - 1) & -g; b.xa = (((b.hx[0] - b.r) >> 4) - 2) & -g; b.xb = (((b.hx[8] + b.r) >> 4) + 2 + g) & -g; const int ex = (E > 1 ? 12 : 8) + db1; zone(b.x - ent(4 * pas) - ex, b.y0, b.x + ent(4 * pas) + ex, b.y1); return;
    }
    float w = m.w * 2 * p[5]; if (w < 8) w = 8; const float ep = (g * .6f > 3.2f ? g * .6f : 3.2f) * E; const int ex = (E > 1 ? ent(ep / 2) : 0) + db1; if (m.lueur && op < 12 && !(fi.drapeaux & BOUCHE_FERMEE)) op = 12;
    const float pen = mv[1] * .35f * w; b.tire = b.style == 9 || mv[2] > .02f;
    if (bFaite == &m && !memcmp(bP + 3, mv, sizeof mv) && bP[0] == p[3] && bP[1] == p[4] && bP[2] == p[5] && bD == fi.drapeaux) { zone(b.x - ent(w) - 6 - ex, b.y0, b.x + ent(w) + 6 + ex, b.y1); return; }      // rien n'a bouge : pas de racines carrees
    bFaite = &m; bP[0] = p[3]; bP[1] = p[4]; bP[2] = p[5]; memcpy(bP + 3, mv, sizeof mv); bD = fi.drapeaux; b.xa = N; b.xb = 0;
    float rond = op > 8 ? 1 - fabsf(p[3]) / 4 : 0; if (rond < 0) rond = 0;
    int lo = N * 16, hi = 0;
    if (b.style > 5 && b.style != 9) {       // les formes a part, meme calcul dans moteur.js
      const bool abso = b.style < 14 || POILS >> b.style & 1;       // dh et db : des hauteurs sur l'ecran, ou des tailles de dents
      for (int x = 0; x < N; x++) {
        b.oh[x] = 1; b.ob[x] = 0; b.dh[x] = 32; b.db[x] = -32; b.lg[x] = 0; b.haut[x] = b.bas[x] = 0; if (!(b.style > 20 ? forme3(b.style, x, w, ep, op, cour, Y, HT, D, m.langue != m.dedans, pen) : b.style > 11 ? forme2(b.style, x, w, ep, op, cour, Y, HT, D, m.langue != m.dedans, pen) : forme(b.style, x, w, ep, op, cour, Y, HT, D, m.langue != m.dedans, pen))) continue;
        if (b.tire) { const int l = tirer(b.style, x, w, ep, op, HT, Y + cour * .25f, pen); if (l > hi) hi = l; }
        if (x < b.xa) b.xa = x; b.xb = x + 1;
        if (b.oh[x] < b.ob[x]) { if (b.oh[x] < lo) lo = b.oh[x]; if (b.ob[x] > hi) hi = b.ob[x]; }
        if (abso && b.dh[x] < b.db[x]) { if (b.dh[x] < lo) lo = b.dh[x]; if (b.db[x] > hi) hi = b.db[x]; }
      }
      b.y0 = (lo / 16 - 2) & -g; b.y1 = (hi / 16 + 1 + g) & -g; zone(b.x - ent(w) - 6 - ex, b.y0, b.x + ent(w) + 6 + ex, b.y1); return;
    }
    for (int x = 0; x < N; x++) {
      float d = cx[x] / 16.0f - b.fx, a = fabsf(d); b.oh[x] = 1; b.ob[x] = 0; if (a > w + ep) continue;
      if (x < b.xa) b.xa = x; b.xb = x + 1;
      float c = a > w ? w : a, q = c * c / (w * w), arc = sqrtf(1 - q) * .5f * rond, s = cour * (.5f - q), pente = fabsf(cour * 2 * c / (w * w));
      float k = op > 8 ? .6f : 1, y = Y + pen * limite(d / w), H = y - op * .3f + s * k - op * arc, B = y - op * .3f + s + op * ((1 - q) * (1 - rond) + arc);
      float e = a > w + .001f ? sqrtf(ep * ep - (a - w) * (a - w)) : ep * sqrtf(1 + pente * pente);
      b.haut[x] = ent(H * 16); b.bas[x] = ent(B * 16); b.oh[x] = ent((H - e) * 16); b.ob[x] = ent((B + e) * 16);
      float dh = 0, db = 0, lg = 0;
      if (b.style == 1) dh = 9 * D;
      if (b.style == 2) { float z = 1 - fabsf(a - w * .55f) / (9 * D); db = z > 0 ? z * 18 * D : 0; }
      if (b.style == 3) { float mi = 20 * D, z = fmodf(d + mi * 24, mi * 2), l = z < mi ? z : z - mi; float g = l < 3 * D || l > 17 * D ? 0 : 11 * D; if (z < mi) dh = g; else db = g; }
      if (m.langue != m.dedans && c < w * .62f) lg = op * .45f * sqrtf(1 - c * c / (w * w * .3844f));
      b.dh[x] = ent(dh * 16); b.db[x] = ent(db * 16); b.lg[x] = ent(lg * 16);
      int oh = b.oh[x] - (b.style == 2 ? b.db[x] : 0); if (oh < lo) lo = oh; if (b.ob[x] > hi) hi = b.ob[x]; if (b.tire) { const int l = tirer(b.style, x, w, ep, op, HT, Y + cour * .25f, pen); if (l > hi) hi = l; }
    }
    b.y0 = (lo / 16 - 2) & -g; b.y1 = (hi / 16 + 1 + g) & -g; zone(b.x - ent(w) - 6 - ex, b.y0, b.x + ent(w) + 6 + ex, b.y1);
  }
  // une colonne de la langue tiree : lh son haut, lb son bas, lc le bas de son contour ; toujours sortie pour le style 9, ailleurs c'est l'humeur qui la sort
  int tirer(int st, int x, float w, float ep, float op, float HT, float Y, float pen) {
    const float tire = mv[2], a = abs(cx[x] - b.fx16), tw = w * (st == 8 || st == 11 || st == 12 ? .3f : .4f), r = st == 9 || tire > .25f ? 1 : tire * 4, tl = tw * (.7f + (op < 20 ? op : 20) * .02f) * HT * 1.1f * (st == 9 ? 1 + .6f * tire : 1.3f * tire), v = a / ent(tw * 16), z = a / ent((tw + ep * r) * 16); const int h = b.haut[x], s = b.bas[x], j = st == 6 || st == 10 || st == 14 || st == 15 || st == 17 ? ent((Y + pen * limite((cx[x] / 16.0f - b.fx) / w)) * 16) : s;      // j : d'ou pend la langue ; une ligne droite sous les levres en vagues
    b.lh[x] = s - ent((s - h) * .5f * r); b.lb[x] = b.lc[x] = -32;
    if (v < 1) { const int l = j + ent(tl * 16 * sqrtf(1 - v * v)); b.lb[x] = l > s ? l : s; }
    if (z < 1) { const int l = j + ent((tl + ep * r) * 16 * sqrtf(1 - z * z)); b.lc[x] = l > s ? l : s; }
    return b.lc[x];
  }
  // une colonne des bouches a part : 6 chat, 7 bec, 8 moustache, 10 zigzag, 11 ronde ; faux si elle est vide
  bool forme(int st, int x, float w, float ep, float op, float cour, float Y, float HT, float D, bool lang, float pen) {
    const float d = cx[x] / 16.0f - b.fx, a = fabsf(d); Y += pen * limite(d / w); float H, B, e, lg = 0;
    if (st >= 11) {
      float rw = w * .45f, rh = w * .3f * HT + op * .35f; if (rw < 5) rw = 5; if (rh < 3) rh = 3; if (a > rw + ep) return false;
      const float c = a < rw ? a : rw, q = c * c / (rw * rw), z = a / (rw + ep), s = Y + cour * .3f * (.5f - q), i = rh * sqrtf(1 - q), o = (rh + ep) * sqrtf(1 - z * z); H = s - i; B = s + i; e = o - i;
      if (lang && a < rw * .7f) lg = rh * .8f * sqrtf(1 - a * a / (rw * rw * .49f));
    } else if (st == 8) {                    // la moustache (dh, db) cache le haut d'une petite bouche
      const float th = w * .2f * HT, w2 = w * .5f; if (a > w && a > w2 + ep) return false;
      if (a <= w) { const float u = a / w, q = u * u, l = Y + th * 2.2f * u * (1 - u) - th * 1.6f * q * u - cour * .35f * q, h = th * (1 - q) * (.55f + 1.3f * u); b.dh[x] = ent((l - h) * 16); b.db[x] = ent((l + h) * 16); }
      if (a > w2 + ep) return true;
      const float c = a < w2 ? a : w2, q = c * c / (w2 * w2), pente = fabsf(cour * c / (w2 * w2)); H = Y + th * 1.5f + 3 + cour * .5f * (.5f - q); B = H + op * .6f * (1 - q); e = a > w2 + .001f ? sqrtf(ep * ep - (a - w2) * (a - w2)) : ep * sqrtf(1 + pente * pente);
    } else {
      if (a > w + ep) return false;
      const float c = a < w ? a : w, u = c / w, q = c * c / (w * w); float pente;
      if (st == 6) {
        const float v = 2 * u - 1, lob = w * .32f * HT; H = Y + cour * .5f * (.5f - q) + lob * (.5f - v * v); B = H; pente = fabsf(4 * v * lob / w + cour * c / (w * w));
        if (c < w * .62f) { const float z = 1 - c * c / (w * w * .3844f); B = H + op * z; if (lang) lg = op * .5f * z; }
      } else if (st == 7) {                  // le bec (dh, db), fendu de haut en bas
        const float k = (1 - u) * (1 + .6f * u); H = Y + cour * .6f * (.5f - q); B = H + op * .8f * (1 - q); b.dh[x] = ent((H - w * .55f * HT * k) * 16); b.db[x] = ent((B + w * .3f * HT * k) * 16); pente = .55f * HT * (.4f + 1.2f * u);
      } else {
        const float per = 28 * D < 8 ? 8 : 28 * D, z = fmodf(d + per * 60, per) / per, l = Y + cour * (.5f - q) + 7 * HT * (z < .5f ? 4 * z - 1 : 3 - 4 * z), o = op * .4f * (1 - q); H = l - o; B = l + o; pente = 28 * HT / per;
      }
      e = a > w + .001f ? sqrtf(ep * ep - (a - w) * (a - w)) : ep * sqrtf(1 + pente * pente);
    }
    b.haut[x] = ent(H * 16); b.bas[x] = ent(B * 16); b.lg[x] = ent(lg * 16);
    if (st == 7) { b.oh[x] = (b.haut[x] < b.dh[x] ? b.haut[x] : b.dh[x]) - ent(e * 16); b.ob[x] = (b.bas[x] > b.db[x] ? b.bas[x] : b.db[x]) + ent(e * 16); } else { b.oh[x] = ent((H - e) * 16); b.ob[x] = ent((B + e) * 16); }
    return true;
  }
  // les bouches 12 a 20 : 12 coeur, 13 levres, 14 cousue, 15 dents serrees, 16 lapin, 17 vague, 18 requin, 19 grand rire, 20 en coin
  static int imin(int a, int b) { return a < b ? a : b; }
  static int imax(int a, int b) { return a > b ? a : b; }
  bool forme2(int st, int x, float w, float ep, float op, float cour, float Y, float HT, float D, bool lang, float pen) {
    const float d = cx[x] / 16.0f - b.fx, a = fabsf(d), w1 = w + ep, c = fminf(a, w), u = c / w, q = u * u, t = limite(d / w); Y += pen * t;
    float H = Y, B = Y, eh = 0, eb = 0, lg = 0, pente = 0; if (a > w1) return false;
    const float bout = a > w + .001f ? sqrtf(ep * ep - (a - w) * (a - w)) : (float)0, s = cour * (.5f - q), rd = sqrtf(fmaxf((float)0, 1 - q)), z1 = a / w1, rd1 = sqrtf(fmaxf((float)0, 1 - z1 * z1));
    if (st == 12) {                          // coeur
      const float RW = fmaxf(6.0f, w * .5f), rh = fmaxf(5.0f, w * .42f * HT + op * .35f), r1 = RW + ep; if (a > r1) return false;
      const float k = fminf(a, RW) / RW, k1 = a / r1, v = 2 * k - 1, v1 = 2 * k1 - 1, y = Y - rh * .15f + cour * .2f * (.5f - k * k);      // le contour est le meme coeur, plus grand
      H = y - rh * .55f * sqrtf(1 - v * v); B = y + rh * (1 - k) * (1 + .55f * k);
      eh = fmaxf(ep * (1 - k), H - y + (rh * .55f + ep) * sqrtf(fmaxf(0.0f, 1 - v1 * v1))); eb = fmaxf(0.0f, y + (rh + ep * 1.5f) * (1 - k1) * (1 + .55f * k1) - B);
      if (lang && k < .6f) lg = rh * .45f * sqrtf(1 - k * k / .36f);
    } else if (st == 13) {                   // levres (dh, db), fendues comme le bec
      const float k = fminf((float)1, u * 3.5f), arc = .7f + .3f * k * k * (3 - 2 * k); H = Y + cour * .5f * (.5f - q); B = H + op * .7f * (1 - q);
      b.dh[x] = ent((H - w * .27f * HT * (1 - q) * arc) * 16); b.db[x] = ent((B + w * .34f * HT * (1 - q)) * 16); pente = .6f * HT * u;
      eh = eb = bout > 0 ? bout : ep * sqrtf(1 + pente * pente);
    } else if (st == 14) {                   // cousue : une ligne et des points de couture
      const float per = fmaxf((float)9, 20 * D), z = fmodf(d + per * 60.5f, per) - per * .5f, l = Y + s, o = op * .35f * (1 - q), e1 = fmaxf(ep * .7037f, g * .5337f); pente = fabsf(cour * 2 * u / w); eh = eb = bout > 0 ? bout : ep * sqrtf(1 + pente * pente);
      if (fabsf(z) <= e1 && a < w) { H = B = l; eh = eb = o + ep * .5f + 7 * HT * (.6f + .4f * sqrtf(1 - z * z / (e1 * e1 + .001f))); } else { H = l - o; B = l + o; }
    } else if (st == 15) {                   // dents serrees : un rectangle arrondi, dents du haut et du bas
      const float q4 = q * q * q * q, z2 = z1 * z1, z4 = z2 * z2 * z2 * z2, h0 = 8 * HT, rh = h0 + op * .3f, k = sqrtf(fmaxf((float)0, 1 - q4)), i = a < w ? rh * k : (float)0, o = (rh + ep) * sqrtf(fmaxf((float)0, 1 - z4)), l = Y + s * .7f, per = fmaxf((float)8, 14 * D), z = fmodf(d + per * 60.5f, per) - per * .5f;
      if (fabsf(z) <= fmaxf(1.0337f, g * .5337f)) { H = B = l; eh = eb = o; } else { H = l - i; B = l + i; eh = eb = o - i; }
      b.dh[x] = b.db[x] = ent(fmaxf((float)0, h0 * k - 1) * 16);
    } else if (st == 16) {                   // lapin : deux grandes dents (dh, db) sous la levre
      const float l = Y + s, tw = fmaxf((float)5, w * .26f * D), th = fmaxf((float)6, w * .34f * HT); pente = fabsf(cour * 2 * u / w); H = l - op * .15f * (1 - q); B = l + op * .65f * (1 - q); eh = eb = bout > 0 ? bout : ep * sqrtf(1 + pente * pente);
      if (lang && u < .62f) lg = op * .35f * sqrtf(1 - q / .3844f);
      if (a < tw + ep) { const float v = fminf((float)1, a / tw), y = H + eh * .6f, f = y + th * (1 - .22f * v * v * v * v), k = a > tw ? sqrtf(fmaxf((float)0, ep * ep - (a - tw) * (a - tw))) - th * .12f * (a - tw) / ep : ep; eb = fmaxf(eb, f + k - B); if (a < tw && a > (g > 2 ? 0 : g * .7f)) { b.dh[x] = ent(y * 16); b.db[x] = ent(f * 16); } }
    } else if (st == 17) {                   // vague
      const float n = 6.2832f / (44 * D), l = Y + s * .6f + 6 * HT * sinf(d * n), o = op * .35f * (1 - q); H = l - o; B = l + o; pente = 6 * HT * n * fabsf(cosf(d * n)); eh = eb = bout > 0 ? bout : ep * sqrtf(1 + pente * pente);
    } else if (st == 18) {                   // requin : des dents pointues qui s'emboitent
      const float rh = 8 * HT + op * .4f, i = rh * rd, l = Y + s * .8f, per = fmaxf((float)8, 17 * D), z = fmodf(d + per * 60, per) / per, k = z < .5f ? 2 * z : 2 - 2 * z, m = fminf(i * 1.5f, 13 * D); H = l - i; B = l + i; eh = eb = (rh + ep) * rd1 - i;
      b.dh[x] = ent(m * k * 16); b.db[x] = ent(m * (1 - k) * 16);
    } else if (st == 19) {                   // grand rire : plat en haut ; plat en bas quand il est triste ou fache
      const float rh = w * .24f * HT + op * .55f, f = fmaxf((float)0, fminf((float)1, (cour + 6) / 12)), i = rh * rd, y = Y - (2 * f - 1) * rh * .4f, plat = bout > 0 ? bout : a > w ? (float)0 : ep, e = fmaxf(plat, (rh + ep) * rd1 - i);
      H = y - i * (1 - f); B = y + i * f; eh = plat + (e - plat) * (1 - f); eb = plat + (e - plat) * f; b.dh[x] = ent(rh * .3f * D * 16);
      if (lang && u < .62f) lg = rh * .42f * sqrtf(1 - q / .3844f);
    } else {                                 // en coin : un seul cote remonte, avec sa fossette
      const float k = (t + 1) * .5f, l = Y + s * .5f + w * HT * (.1f - .3f * k * k), o = op * .55f * (1 - q), v = (d - w) / ep; H = l - o * .3f; B = l + o; pente = .3f * HT * k + fabsf(cour * u / w);
      eh = eb = bout > 0 ? bout : ep * sqrtf(1 + pente * pente); if (fabsf(v) < 1) { const float f = 6 * HT * sqrtf(1 - v * v); eh += f; eb += f; }
      if (lang && u < .62f) lg = o * .5f * sqrtf(1 - q / .3844f);
    }
    b.haut[x] = ent(H * 16); b.bas[x] = ent(B * 16); b.lg[x] = ent(lg * 16); b.oh[x] = ent((H - eh) * 16); b.ob[x] = ent((B + eb) * 16);
    if (st == 13) { b.oh[x] = imin(b.haut[x], b.dh[x]) - ent(eh * 16); b.ob[x] = imax(b.bas[x], b.db[x]) + ent(eb * 16); }
    return true;
  }
  // les bouches 21 a 29, meme calcul dans moteur.js (forme3)
  bool forme3(int st, int x, float w, float ep, float op, float cour, float Y0, float HT, float D, bool lang, float pen) {
    const float d = cx[x] / 16.0f - b.fx, a = fabsf(d), c = fminf(a, w), u = c / w, q = u * u, Y = Y0 + pen * limite(d / w), s = cour * (.5f - q);
    float H = Y, B = Y, eh = 0, eb = 0, lg = 0; if (a > w + ep) return false;
    const float bout = a > w + .001f ? sqrtf(ep * ep - (a - w) * (a - w)) : 0.0f, pente = fabsf(cour * 2 * u / w), bord = bout > 0 ? bout : ep * sqrtf(1 + pente * pente);
    auto poil = [&](float h, float l) { b.dh[x] = ent(h * 16); b.db[x] = ent(l * 16); };
    if (st == 21) {                          // vampire : deux canines qui depassent, meme bouche fermee
      H = Y + s - op * .2f * (1 - q); B = Y + s + op * .6f * (1 - q); eh = eb = bord; if (lang && u < .62f) lg = op * .35f * sqrtf(1 - q / .3844f);
      const float fw = fmaxf(4.0f, w * .15f * D), fh = fmaxf(9.0f, w * .42f * HT), z = fabsf(a - w * .5f), y = H + eh * .5f, fo = fw + ep;
      if (z < fo) eb = fmaxf(eb, y + (fh + ep * 2) * (1 - z / fo) - B); if (z < fw) poil(y, y + fh * (1 - z / fw));
    } else if (st == 22) {                   // defenses : deux dents du bas remontent, un peu ecartees
      H = Y + s - op * .4f * (1 - q); B = Y + s + op * .4f * (1 - q); eh = eb = bord; if (lang && u < .5f) lg = op * .3f * sqrtf(1 - q / .25f);
      const float fw = fmaxf(4.0f, w * .17f * D), fh = fmaxf(9.0f, w * .46f * HT), z = a - w * .62f, k = z < 0 ? -z / (fw * 1.3f) : z / (fw * .8f), k1 = z < 0 ? -z / (fw * 1.3f + ep) : z / (fw * .8f + ep), y = B + eb * .4f;
      if (k1 < 1) eh = fmaxf(eh, H - y + (fh + ep * 2) * (1 - k1 * k1)); if (k < 1) poil(y - fh * (1 - k * k), y);
    } else if (st == 23) {                   // pixels : un trait et une ouverture en escalier
      const float per = fmaxf(4.0f, 7 * D), m = (floorf((a + .0137f) / per) + .5f) * per; auto r = [&](float v) { return floorf(v / per + .5037f) * per; }; if (m > w) return false;
      const bool dernier = m + per > w; const float v = m * m / (w * w), l = Y0 + r(pen * m / w * (d < 0 ? -1 : 1) + cour * (.5f - v)), o = r(op * .5f * sqrtf(1 - v));
      if (dernier) { H = B = l; eh = eb = fmaxf(per * .5f, o - per * .5f); } else if (m + per * 2 > w) { H = B = l; eh = eb = o + per * .5f; } else { H = l - o; B = l + o; eh = eb = per * .5f; }
      if (lang && H < B && m < w * .55f) lg = r(o * .7f);
    } else if (st == 24) {                   // chewing-gum : la bulle gonfle quand la bouche s'ouvre
      const float r = fminf(w * .92f, w * .24f * HT + op * .8f), r1 = r + ep, y = Y + cour * .25f + r * .3f; H = B = Y + s; eh = eb = bord;
      if (a < r1) { const float k = sqrtf(r1 * r1 - a * a); eh = fmaxf(eh, H - y + k); eb = fmaxf(eb, y + k - B); } if (a < r) { const float k = sqrtf(r * r - a * a); poil(y - k, y + k); }
    } else if (st == 25) {                   // triangle : pointe en bas quand il sourit, en haut quand il est triste
      const float W = w * .72f, v = fminf(1.0f, a / W), rh = w * .3f * HT + op * .6f, f = fmaxf(0.0f, fminf(1.0f, (cour + 6) / 12)), i = rh * (1 - v), y = Y - (2 * f - 1) * rh * .4f, p2 = rh / W, e = ep * sqrtf(1 + p2 * p2);
      if (a > W + ep) return false; const float plat = a > W ? sqrtf(fmaxf(0.0f, ep * ep - (a - W) * (a - W))) : ep, o = a > W ? plat : e; H = y - i * (1 - f); B = y + i * f; eh = plat + (o - plat) * (1 - f); eb = plat + (o - plat) * f;
      if (lang && v < .5f) lg = i * .55f * sqrtf(1 - v * v * 4);
    } else if (st == 26) {                   // barbichette : une bouche simple, la barbe dessous suit la levre
      H = Y + s - op * .3f * (1 - q); B = Y + s + op * .6f * (1 - q); eh = eb = bord; if (lang && u < .62f) lg = op * .4f * sqrtf(1 - q / .3844f);
      const float bw = w * .5f, v = a / bw; if (v < 1) { const float y = B + eb + 3; poil(y, fmaxf(y, Y + fabsf(cour) * .5f + op * .6f + ep + 5 + w * .62f * HT * (1 - v * v) * D)); }
    } else if (st == 27) {                   // edentee : des dents separees, il en manque une ; une seule en bas
      const float per = fmaxf(7.0f, w * .38f), z = d + per * 2.5f; const int i = (int)floorf(z / per); const float v = z - i * per; const bool trou = v < 1.7337f || v > per - 1.7337f; H = Y + s * (op > 8 ? .6f : 1) - op * .35f * sqrtf(1 - q); B = Y + s + op * .65f * sqrtf(1 - q); eh = eb = bord;
      if (!trou && i != 3) b.dh[x] = ent(fmaxf(0.0f, fminf(12 * D, (B - H) * .45f)) * 16); else b.dh[x] = 0; b.db[x] = !trou && i == 1 ? ent(fmaxf(0.0f, fminf(10 * D, (B - H) * .4f)) * 16) : 0;
      if (lang && u < .62f) lg = op * .3f * sqrtf(1 - q / .3844f);
    } else if (st == 28) {                   // tetine : la collerette (interieur), le bouton (dent) ; elle bouge quand il tete
      const float W = w * .72f, R = w * .5f * HT * (1 + op * .008f), y = Y + op * .15f, W1 = W + ep, z = a / W1; if (z >= 1) return false;
      const float i = a < W ? R * sqrtf(1 - a * a / (W * W)) : 0.0f, o = (R + ep) * sqrtf(1 - z * z), r = fminf(W, R) * .5f * D; H = y - i; B = y + i; eh = eb = o - i;
      const float k = fminf(r, R * .8f); if (a < k) { const float h = sqrtf(k * k - a * a); poil(y - h, y + h); }
    } else {                                 // bave : une goutte pend d'un cote de la levre
      H = Y + s - op * .3f * (1 - q); B = Y + s + op * .7f * (1 - q); eh = eb = bord; if (lang && u < .62f) lg = op * .4f * sqrtf(1 - q / .3844f);
      const float r = fmaxf(4.0f, w * .15f * D), z = fabsf(d - w * .5f), l = fmaxf(4.0f, w * .34f * HT) + op * .35f, r1 = r + ep * .7f, y = B - eb * .3f;
      if (z < r1) eb = fmaxf(eb, y + l + sqrtf(r1 * r1 - z * z) - B); if (z < r) poil(y, y + l + sqrtf(r * r - z * z));
    }
    b.haut[x] = ent(H * 16); b.bas[x] = ent(B * 16); b.lg[x] = ent(lg * 16); b.oh[x] = ent((H - eh) * 16); b.ob[x] = ent((B + eb) * 16);
    return true;
  }
  void zone(int x0, int y0, int x1, int y1) { x0 &= -g; y0 &= -g; x1 = (x1 + g - 1) & -g; y1 = (y1 + g - 1) & -g; if (x0 < 0) x0 = 0; if (y0 < 0) y0 = 0; if (x1 > N) x1 = N; if (y1 > N) y1 = N; if (x0 < X0) X0 = x0; if (y0 < Y0) Y0 = y0; if (x1 > X1) X1 = x1; if (y1 > Y1) Y1 = y1;
    if (x1 > x0 && y1 > y0) zones[nbZones++] = { (int16_t)x0, (int16_t)y0, (int16_t)x1, (int16_t)y1 }; }

  static int coeur(int rp, int x, int y) {   // distance au bord : un carre sur la pointe et deux ronds
    int a = rp * 80 / 100, r = a * 181 >> 8; x = abs(x); y -= a / 10;
    int c = (a - x - abs(y)) * 181 >> 8, u = x - a / 2, w = y + a / 2, d = (r * r - u * u - w * w) / (2 * r + 1);
    return c > d ? c : d;
  }
  // Un oeil sur une ligne. Meme resultat que pxOeil de moteur.js, mais ce qui est cache ou plein n'est pas calcule.
  // Tout tient en 32 bits : les distances trop grandes sont ecartees avant d'etre multipliees (vi et vp : seuils ou couv vaut 0).
  struct Paup { int h0, h1, b0, b1; };      // entre quelles hauteurs passent le bord des deux paupieres, en 1/16 de pixel depuis le centre
  static Paup paup(const PO &q) {
    const int r = q.rx + 64, U = (int)((int64_t)r * r * q.ax >> 12), i = abs(q.sl) * r >> 8, h = (int)((int64_t)U * q.hk >> 16), k = (int)((int64_t)U * q.bk >> 16);
    Paup p = { q.h0 - i - 1 + (h < 0 ? h : 0) - 1, q.h0 + i + 1 + (h > 0 ? h : 0) + 1, q.b0 - (k > 0 ? k : 0) - 1, q.b0 + (k < 0 ? -k : 0) + 1 }; if (p.b1 < p.h1) p.b1 = p.h1; return p;      // jamais plus bas que la paupiere du haut
  }
  void ligneOeil(const PO &q0, int y, int x0, int x1, const uint8_t *d, uint32_t *s) const {
    const PO q = q0; const int dy = cx[y] - q.y; if (abs(dy) > q.ry + 64) return;      // une copie : rien a relire a chaque pixel
    const int uy = dy * dy * q.ay >> 12; if (((65536 - uy) * q.rm >> 17) <= -bord - 8) return;
    int a = (q.x - q.rx - 72 + 15) >> 4, b = ((q.x + q.rx + 56) >> 4) + 1; if (g > 1) { a &= -g; b = (b + g - 1) & -g; } if (a < x0) a = x0; if (b > x1) b = x1;
    const int ay = dy - q.iy, ay2 = ay * ay, cl = ay > 0 ? ay * 110 / q.ri : 0; const uint32_t irisL = mel(q.iris, 0xFFFFFF, borne(cl));      // bas lumineux
    const int r1 = q.ri * 30 / 100, u1 = q.ri * 34 / 100, w1 = ay + q.ri * 38 / 100, m1 = 2 * r1 + 1, n1 = r1 * r1 - w1 * w1;                  // les deux reflets
    const int r2 = q.ri * 14 / 100, u2 = q.ri * 36 / 100, w2 = ay - q.ri * 40 / 100, m2 = 2 * r2 + 1, n2 = r2 * r2 - w2 * w2;
    const int ri2 = q.ri * q.ri, ri3 = q.ri / 3, fr = q.ri * 9 / 10, nf = fr * fr - ay2, np = q.rp * q.rp - ay2, demi = q.rx / 2;
    const bool refl1 = n1 > -8 * m1, refl2 = n2 > -8 * m2; const uint32_t invRi = 0xFFFFFFFFu / q.ri + 1;      // les reflets ne touchent que quelques lignes
    auto iris = [&](uint32_t k, int ax) {    // l'iris, la pupille et les reflets par-dessus le blanc
      const int ax2 = ax * ax, n = ri2 - ax2 - ay2; if (n < -q.vi) return k;
      const int ei = n * q.inv >> 16, c = couv(ei); if (!c) return k;
      uint32_t i = irisL; if (ei < ri3) i = mel(irisL, q.sombre, borne(256 - (ei >= 0 ? (int)((uint64_t)(uint32_t)(ei * 768) * invRi >> 32) : ei * 768 / q.ri)));      // bord sombre
      if (q.coeur) i = mel(i, 0xE8234F, couv(coeur(q.rp, ax, ay)));
      else if (q.fente) { const int z = nf - ax2 * 9; if (z >= -q.vi) i = mel(i, 0x0A080E, couv(z * q.inv >> 16)); }
      else { const int z = np - ax2; if (z >= -q.vp) i = mel(i, 0x0A080E, couv(z * q.invp >> 16)); }
      k = mel(k, i, c);
      if (refl1) { const int u = ax + u1; k = mel(k, 0xFFFFFF, disque(n1 - u * u, m1)); }
      if (refl2) { const int u = ax - u2; k = mel(k, 0xFFFFFF, disque(n2 - u * u, m2) * 170 >> 8); }
      return k;
    };
    // loin du bord de l'oeil et des paupieres, tout un morceau a la meme couleur
    int c0 = b, c1 = b, i0 = 0, i1 = 0; uint32_t plat = q.blanc; const int loin = trait + 8 > 128 ? trait + 8 : 128; const Paup P = paup(q); const bool ferme = dy <= P.h0 - 8 || dy >= P.b1 + 44, libre = dy - P.h1 >= loin && P.b0 - dy >= 8;
    if (q.plein || ferme || libre) {
      const int seuil = 112; auto dedans = [&](int x) { const int dx = cx[x] - q.x, ux = dx * dx * q.ax >> 12; return abs(dx) <= q.rx + 64 && (65536 - ux - uy) * q.rm >> 17 >= seuil; };
      const int m = (q.x + 8) >> 4; int l = m < a ? a : m >= b ? b - 1 : m;
      if (l >= a && dedans(l)) {
        const int w = 65536 - uy - (seuil + 1) * 131072 / q.rm, e = w > 0 ? racine((uint64_t)w * (uint32_t)(q.rx * q.rx) >> 16) >> 4 : 0; c0 = m - e; c1 = m + e + 1; if (c0 < a) c0 = a; if (c0 > l) c0 = l; if (c1 > b) c1 = b; if (c1 <= l) c1 = l + 1;
        while (c0 < l && !dedans(c0)) c0++; while (c1 - 1 > l && !dedans(c1 - 1)) c1--;
        while (c0 > a && dedans(c0 - 1)) c0--; while (c1 < b && dedans(c1)) c1++;
        if (!q.plein && ferme) plat = q.paup;
        else if (!q.plein && !q.nu && ri2 + q.vi >= ay2) { const int r = (int)(racine(ri2 + q.vi - ay2) >> 4) + 3 + g, k = (q.x + q.ix) >> 4; i0 = k - r; i1 = k + r + 1; }
      }
    }
    for (int x = a; x < b; x++) {
      if (x == c0 && c1 > c0) {
        int j0 = i0 < c0 ? c0 : i0 > c1 ? c1 : i0, j1 = i1 < j0 ? j0 : i1 > c1 ? c1 : i1; uint32_t *t = s - x0;
        if (!d) { for (; x < j0; x++) t[x] = plat; for (; x < j1; x++) t[x] = iris(plat, cx[x] - q.x - q.ix); for (; x < c1; x++) t[x] = plat; }
        else for (; x < c1; x++) if (!d[x]) t[x] = x >= j0 && x < j1 ? iris(plat, cx[x] - q.x - q.ix) : plat;
        if (x >= b) break;
      }
      if (d && d[x]) continue;
      const int dx = cx[x] - q.x; if (g > 1 && abs(dx) > q.rx + 64) continue;
      const int ux = dx * dx * q.ax >> 12, e = (65536 - ux - uy) * q.rm >> 17, co = couv(e + bord);      // 65536 = bord
      if (!co) continue;
      if (q.plein) { s[x - x0] = mel(s[x - x0], q.blanc, co); continue; }
      const int ci = couv(e); uint32_t k = q.trt;
      if (ci) {
        int H = q.h0 + (q.sl * (q.seul ? demi - abs(dx) : dx) >> 8) + (ux * q.hk >> 16), B = q.b0 - (ux * q.bk >> 16);
        if (B < H) B = H;
        if (e >= 112) {                      // loin du bord : sous une paupiere, ou loin d'elles
          if (H - dy >= 8 || dy - B - (B - H < 32 ? 36 : 0) >= 8) { s[x - x0] = q.paup; continue; }
          if (dy - H >= loin && B - dy >= 8) { s[x - x0] = q.nu ? q.blanc : iris(q.blanc, dx - q.ix); continue; }
        }
        const int ch = couv(H - dy), cb = couv(dy - B - (B - H < 32 ? 36 : 0));
        if (ch < 256 && cb < 256) {
          const int ct = couv(H + trait - dy);
          if (ct < 256) {
            int om = e < 112 ? (112 - e) * 90 / 112 : 0, oh = dy - H < 128 ? (128 - (dy - H)) * 100 / 128 : 0;      // volume et ombre de la paupiere
            k = mel(q.blanc, 0x201428, om > oh ? om : oh);
            if (!q.nu) k = iris(k, dx - q.ix);      // centre a 1 : pas d'iris du tout
            k = mel(k, q.trt, ct);
          }
        }
        if (ch || cb) { const uint32_t pa = mel(q.paup, q.trt, e < 80 ? (80 - e) * 70 / 80 : 0); k = mel(mel(k, pa, ch), pa, cb); }
        k = mel(q.trt, k, ci);
      }
      s[x - x0] = mel(s[x - x0], k, co);
    }
  }

  void ligneBouche(int y, int x0, int x1, const uint8_t *d, uint32_t *s) const {
    const int Y = cx[y], xa = b.xa > x0 ? b.xa : x0, xb = b.xb < x1 ? b.xb : x1;
    for (int x = xa; x < xb; x++) {
      if (d[x]) continue;
      uint32_t k = s[x - x0];
      if (b.style == 4 || b.style == 5) {
        int X = cx[x], i = (X - b.hx[0] + b.pas / 2) / b.pas; if (i < 0) i = 0; if (i > 8) i = 8;
        int dx = X - b.hx[i], dy = abs(Y - b.hy[i]) - b.hh[i]; if (b.style == 5 && dy < 0) dy = 0;
        s[x - x0] = mel(k, b.trt, disque(b.r * b.r - dx * dx - dy * dy, 2 * b.r)); continue;
      }
      int poil = 0; if (POILS >> b.style & 1) { const int u = couv(Y - b.dh[x]), v = couv(b.db[x] - Y); poil = u < v ? u : v; }
      if (b.ob[x] < b.oh[x] || poil == 256) { if (poil) s[x - x0] = mel(k, b.dent, poil); continue; }
      const int h = b.haut[x], g = b.bas[x], dd = couv(Y - h), ds = couv(g - Y), in = g - h < 24 ? 0 : dd < ds ? dd : ds;
      if (in < 256) { int a = couv(Y - b.oh[x]), c = couv(b.ob[x] - Y); k = mel(k, b.trt, a < c ? a : c); }
      if (b.style == 7 || b.style == 13) {
        int u = couv(Y - b.dh[x]), v = couv(b.db[x] - Y); k = mel(k, b.dent, u < v ? u : v); u = couv(Y - h + 24); v = couv(g + 24 - Y); k = mel(k, b.trt, u < v ? u : v);
      }
      if (in) {
        uint32_t q = mel(b.dedans, 0x100810, 96 - (Y - h));
        if (b.lg[x]) q = mel(q, b.langue, couv(Y - (g - b.lg[x])));
        if (b.dh[x] && (b.style < 4 || b.style == 15 || b.style == 18 || b.style == 19 || b.style == 27)) q = mel(q, b.dent, couv(h + b.dh[x] - Y));
        if (b.db[x] && (b.style == 3 || b.style == 15 || b.style == 18 || b.style == 27)) q = mel(q, b.dent, couv(Y - (g - b.db[x])));
        k = mel(k, q, in);
      }
      if (b.style == 2 && b.db[x]) { int u = couv(Y - (g - b.db[x])); k = mel(k, b.dent, u < ds ? u : ds); }
      if (b.tire && b.lc[x] > 0) {           // la langue passe par-dessus la levre
        const int t = couv(Y - b.lh[x]); int u = couv(b.lc[x] - Y); k = mel(k, b.trt, t < u ? t : u); u = couv(b.lb[x] - Y); k = mel(k, b.rose, t < u ? t : u);
        u = couv(b.lb[x] - 96 - Y); const int r = couv(20 - abs(cx[x] - b.fx16)); if (r < u) u = r; k = mel(k, mix(b.rose, 0x201428, 90), t < u ? t : u);
      }
      if (poil) k = mel(k, b.dent, poil);
      s[x - x0] = k;
    }
  }

  // ---- yeux en calques ----
  static int32_t fix(float v, float k) { v *= k; return v > 2.1e9f ? 2100000000 : v < -2.1e9f ? -2100000000 : (int32_t)floorf(v + .5f); }
  static float unite(float v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  static uint32_t fonce(uint32_t k, float l) { return l >= 1 ? k : mix(0, k, ent(l * 256)); }

  bool preparerCalques(const Visage &v, int j) {     // un oeil ; faux s'il est classique
    const Visage &src = vue ? *vue->source : v; const YeuxC *Y = yeuxC((jeu ? jeu->calques : src.calques)[vue ? vue->de[j] : j], src); if (!Y) return false; Couches *c = couches(); if (!c) return false;
    if (!nbC) c->nbAr = 0;
    const Oeil &e = v.yeux[j]; const CalqueC *L = (const CalqueC *)(Y + 1); Couches::Yeux &o = c->o[j];
    const float s0 = e.rx * 2 / Y->brx, s1 = e.ry * 2 / Y->bry, s = s0 < s1 ? s0 : s1, cote = e.cote, mir = cote > 0 ? -1 : 1, cx = e.x * 2, cy = e.y * 2, T = (t % 3600000) * .001f;
    float ferme = p[0] * Y->kh + (p[7] * cote > 0 ? fabsf(p[7]) : 0); if (!Y->ecrase && ferme < clin) ferme = clin; if (ferme > Y->maxi) ferme = Y->maxi;
    float k = 1; if (Y->ecrase) { k = 1 - clin * .94f; if (k < .06f) k = .06f; }
    float b = p[1] * Y->kb; if (b > 1) b = 1; const float vx = gx * mir, vy = gy;
    const float vars[15] = { p[0], p[1], p[2], p[3] * .1f, p[4] * .05f, p[5], p[6], p[7], vx, vy, clin, ferme, T, sinf(T * 3), cote }, pulse = .86f + .14f * sinf(T * 4);
    float X0f = N, Y0f = N, X1f = 0, Y1f = 0;
    for (int i = 0; i < Y->nb; i++) {
      const CalqueC &l = L[i]; Couches::Calque &q = c->q[j][i]; memset(&q, 0, sizeof q); float w[7] = { 0, 0, l.rot, 1, 0, 0, l.op };
      const LienC *li = (const LienC *)((const uint8_t *)Y + l.liens); for (int m = 0; m < l.nbLiens; m++) w[li[m].alors] += li[m].fois * (vars[li[m].si] - li[m].autour);
      const bool miroir = l.drapeaux & C_MIROIR; float ox = (miroir ? l.x : l.x * mir) + w[0] + l.suit * vx, oy = l.y + w[1] + l.suit * vy;
      if (l.pas > 0) { ox = floorf(ox / l.pas + .5f) * l.pas; oy = floorf(oy / l.pas + .5f) * l.pas; }
      float sx = w[3] + w[4], sy = w[3] + w[5]; if (sx < .01f) sx = .01f; if (sy < .01f) sy = .01f; sx *= l.etx; sy *= l.ety;
      const float an = fmodf(w[2], 360) * .017453293f * (miroir ? 1 : mir), ca = an ? cosf(an) : 1, sa = an ? sinf(an) : 0, mn = sx < sy ? sx : sy, mxs = sx < sy ? sy : sx, px = s * mn;
      const float R = (l.ext * mxs + l.halo) * s + 3, X = cx + ox * s * mir, Yc = cy + oy * s * k, halo = l.halo * s;
      float RX = R, RY = R;                  // sa boite sur l'ecran : au plus juste pour les formes simples, tournees ou non
      if (l.forme != C_ANNEAU && l.forme != C_POLY) {
        const float a = (l.forme == C_ROND ? l.a : l.forme == C_RECT ? l.a * .5f : l.n * l.a * .5f) * sx, b = (l.forme == C_ROND ? l.b : l.forme == C_RECT ? l.b * .5f : l.h * l.a * .5f) * sy, m = halo * mxs / mn + 3;
        RX = (fabsf(ca) * a + fabsf(sa) * b) * s + m; RY = (fabsf(sa) * a + fabsf(ca) * b) * s + m; if (RX > R) RX = R; if (RY > R) RY = R;
      }
      RY = RY * k + 2; if (X - RX < X0f) X0f = X - RX; if (X + RX > X1f) X1f = X + RX; if (Yc - RY < Y0f) Y0f = Yc - RY; if (Yc + RY > Y1f) Y1f = Yc + RY;
      q.x0 = borneN(ceilf(X - RX)); q.x1 = borneN(floorf(X + RX) + 1); q.y0 = borneN(ceilf(Yc - RY)); q.y1 = borneN(floorf(Yc + RY) + 1);
      q.forme = l.forme; q.dans = l.dans; q.paupiere = l.drapeaux & C_PAUPIERE; q.garde = i == Y->base; if (l.dans >= 0) c->q[j][l.dans].garde = true;
      q.contour = l.drapeaux & C_CONTOUR && l.forme != C_PIXELS; q.degrade = l.drapeaux & C_DEGRADE; q.radial = l.drapeaux & C_RADIAL;
      const float lu = l.drapeaux & C_LUEUR ? pulse : 1; q.coul = fonce(l.coul, lu); q.cont = fonce(l.cont, lu); q.deg = fonce(l.deg, lu); q.op = ent(unite(w[6]) * 256);
      // de l'ecran au calque : tout est mesure en pixels, sauf la grille, en cases
      const float un = l.forme == C_PIXELS ? 1 / l.a : px, ax = mir / s, ay = 1 / (s * k), px0 = .5f - cx, py0 = .5f - cy, fu = un / sx, fw = un / sy;
      const float ux = ax * ca * fu, uy = ay * sa * fu, wx = -ax * sa * fw, wy = ay * ca * fw;
      float u0 = px0 * ux + py0 * uy - (ox * ca + oy * sa) * fu, w0 = px0 * wx + py0 * wy - (oy * ca - ox * sa) * fw;
      if (l.forme == C_PIXELS) { u0 += l.n * .5f; w0 += l.h * .5f; }
      q.ux = fix(ux, 65536); q.uy = fix(uy, 65536); q.wx = fix(wx, 65536); q.wy = fix(wy, 65536); q.u0 = fix(u0, 65536); q.w0 = fix(w0, 65536);
      const float dem = l.demi * (l.forme == C_PIXELS ? 1 / l.a : px); q.demi = ent(dem * 64); if (q.demi < 1) q.demi = 1; q.idemi = 0x1000000 / q.demi;
      q.milieu = q.parPixel = 0; if (!q.wx && !q.uy && q.ux) { q.milieu = ent(-u0 / ux * 256); q.parPixel = fix(1 / fabsf(ux * 64), 65536); }      // pas tourne : le centre, et combien de pixels pour 1/64 (en 1/65536), les memes sur toutes les lignes
      const float ep = q.contour ? l.ep * px : 0; q.ep = ent(ep * 64); q.halo = ent(halo * 64); q.ihalo = q.halo > 0 ? 65536 * 256 / q.halo : 0;
      const float dn = ep + .6f, de = halo > .6f ? halo : .6f; q.marge = ent((dn > de ? dn : de) * 64) + 8;      // au-dela : tout dedans ou tout dehors
      if (l.forme == C_ROND || l.forme == C_ANNEAU) {
        const float rx = l.a * px, ry = l.b * px; q.a = ent(rx * 64); q.b = ent(ry * 64); q.c = 0;
        if (l.forme == C_ROND && l.a != l.b) {        // ovale : tout est ramene a un rond de rayon 4096
          const float m = rx < ry ? rx : ry; q.c = 1; q.kx = fix(64 * 65536 / rx, 1); q.parPixel = fix(q.parPixel * rx / 64.0f, 1); q.ky = fix(64 * 65536 / ry, 1); q.mx = ent(m / rx * 4096); q.my = ent(m / ry * 4096); q.a = ent(m * 64); if (q.a < 1) q.a = 1;
          const float z = 1 - dn / m, g = 1 + de / m; q.dedans2 = z > 0 ? z * z * 16777216 : 0; q.dehors2 = g * g < 100 ? g * g * 16777216 : 0x70000000u;
        } else { const float z = l.forme == C_ANNEAU ? rx - ry * .5f - de : rx - dn, g = rx + (l.forme == C_ANNEAU ? ry * .5f : 0) + de; q.dedans2 = z > 0 ? z * z * 4096 : 0; q.dehors2 = g * g * 4096 < 2.1e9f ? g * g * 4096 : 0x7D000000u; }
      } else if (l.forme == C_RECT) { q.a = ent(l.a * px * 32); q.b = ent(l.b * px * 32); q.c = ent(l.c * px * 64); q.a -= q.c; q.b -= q.c; }
      else if (l.forme == C_POLY) {
        const float *P = (const float *)((const uint8_t *)Y + l.donnees); q.arete = c->nbAr; q.n = l.n; if (c->nbAr + l.n > MAXARETES) { q.n = 0; continue; }
        const float ex = s * mir * 64, ey = s * k * 64; q.dehors = ent(q.marge * (mxs / mn)) + 64; Couches::Arete *a = c->ar + c->nbAr; c->nbAr += l.n;
        for (int m = 0; m < l.n; m++) {
          const float x = P[m * 2] * sx, y = P[m * 2 + 1] * sy; a[m].ua = ent(P[m * 2] * px * 64); a[m].wa = ent(P[m * 2 + 1] * px * 64);
          a[m].xa = ent(cx * 64 + (x * ca - y * sa + ox) * ex); a[m].ya = ent(cy * 64 + (x * sa + y * ca + oy) * ey);
        }
        for (int m = 0; m < l.n; m++) {
          Couches::Arete &A = a[m], &B = a[m + 1 < l.n ? m + 1 : 0]; A.xb = B.xa; A.yb = B.ya; A.ub = B.ua; A.wb = B.wa;
          const float du = A.ub - A.ua, dw = A.wb - A.wa, n = sqrtf(du * du + dw * dw); A.len = ent(n); A.ex = n > 0 ? ent(du / n * 16384) : 0; A.ey = n > 0 ? ent(dw / n * 16384) : 0;
        }
      } else {
        const uint8_t *D = (const uint8_t *)Y + l.donnees; q.large = l.drapeaux & C_LARGE; q.n = l.n; q.h = l.h; q.pal = (const uint32_t *)D; q.g = D + (q.large ? 1024 : 64);
        float h = .5f / (px * l.a); if (h > 1) h = 1; q.demiCase = ent(h * 65536); if (q.demiCase < 64) q.demiCase = 64;
      }
    }
    const int x0 = borneN(floorf(X0f)), x1 = borneN(ceilf(X1f)), y0 = borneN(floorf(Y0f)), y1 = borneN(ceilf(Y1f));
    o.nb = Y->nb; o.base = Y->base; o.dernier = Y->dernier; o.x0 = x0; o.x1 = x1; o.y0 = y0; o.y1 = y1; o.coul = Y->coul; o.bordC = Y->bord;
    // paupieres : une hauteur par colonne, en 1/32 de pixel depuis le centre de la boite
    const float sk = s * k, ech = Y->bry * sk, pas = Y->pas, A0 = (-1.15f + 1.6f * ferme) * ech, A1 = Y->ki * p[2] * .8f * ech, A2 = Y->courbe * .3f * (1 - ferme) * ech, B0 = (1.15f - .7f * ferme - 2.3f * b) * ech, B2 = 2.3f * b * .55f * ech;
    o.bord = ent(Y->ep * s * 16); o.pas = pas > 0 ? ent(pas * sk * 32) : 0; o.sk = sk; o.pasU = pas; o.cy = cy; o.dyU = Y->bsuit * vy; o.dy = ent((cy + o.dyU * sk - .5f) * 32);
    const int a0 = ent(A0 * 32), a1 = ent(A1 * 32), a2 = ent(A2 * 32), b0 = ent(B0 * 32), b2 = ent(B2 * 32), pn = fix(mir / (s * Y->brx), 1048576), n0 = fix(((.5f - cx) / s * mir - Y->bsuit * vx) / Y->brx, 1048576);
    int nuP = 0; float dern = 1e9f; o.hmax = -32000; o.bmin = 32000;
    for (int x = x0; x < x1; x++) {
      int nu = (n0 + x * pn) >> 8;           // -4096 a 4096 : la largeur de la boite
      if (pas > 0) { const float f = floorf(nu * Y->brx / 4096 / pas); if (f != dern) { dern = f; nuP = ent((f + .5f) * pas / Y->brx * 4096); } nu = nuP; }
      if (nu > 16384) nu = 16384; if (nu < -16384) nu = -16384;
      const int n2 = nu * nu >> 12, iu = e.cote ? nu : 2048 - abs(nu); int h = a0 + (a1 * iu >> 12) + (int)((int64_t)a2 * n2 >> 12), g = b0 + (int)((int64_t)b2 * n2 >> 12); if (g < h) h = g = (h + g) >> 1;
      c->haut[j][x] = h < -32000 ? -32000 : h > 32000 ? 32000 : h; c->bas[j][x] = g < -32000 ? -32000 : g > 32000 ? 32000 : g; if (h > o.hmax) o.hmax = h; if (g < o.bmin) o.bmin = g;
    }
    zone(x0, y0, x1, y1); nbC++; return true;
  }
  static int borneN(float v) { return v < 0 ? 0 : v > N ? N : (int)v; }

  void ligneCalques(int j, int y, int X0, int X1, const uint8_t *d, uint32_t *s) const {
    Couches &c = *couches(); const Couches::Yeux &o = c.o[j]; if (y < o.y0 || y >= o.y1) return; const int x0 = X0 > o.x0 ? X0 : o.x0, x1 = X1 < o.x1 ? X1 : o.x1; if (x1 <= x0) return;
    int ly = y * 32 - o.dy; if (o.pasU > 0) { const float l = (y + .5f - o.cy) / o.sk - o.dyU; ly = ent((floorf(l / o.pasU) + .5f) * o.pasU * o.sk * 32); }
    const int16_t *H = c.haut[j], *B = c.bas[j]; uint16_t *ouv = c.ouv; const int loin = o.pas ? o.pas : o.bord + 16; const bool libre = ly - o.hmax >= loin && o.bmin - ly >= loin;      // libre : aucune paupiere sur cette ligne
    if (!libre) for (int x = x0; x < x1; x++) { const int a = ly - H[x], b = B[x] - ly; ouv[x] = o.pas ? (a > 0 && b > 0 ? 256 : 0) : a >= 16 && b >= 16 ? 256 : a <= -16 || b <= -16 ? 0 : borne(a * 8 + 128) * borne(b * 8 + 128) >> 8; }
    for (int i = 0; i < o.nb; i++) {
      const Couches::Calque &q = c.q[j][i]; if (q.garde) memset(c.cov[i] + x0, 0, (x1 - x0) * 2);
      if (y >= q.y0 && y < q.y1) { const int a = q.x0 > x0 ? q.x0 : x0, b = q.x1 < x1 ? q.x1 : x1; if (a < b) ligneCalque(c, j, q, q.garde ? c.cov[i] : nullptr, libre ? c.plein : ouv, y, a, b, X0, d, s); }
      if (libre || i != o.dernier || o.base < 0 || (o.coul == 0xFFFFFFFF && o.bordC == 0xFFFFFFFF)) continue;
      const uint16_t *cb = c.cov[o.base];    // les paupieres, peintes sur le premier calque coupe
      for (int x = x0; x < x1; x++) {
        if (!cb[x] || d[x]) continue; uint32_t &k = s[x - X0];
        if (o.coul != 0xFFFFFFFF && ouv[x] < 256) k = mel(k, o.coul, (256 - ouv[x]) * cb[x] >> 8);
        if (o.bordC != 0xFFFFFFFF && o.bord > 0) {
          const int a = ly - H[x], b = B[x] - ly; int z;
          if (o.pas) z = (a <= 0 && a > -o.pas) || (b <= 0 && b > -o.pas) ? 256 : 0; else { const int m = abs(a) < abs(b) ? abs(a) : abs(b); z = borne((o.bord - m) * 8 + 128); }
          if (z) k = mel(k, o.bordC, z * cb[x] >> 8);
        }
      }
    }
  }

  template <class C> static void lireColonne(C &c, const Couches::Calque &q, int a, const uint8_t *const *lig, int n) {      // v : la couleur si toutes ses cases sont pareilles, sinon 256
    c.i = a; c.v = 0; if (a < 0 || a >= q.n) return;
    for (int m = 0; m < n; m++) { const int k = !lig[m] ? 0 : q.large ? lig[m][a] : lig[m][a >> 1] >> (a & 1) * 4 & 15; c.k[m] = k; if (!m) c.v = k; else if (c.v != k) c.v = 256; }
  }
  // un calque sur une ligne ; dist : distance au bord en 1/64 de pixel, negative dedans, juste seulement pres du bord, du contour et dans le halo
  void ligneCalque(Couches &c, int j, const Couches::Calque &q, uint16_t *cov, const uint16_t *ouv, int y, int xa, int xb, int X0, const uint8_t *d, uint32_t *s) const {
    static const int LOIN = 1 << 24; const uint16_t *dans = q.dans >= 0 ? c.cov[q.dans] : nullptr;
    int32_t u = (int32_t)((uint32_t)q.u0 + (uint32_t)xa * q.ux + (uint32_t)y * q.uy), w = (int32_t)((uint32_t)q.w0 + (uint32_t)xa * q.wx + (uint32_t)y * q.wy); Racine r0(q.a), r1(4096), rg(q.demi), rp(64); if (q.forme == C_ROND && q.c) r0.r = 4096;
    int in0 = xb, in1 = xb;                  // de in0 a in1, on est loin dedans : rien a mesurer
    struct Pres { const Couches::Arete *a; int x0, x1; } pres[48]; int cr[48], nbP = 0, nbX = 0, ix = 0;
    if (q.forme == C_POLY) {                 // les aretes proches de cette ligne, et ou elle entre et sort du polygone
      const int yc = y * 64 + 32;
      for (int m = 0; m < q.n; m++) {
        const Couches::Arete &a = c.ar[q.arete + m];
        if ((a.ya <= yc) != (a.yb <= yc) && nbX < 48) { const int x = a.xa + (int)((int64_t)(yc - a.ya) * (a.xb - a.xa) / (a.yb - a.ya)); int k = nbX++; while (k && cr[k - 1] > x) { cr[k] = cr[k - 1]; k--; } cr[k] = x; }
        const bool bas = a.ya > a.yb, droite = a.xa > a.xb; if ((bas ? a.yb : a.ya) - q.dehors > yc || (bas ? a.ya : a.yb) + q.dehors < yc || nbP >= 48) continue;
        pres[nbP++] = { &a, (droite ? a.xb : a.xa) - q.dehors, (droite ? a.xa : a.xb) + q.dehors };
      }
      if (!nbP && !nbX) return;
    }
    if (q.forme == C_ROND && !q.wx && !q.uy) {      // un rond pas tourne : ou la ligne entre et sort, avant de regarder les pixels
      const int b = q.c ? abs((int)((int64_t)(w >> 10) * q.ky >> 16)) : abs(w >> 10); if (b > 46000 || (uint32_t)(b * b) >= q.dehors2) return; const uint32_t b2 = b * b;
      const int m = q.milieu >> 8, l = (int)((uint64_t)racine(q.dehors2 - b2) * q.parPixel >> 16), a = xa, g = m - l - 2, h = m + l + 3;
      if (g > xa) xa = g < xb ? g : xb; if (h < xb) xb = h > xa ? h : xa; u += (xa - a) * q.ux; in0 = in1 = xb;
      if (q.dedans2 > b2) { const int i = (int)((uint64_t)racine(q.dedans2 - b2) * q.parPixel >> 16), e = m - i + 2, f = m + i - 1; if (f > e) { in0 = e < xa ? xa : e; in1 = f > xb ? xb : f; if (in1 < in0) in0 = in1 = xb; } }
    }
    if (q.forme == C_RECT && !q.wx && !q.uy) {
      const int W = abs(w >> 10) - q.b, bord = q.halo > 32 ? q.halo : 32; if (W - q.c >= bord) return;
      auto px = [&](int v) { return (int)((int64_t)v * q.parPixel >> 16); }; const int dn = q.ep + 40, m = q.milieu >> 8, l = px(q.a + q.c + bord), a = xa, g = m - l - 2, h = m + l + 3;
      if (g > xa) xa = g < xb ? g : xb; if (h < xb) xb = h > xa ? h : xa; u += (xa - a) * q.ux; in0 = in1 = xb;
      if (W - q.c < -dn) { const int i = px(W <= 0 && q.c < dn ? q.a + q.c - dn : q.a), e = m - i + 2, f = m + i - 1; if (i > 0 && f > e) { in0 = e < xa ? xa : e; in1 = f > xb ? xb : f; if (in1 < in0) in0 = in1 = xb; } }
    }
    // tout un morceau plein, loin des bords : une seule couleur ; faux s'il faut quand meme regarder chaque pixel
    auto morceau = [&](int x, int f, uint32_t col) {
      if (q.degrade) return false; const int op = q.op; const uint8_t *p = d + x; uint32_t *t = s + x - X0; const uint16_t *o = q.paupiere ? ouv + x : c.plein;
      if (dans) { const uint16_t *n = dans + x; for (int i = 0; i < f - x; i++) { const int a = n[i]; if (cov) cov[x + i] = a; if (p[i] || !a) continue; t[i] = mel(t[i], col, (a * o[i] >> 8) * op >> 8); } return true; }
      if (cov) for (int i = x; i < f; i++) cov[i] = 256;
      for (int i = 0; i < f - x; i++) { if (p[i]) continue; const int a = o[i] * op >> 8; t[i] = a == 256 ? col : mel(t[i], col, a); }
      return true;
    };
    const bool droit = q.forme == C_PIXELS && !q.wx && !q.uy; const uint8_t *lig[3]; int py[3], nl = 0, tpy = 0; struct Colonne { int i = -1, v, k[3]; } col4[4];
    if (droit) {                             // grille pas tournee : les rangees de cases que touche la ligne, et leur part
      const int b0 = w - q.demiCase, b1 = w + q.demiCase, j1 = b1 >> 16; if (j1 < 0 || b0 >> 16 >= q.h) return;
      for (int b = b0 >> 16; b <= j1; b++) { lig[nl] = b < 0 || b >= q.h ? nullptr : q.g + b * (q.large ? q.n : (q.n + 1) >> 1); py[nl++] = (((b + 1) << 16 < b1 ? (b + 1) << 16 : b1) - (b << 16 > b0 ? b << 16 : b0)) >> 6; tpy += py[nl - 1]; }
    }
    auto mesurer = [&](int U, int W) -> int {
      if (q.forme == C_RECT) {
        const int a = abs(U) - q.a, b = abs(W) - q.b, m = a > b ? a : b;
        if (a <= 0 || b <= 0) return m - q.c; if (m - q.c > q.marge) return LOIN; return r0.de((uint32_t)(a * a) + (uint32_t)(b * b)) - q.c;
      }
      if (!q.c) { const uint32_t n = (uint32_t)(U * U) + (uint32_t)(W * W); return n <= q.dedans2 ? -LOIN : n >= q.dehors2 ? LOIN : r0.de(n) - q.a; }
      int a = (int)((int64_t)U * q.kx >> 16), b = (int)((int64_t)W * q.ky >> 16); a = abs(a); b = abs(b); if (a > 30000) a = 30000; if (b > 30000) b = 30000;
      const uint32_t n = (uint32_t)a * a + (uint32_t)b * b; if (n <= q.dedans2) return -LOIN; if (n >= q.dehors2) return LOIN;
      a = a * q.mx >> 12; b = b * q.my >> 12; const int k0 = r0.de(n), k1 = r1.de((uint32_t)a * a + (uint32_t)b * b); return (int)((int64_t)(k0 * (k0 - 4096) / k1) * q.a >> 12);
    };
    const bool vite = q.halo > 512 && !dans && !q.degrade && (q.forme == C_ROND || q.forme == C_RECT); const uint32_t teinte = q.contour ? q.cont : q.coul; int suite = -1, sx = 0; const uint32_t uni = vue && vue->fond != FOND_PERSO ? vue->fond & 0xFFFFFF : 0xFF000000;
    if (vite && uni < 0xFF000000 && (c.haloDe != teinte || c.haloSur != uni)) { c.haloDe = teinte; c.haloSur = uni; for (int i = 0; i < 129; i++) c.halo[i] = mel(uni, teinte, i); }      // un grand halo : mesure un pixel sur huit, droit entre les deux
    const int xd = xa; if (vite) { const int k = xa & 7; xa -= k; u -= k * q.ux; w -= k * q.wx; }      // toujours les memes points de mesure, quelle que soit la partie redessinee
    for (int x = xa; x < xb; x++, u += q.ux, w += q.wx) {
      if (vite && !(x & 7) && (x + 8 < in0 || x >= in1)) {
        const int D = sx == x && suite >= 0 ? suite : mesurer(u >> 10, w >> 10);
        if (D > 64) {
          const int E = mesurer((u + 8 * q.ux) >> 10, (w + 8 * q.wx) >> 10);
          if (E > 64) {
            if (D < q.halo || E < q.halo) {
              const int F = D > q.halo + 256 ? q.halo + 256 : D, G = E > q.halo + 256 ? q.halo + 256 : E;
              const bool simple = uni < 0xFF000000 && q.op == 256; int di8 = F * 8;
              for (int i = 0; i < 8; i++, di8 += G - F) {
                const int di = di8 >> 3; if (di >= q.halo || x + i < xd || x + i >= xb || d[x + i]) continue;
                const int h = 256 - (int)((uint32_t)di * (uint32_t)q.ihalo >> 16), z = (h * h >> 9) * (q.paupiere ? ouv[x + i] : 256) >> 8; uint32_t &t = s[x + i - X0]; if (simple && t == uni) { t = c.halo[z]; continue; } t = mel(t, teinte, z * q.op >> 8);
              }
            }
            suite = E; sx = x + 8; x += 7; u += 7 * q.ux; w += 7 * q.wx; continue;
          }
        }
      }
      if (x < xd) continue;
      if (x == in0 && in1 > in0 && morceau(in0, in1, q.coul)) { u += (in1 - in0) * q.ux; if ((x = in1) >= xb) break; }
      if (q.forme == C_POLY) {               // jusqu'a la prochaine arete proche, tout est pareil : dedans ou dehors
        int f = xb * 64, xc = x * 64 + 32; for (int m = 0; m < nbP && f > xc; m++) if (pres[m].x1 >= xc) { if (pres[m].x0 <= xc) f = xc; else if (pres[m].x0 < f) f = pres[m].x0; }
        const int n = ((f - 33) >> 6) + 1 - x; if (n > 2) {
          while (ix < nbX && cr[ix] <= xc) ix++;
          if (!(ix & 1) || morceau(x, x + n, q.coul)) { u += (n - 1) * q.ux; w += (n - 1) * q.wx; x += n - 1; continue; }
        }
      }
      if (dans && !dans[x]) { if (q.forme == C_POLY) { const int xc = x * 64 + 32; while (ix < nbX && cr[ix] <= xc) ix++; } continue; }      // rien ne depasse du calque qui le contient
      int dist, co; uint32_t col = q.coul; const int U = u >> 10, W = w >> 10;
      if (x >= in0 && x < in1) dist = -LOIN; else switch (q.forme) {
        case C_ROND: case C_RECT: dist = mesurer(U, W); break;
        case C_ANNEAU: { const uint32_t n = (uint32_t)(U * U) + (uint32_t)(W * W); if (n >= q.dehors2 || n <= q.dedans2) continue; dist = abs(r0.de(n) - q.a) - (q.b >> 1); } break;
        case C_POLY: {
          const int xc = x * 64 + 32; while (ix < nbX && cr[ix] <= xc) ix++;
          int best = q.marge;
          for (int m = 0; m < nbP; m++) {
            if (xc < pres[m].x0 || xc > pres[m].x1) continue; const Couches::Arete &a = *pres[m].a; int du = U - a.ua, dw = W - a.wa; const int le = (int)(((int64_t)du * a.ex + (int64_t)dw * a.ey) >> 14);
            if (le > 0 && le < a.len) { const int z = abs((int)(((int64_t)a.ex * dw - (int64_t)a.ey * du) >> 14)); if (z < best) best = z; continue; }
            if (le > 0) { du = U - a.ub; dw = W - a.wb; } du = abs(du); dw = abs(dw); if (du >= best || dw >= best) continue;
            const uint32_t n = (uint32_t)(du * du) + (uint32_t)(dw * dw); if (n < (uint32_t)(best * best)) best = rp.de(n);
          }
          if (best >= q.marge) best = LOIN; dist = ix & 1 ? -best : best;
        } break;
        default: {                           // grille : la moyenne des cases que touche le pixel
          const int h = q.demiCase, a0 = u - h, a1 = u + h, b0 = w - h, b1 = w + h, i0 = a0 >> 16, i1 = a1 >> 16; if (i1 < 0 || i0 >= q.n) continue;
          const uint32_t tot = (uint32_t)(h >> 5) * (h >> 5); uint32_t A = 0, R = 0, G = 0, Bl = 0; int seul = -1; bool memes = true;
          if (droit) {                       // une colonne de cases sert a plusieurs pixels : elle n'est lue qu'une fois
            for (int a = i0; a <= i1; a++) {
              Colonne &C = col4[a & 3]; if (C.i != a || a < 0) lireColonne(C, q, a, lig, nl);
              if (seul < 0) seul = C.v; if (C.v != seul || C.v == 256) memes = false;
            }
            if (memes) {                     // jusqu'ou va cette couleur : tout le morceau d'un coup
              int n = 0; Colonne C;
              if (q.ux > 0) { int e = i1; while (e + 1 < q.n) { lireColonne(C, q, e + 1, lig, nl); if (C.v != seul) break; e++; } n = (((e + 1) << 16) - 1 - a1) / q.ux; }
              else if (q.ux < 0) { int e = i0; while (e > 0) { lireColonne(C, q, e - 1, lig, nl); if (C.v != seul) break; e--; } n = (a0 - (e << 16)) / -q.ux; }
              if (n < 0) n = 0; if (n > xb - 1 - x) n = xb - 1 - x;
              if (!seul || morceau(x, x + n + 1, q.pal[seul])) { x += n; u += n * q.ux; continue; }
              col = q.pal[seul]; dist = -LOIN; break;
            }
            for (int a = i0; a <= i1; a++) {
              const Colonne &C = col4[a & 3]; if (!C.v) continue; const uint32_t wx = (((a + 1) << 16 < a1 ? (a + 1) << 16 : a1) - (a << 16 > a0 ? a << 16 : a0)) >> 6;
              if (C.v < 256) { const uint32_t f = wx * tpy, z = q.pal[C.v]; A += f; R += (z >> 16 & 255) * f; G += (z >> 8 & 255) * f; Bl += (z & 255) * f; continue; }
              for (int m = 0; m < nl; m++) if (C.k[m]) { const uint32_t f = wx * py[m], z = q.pal[C.k[m]]; A += f; R += (z >> 16 & 255) * f; G += (z >> 8 & 255) * f; Bl += (z & 255) * f; }
            }
            if (!A) continue; col = (R / A) << 16 | (G / A) << 8 | Bl / A; co = tot ? A * 256 / tot : 256; if (co > 256) co = 256; dist = -LOIN; goto mesure;
          }
          const int j0 = b0 >> 16, j1 = b1 >> 16; int v[3][3]; if (j1 < 0 || j0 >= q.h) continue;
          for (int b = j0; b <= j1; b++) for (int a = i0; a <= i1; a++) { const int k = a < 0 || b < 0 || a >= q.n || b >= q.h ? 0 : q.large ? q.g[b * q.n + a] : q.g[b * ((q.n + 1) >> 1) + (a >> 1)] >> (a & 1) * 4 & 15; v[b - j0][a - i0] = k; if (seul < 0) seul = k; else if (k != seul) memes = false; }
          if (memes) { if (!seul) continue; col = q.pal[seul]; dist = -LOIN; break; }
          for (int b = j0; b <= j1; b++) {
            const int wy = (((b + 1) << 16 < b1 ? (b + 1) << 16 : b1) - (b << 16 > b0 ? b << 16 : b0)) >> 6;
            for (int a = i0; a <= i1; a++) { const int k = v[b - j0][a - i0]; if (!k) continue; const int wx = (((a + 1) << 16 < a1 ? (a + 1) << 16 : a1) - (a << 16 > a0 ? a << 16 : a0)) >> 6; const uint32_t f = (uint32_t)(wx * wy), z = q.pal[k]; A += f; R += (z >> 16 & 255) * f; G += (z >> 8 & 255) * f; Bl += (z & 255) * f; }
          }
          if (!A) continue; col = (R / A) << 16 | (G / A) << 8 | Bl / A; co = tot ? A * 256 / tot : 256; dist = -LOIN; if (co > 256) co = 256; goto mesure;
        }
      }
      if (dist >= 32 && dist >= q.halo) continue;
      co = couv6(-dist);
    mesure:;
      const int coupe = dans ? dans[x] : 256; co = co * coupe >> 8; if (cov) cov[x] = co;
      if (d[x]) continue; const int lid = q.paupiere ? ouv[x] : 256; int a = co * lid >> 8;
      if (dist > 0 && dist < q.halo) { const int h = 256 - (int)((int64_t)dist * q.ihalo >> 16), z = (h * h >> 9) * (lid * coupe >> 8) >> 8; if (z > a) a = z; }
      if (!a) continue;
      if (q.degrade) {
        int t; t = q.radial ? rg.de((uint32_t)(U * U) + (uint32_t)(W * W)) * (q.idemi >> 8) >> 8 : (W * (q.idemi >> 8) >> 9) + 128;
        col = mel(col, q.deg, t);
      }
      if (q.contour && dist > -LOIN) col = mel(q.cont, col, couv6(-dist - q.ep));
      s[x - X0] = mel(s[x - X0], col, a * q.op >> 8);
    }
  }

  void ligneCercle(int y, int x0, int x1, uint32_t *s) const {      // un anneau de 8 pixels, lisse a l'interieur ; du bord vers le centre, on s'arrete des qu'il est fini
    const int R = 112, dy = 2 * y + 1 - N; const uint32_t k = cercle & 0xFFFFFF;      // en demi-pixels
    auto part = [&](int x) { const int dx = 2 * x + 1 - N; return borne((dx * dx + dy * dy - 4 * R * R) * 32 / R + 128); };
    static uint8_t plein[N / 2]; static bool pret = false;      // combien de pixels entierement dans l'anneau, a chaque bout de la ligne
    if (!pret) { for (int j = 0; j < N / 2; j++) { const int d = 2 * j + 1 - N; int i = 0; for (; i < N / 2; i++) { const int e = 2 * i + 1 - N; if ((e * e + d * d - 4 * R * R) * 32 / R + 128 < 256) break; } plein[j] = i; } pret = true; }
    const int p = plein[y < N / 2 ? y : N - 1 - y]; int a = x0, b = x1 - 1, c;
    for (; a < x1 && a < p; a++) s[a - x0] = k; for (; b >= a && b >= N - p; b--) s[b - x0] = k;
    for (; a < x1 && a < N / 2 && (c = part(a)); a++) s[a - x0] = mel(s[a - x0], k, c);
    for (; b >= a && b >= N / 2 && (c = part(b)); b--) s[b - x0] = mel(s[b - x0], k, c);
  }
  static void derouler(const uint8_t *calque, int y, uint8_t *l) {        // 3 bits de longueur, 5 bits de couleur
    const uint8_t *c = calque + N * 2 + (calque[y * 2] | calque[y * 2 + 1] << 8);
    for (int x = 0; x < N;) { int n = (*c >> 5) + 1, k = *c++ & 31; while (n-- && x < N) l[x++] = k; }
  }
  void ligne(const Visage &v, int y, int x0, int x1, uint32_t *s) const {
    const uint8_t *base = (const uint8_t *)(vue ? vue->source : &v); uint8_t local[N], *d = vue ? vd : local; bool dv = false; const int ys = vue ? vue->Y[y] : y;      // dv : quelque chose passe devant les yeux sur cette ligne
    if (vue && vue->fond != FOND_PERSO) {    // l'oeil seul : rien devant, une couleur derriere
      if (vy != -2) { memset(vd, 0, N); vy = -2; } const uint32_t k = vue->fond & 0xFFFFFF; for (int i = 0; i < x1 - x0; i++) s[i] = k;
    }
    else if (vue && ys == vy && x0 >= vx0 && x1 <= vx1) dv = vdv;
    else {
      uint8_t f[N], a[N]; uint32_t *c = vue ? vs : s - x0, pal[32]; memcpy(pal, v.pal, sizeof pal); derouler(base + v.fond, ys, f);
      if (vue) { derouler(base + v.devant, ys, a); const uint8_t *X = vue->X; for (int x = x0; x < x1; x++) { const int i = X[x], k = a[i]; d[x] = k; if (k) dv = true; c[x] = pal[k ? k : f[i]]; } vy = ys; vx0 = x0; vx1 = x1; vdv = dv; }
      else { derouler(base + v.devant, ys, d); for (int x = x0; x < x1; x++) { const int k = d[x]; if (k) dv = true; c[x] = pal[k ? k : f[x]]; } }
    }
    if (vue && vue->fond == FOND_PERSO) memcpy(s, vs + x0, (x1 - x0) * 4);
    for (int i = 0; i < nb; i++) if (!enCalques[i]) ligneOeil(o[i], y, x0, x1, dv ? d : nullptr, s);
    if (aBouche && y >= b.y0 && y < b.y1) ligneBouche(y, x0, x1, d, s);
    if (nbC) for (int i = 0; i < nb; i++) if (enCalques[i]) ligneCalques(i, y, x0, x1, d, s);      // par-dessus la bouche, comme sur le site
    if (cercle) ligneCercle(y, x0, x1, s);
  }

  // ---- ce qui a change depuis l'image d'avant ----
  struct Trace { uint32_t oeil[4], iris[4], fixe[4]; Rect rIris[4], rOeil[4]; Paup paup[4]; uint32_t calque[4][MAXC]; Rect rCalque[4][MAXC]; uint8_t nbC[4]; uint32_t bouche; Rect rBouche; int nb; bool vide = true; };      // une par ecran
  static uint32_t empreinte(const void *p, size_t n, uint32_t h = 2166136261u) { const uint32_t *m = (const uint32_t *)p; for (n >>= 2; n--; m++) { h = (h ^ *m) * 16777619u; h ^= h >> 15; } return h; }
  Rect boite(int x0, int y0, int x1, int y1) const { x0 &= -g; y0 &= -g; x1 = (x1 + g - 1) & -g; y1 = (y1 + g - 1) & -g; return { (int16_t)(x0 < 0 ? 0 : x0), (int16_t)(y0 < 0 ? 0 : y0), (int16_t)(x1 > N ? N : x1), (int16_t)(y1 > N ? N : y1) }; }
  // apres preparer : les rectangles a redessiner, dans r (60 au plus), et la trace mise a jour. Le reste de l'ecran est deja juste.
  int changements(Trace &a, Rect *r) const {
    int n = 0; const bool tout = a.vide || a.nb != nb; a.vide = false; a.nb = nb;
    auto noter = [&](bool change, Rect &avant, const Rect &la) { if (change || tout) { if (!tout && n < 59 && avant.x1 > avant.x0) r[n++] = avant; if (n < 60) r[n++] = la; } avant = la; };
    int z = 0;
    for (int i = 0; i < nb; i++) {
      const Rect oeil = zones[z++];
      auto bande = [&](int y0, int y1) { Rect b = boite(oeil.x0, y0 >> 4, oeil.x1, (y1 >> 4) + 1); if (b.y0 < oeil.y0) b.y0 = oeil.y0; if (b.y1 > oeil.y1) b.y1 = oeil.y1; if (b.y1 > b.y0 && n < 60) r[n++] = b; };      // en 1/16 de pixel
      if (!enCalques[i]) {
        PO q = o[i]; const int m = q.nu || q.plein ? 0 : q.ri + 40;      // l'iris et ses reflets, a part : le regard bouge bien plus souvent que les paupieres
        const Rect ri = boite((q.x + q.ix - m) >> 4, (q.y + q.iy - m) >> 4, ((q.x + q.ix + m) >> 4) + 1, ((q.y + q.iy + m) >> 4) + 1);
        const int ir[] = { q.ix, q.iy, q.ri, q.rp, q.fente, q.coeur }; const uint32_t hi = m ? empreinte(ir, sizeof ir) : 0;
        q.ix = q.iy = q.ri = q.rp = q.inv = q.invp = q.vi = q.vp = q.fente = q.coeur = 0;
        const Paup P = paup(q); const int pa[] = { q.h0, q.sl, q.hk, q.b0, q.bk }; const uint32_t h = empreinte(pa, sizeof pa); const int po[] = { q.x, q.y, q.rx, q.ry, q.seul, q.plein, q.nu, (int)q.blanc, (int)q.iris, (int)q.paup, (int)q.trt }; const uint32_t f = empreinte(po, sizeof po);
        const bool co = f != a.fixe[i] || a.nbC[i]; noter(co, a.rOeil[i], oeil);
        if (!co && !tout && !q.plein && h != a.oeil[i]) { const Paup &A = a.paup[i]; const int m = trait + 8 > 128 ? trait + 8 : 128; bande(q.y + (A.h0 < P.h0 ? A.h0 : P.h0) - 24, q.y + (A.h1 > P.h1 ? A.h1 : P.h1) + m + 16); bande(q.y + (A.b0 < P.b0 ? A.b0 : P.b0) - 24, q.y + (A.b1 > P.b1 ? A.b1 : P.b1) + 60); }
        a.paup[i] = P; a.fixe[i] = f; if (!co && !tout) noter(hi != a.iris[i], a.rIris[i], ri); else a.rIris[i] = ri;
        a.oeil[i] = h; a.iris[i] = hi; a.nbC[i] = 0; continue;
      }
      const Couches &c = *couches(); const Couches::Yeux &y = c.o[i]; const int l = y.x1 > y.x0 ? y.x1 - y.x0 : 0; uint32_t h = empreinte(&y, sizeof y);      // paupieres et boite de l'oeil
      int mi[2] = { 32767, 32767 }, ma[2] = { -32768, -32768 }; for (int k = 0; k < 2; k++) { const int16_t *p = (k ? c.bas[i] : c.haut[i]) + y.x0; for (int x = 0; x < l; x++) { const int v = p[x]; h = (h ^ (uint16_t)v) * 16777619u; if (v < mi[k]) mi[k] = v; if (v > ma[k]) ma[k] = v; } }
      const int fx[] = { y.nb, y.base, y.dernier, y.x0, y.x1, y.y0, y.y1, y.bord, y.pas, (int)y.coul, (int)y.bordC }; const uint32_t f = empreinte(fx, sizeof fx);
      const int m = y.bord + y.pas * 2 + 64; auto seize = [&](int v) { return (v + y.dy) >> 1; }; const Paup P = { seize(mi[0] - m), seize(ma[0] + m), seize(mi[1] - m), seize(ma[1] + m) };
      const bool co = f != a.fixe[i] || a.nbC[i] != y.nb; noter(co, a.rOeil[i], oeil);
      if (!co && !tout && h != a.oeil[i]) { const Paup &A = a.paup[i]; bande(A.h0 < P.h0 ? A.h0 : P.h0, A.h1 > P.h1 ? A.h1 : P.h1); bande(A.b0 < P.b0 ? A.b0 : P.b0, A.b1 > P.b1 ? A.b1 : P.b1); }
      a.oeil[i] = h; a.fixe[i] = f; a.paup[i] = P; a.nbC[i] = y.nb;
      for (int k = 0; k < y.nb; k++) {
        const Couches::Calque &q = c.q[i][k]; uint32_t e = empreinte(&q, sizeof q); if (q.forme == C_POLY) e = empreinte(c.ar + q.arete, q.n * sizeof(Couches::Arete), e);
        const Rect b = q.x1 > q.x0 && q.y1 > q.y0 ? boite(q.x0, q.y0, q.x1, q.y1) : Rect{ 0, 0, 0, 0 }; if (!co && !tout) noter(e != a.calque[i][k], a.rCalque[i][k], b); else a.rCalque[i][k] = b;
        a.calque[i][k] = e;
      }
    }
    const Rect vide = { 0, 0, 0, 0 }; const uint32_t h = aBouche ? empreinte(&b, sizeof b) : 0; noter(h != a.bouche, a.rBouche, aBouche ? zones[z] : vide); a.bouche = h;
    return n;
  }

  static float limite(float v) { return v < -1 ? -1 : v > 1 ? 1 : v; }
  static void bouge(const Humeur &, float *c) { c[10] = c[11] = c[12] = 0; }      // seules les etapes font bouger la bouche
  static void bouge(const Etape &e, float *c) { c[10] = e.bx * .01f; c[11] = e.coin * .01f; c[12] = e.tire * .01f; }
  template <class F> static void cible(const F &f, float *c) { c[0] = f.haut * .01f; c[1] = f.bas * .01f; c[2] = f.incl * .01f; c[3] = f.sourire * .1f; c[4] = f.ouvert * .1f; c[5] = f.large * .01f; c[6] = f.pupille * .01f; c[7] = f.oeil * .01f; c[8] = f.rx * .01f; c[9] = f.ry * .01f; bouge(f, c); }
  void figer(int h) { humeur = h; float c[13]; cible(fiche(), c); memcpy(p, c, sizeof p); memcpy(mv, c + 10, sizeof mv); gx = c[8]; gy = c[9]; clin = 0; jouee = nullptr; vu = nullptr; hp = hc = teinte(); }      // pose fixe, sans animation
  bool anime(const Humeur &f) const { return f.nbEtapes > 1 && etapes && f.etape + f.nbEtapes <= nbEtapes; }
  void jouer(const Humeur &f, uint32_t ms, float *c) const {      // la pose d'une humeur animee, ms apres son debut : meme calcul que dans moteur.js
    static const float MINI[13] = { 0, 0, -1, -10, 0, .2f, .15f, -1, -1, -1, -1, -1, 0 }, MAXI[13] = { 1, .6f, 1, 10, 20, 1.5f, .9f, 1, 1, 1, 1, 1, 1 };
    const Etape *l = etapes + f.etape; int n = f.nbEtapes, i = 0; uint32_t total = 0, u; float x = 1; for (int j = 0; j < n; j++) total += (l[j].tenue + l[j].passage) * 100;
    if (f.drapeaux & UNE_FOIS && ms >= total - l[0].passage * 100) i = n - 1;
    else { u = total ? ms % total : 0; while (u >= l[i].tenue * 100u) { u -= l[i].tenue * 100; i = (i + 1) % n; uint32_t q = l[i].passage * 100; if (u < q) { x = (float)u / q; break; } u -= q; if (!i) break; } }
    const Etape &e = l[i]; cible(e, c);
    if (x < 1) { float a[13]; cible(l[(i + n - 1) % n], a); float m = e.effet == 1 ? 1 : e.effet == 2 ? 1 - expf(-5 * x) * cosf(11 * x) : x * x * (3 - 2 * x); for (int j = 0; j < 13; j++) c[j] = a[j] + (c[j] - a[j]) * m; }
    if (e.effet == 3) { c[8] += .12f * sinf(ms * .047f); c[3] += .9f * sinf(ms * .061f); c[2] += .06f * sinf(ms * .053f); }
    for (int j = 0; j < 13; j++) c[j] = c[j] < MINI[j] ? MINI[j] : c[j] > MAXI[j] ? MAXI[j] : c[j];
  }

  void animer(uint32_t ms) {
    const Humeur &f = fiche(); if (&f != jouee) { jouee = &f; debut = ms; hp = hc; hc = teinte(); if (vu && trouverJeu(*vu, f.code) != jeu) finClin = ms + 220; }      // d'autres yeux : un clignement cache le changement
    float c[13]; const bool an = anime(f); if (an) jouer(f, ms - debut, c); else cible(f, c);
    float dt = (ms - t) * .001f; if (dt > .1f) dt = .1f;
    t = ms;
    float s = an ? (ms - debut) * .002f : 0; if (s > 1) s = 1;      // l'arrivee se fait en douceur, puis l'animation est suivie de pres
    float k = 1 - expf(-dt * ((f.vitesse ? f.vitesse : 9) + 60 * s * s));
    for (int i = 0; i < 8; i++) p[i] += (c[i] - p[i]) * k;
    for (int i = 0; i < 3; i++) { const float e = c[10 + i] - mv[i]; mv[i] = fabsf(e) < .002f ? c[10 + i] : mv[i] + e * k; }      // s'arrete net : une bouche immobile n'est pas recalculee
    if (f.souffle) { p[4] = c[4] + f.souffle * .1f * sinf(t * (f.souffleV * .0001f)); if (p[4] < 0) p[4] = 0; }
    if ((int32_t)(t - prochRegard) > 0) {
      float a = hasard(3) == 0 ? 0 : f.regard * .0001f;
      cgx = (hasard(200) - 100) * a; cgy = (hasard(160) - 80) * a;
      prochRegard = t + 600 + hasard(2200);
    }
    float kr = k * 1.4f > 1 ? 1 : k * 1.4f;
    gx += (limite(c[8] + cgx) - gx) * kr; gy += (limite(c[9] + cgy) - gy) * kr;
    if ((int32_t)(t - prochClin) > 0) { finClin = f.clin ? t + 220 : t; prochClin = t + (1800 + hasard(3800)) * 10 / (f.clin ? f.clin : 10); }
    int32_t r = finClin - t;
    clin = r > 0 && r <= 220 ? 1 - fabsf(r - 110) / 110.0f : 0;
  }
};

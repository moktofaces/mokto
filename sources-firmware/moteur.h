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

#pragma pack(push, 1)
struct Oeil   { uint8_t x, y, rx, ry; int8_t cote; uint8_t ri, fente, lueur; uint32_t blanc, iris, paup, trt; };   // 24 octets, unites de 2 pixels
struct Bouche { uint8_t x, y, w, style, actif, lueur, ep, haut; uint32_t trt, dedans, dent, langue; };             // 24 octets ; actif : 0 sans bouche, 1 oui, 50 a 200 oui et taille des dents en % ; ep, haut : epaisseur et hauteur en %, 0 = 100
struct Visage { char nom[32]; uint32_t pal[32]; uint8_t nbYeux, grain, res0[2]; Oeil yeux[4]; Bouche bouche; uint32_t fond, devant, res1[7]; };  // 320 octets ; grain : taille des pixels des yeux et de la bouche, 1, 2, 4 ou 8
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
  char ssid[33], mdp[65]; uint8_t rotation, res0; char nom[24]; uint8_t nbHumeurs, nbAlias, nbEtapes, res1; uint32_t humeurs, alias, etapes;   // nom : a l'octet 112, vide = nom automatique ; humeurs : a l'octet 136
  uint32_t taille; char code[16]; uint32_t jeton;        // a l'octet 152 : taille du paquet, code de l'envoi par wifi, nombre tire au hasard a chaque envoi
  uint8_t res[256 - 12 - 33 - 65 - 2 - 24 - 16 - 24];
  uint32_t debut[32];                        // position de chaque visage
};
#pragma pack(pop)
static_assert(sizeof(Visage) == 320 && sizeof(Pack) == 384 && sizeof(Humeur) == 64 && sizeof(Etape) == 16 && sizeof(Alias) == 32, "format");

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
static inline int couv(int d) { return borne(d * 16 + 128); }      // distance en 1/16 de pixel -> opacite
static inline int disque(int n, int m) { return n <= -8 * m ? 0 : n >= 8 * m ? 256 : couv(n / m); }      // couv(n / m), ne divise que sur le bord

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
  int nb = 0; bool aBouche = false; const Bouche *bFaite = nullptr; float bP[6]; uint8_t bD = 0;      // bouche deja calculee, et avec quels reglages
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

  void preparer(const Visage &v) {           // calculs faits une fois par image
    const Humeur &fi = fiche(); const int gr = v.grain == 2 || v.grain == 4 || v.grain == 8 ? v.grain : 1;
    if (g != gr) { g = gr; for (int i = 0; i < N; i++) cx[i] = (i - i % g) * 16 + g * 8; bord = g * 8 > 34 ? g * 8 : 34; trait = g * 12 > 36 ? g * 12 : 36; bFaite = nullptr; }
    nb = v.nbYeux > 4 ? 4 : v.nbYeux; X0 = Y0 = N; X1 = Y1 = 0; nbZones = 0;
    for (int i = 0; i < nb; i++) {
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
    b.style = m.style; b.fx = m.x * 2 + mv[0] * m.w; b.x = ent(b.fx); b.fx16 = ent(b.fx * 16); const int db1 = mv[0] != 0; b.tire = false; b.rose = m.langue != m.dedans ? m.langue : 0xFF7088; b.trt = m.style == 4 || m.style == 5 || m.style == 10 ? lueur(m.trt, m.lueur) : m.trt; b.dedans = lueur(m.dedans, m.lueur); b.dent = m.dent; b.langue = m.langue;
    float op = p[4] * 2 * HT, cour = p[3] * 2 * HT, Y = m.y * 2;
    if (m.style == 4 || m.style == 5) {                      // 4 = charbons, 5 = barres LED
      bFaite = nullptr;
      float pas = m.w * .5f * p[5]; int mx = 0;
      for (int i = -4; i <= 4; i++) {
        float q = i * i / 16.0f; b.hx[i + 4] = ent((b.fx + i * pas) * 16); b.hy[i + 4] = ent((Y + cour * .8f * (.5f - q) + mv[1] * .35f * pas * i) * 16);
        float h = m.style == 5 ? (p[4] > 2 ? fabsf(sinf(t * .006f + i * 1.7f)) * op * .45f : 0) + 2 : op * .5f * (1 - q);
        b.hh[i + 4] = ent(h * 16); if (b.hh[i + 4] > mx) mx = b.hh[i + 4];
      }
      b.pas = ent(pas * 16); if (b.pas < 1) b.pas = 1; b.r = ent((m.style == 5 ? (b.pas * 2 / 5 < 44 ? b.pas * 2 / 5 + 1 : 44) : 74) * E); if (g > 1 && b.r < g * 8) b.r = g * 8;
      int e = 28 + mx / 16 + (E > 1 || HT > 1 ? 16 : 0) + ent(fabsf(mv[1]) * 1.4f * pas); b.y0 = ((int)Y - e) & -g; b.y1 = ((int)Y + e + g - 1) & -g; b.xa = (((b.hx[0] - b.r) >> 4) - 2) & -g; b.xb = (((b.hx[8] + b.r) >> 4) + 2 + g) & -g; const int ex = (E > 1 ? 12 : 8) + db1; zone(b.x - ent(4 * pas) - ex, b.y0, b.x + ent(4 * pas) + ex, b.y1); return;
    }
    float w = m.w * 2 * p[5]; if (w < 8) w = 8; const float ep = (g * .6f > 3.2f ? g * .6f : 3.2f) * E; const int ex = (E > 1 ? ent(ep / 2) : 0) + db1; if (m.lueur && op < 12 && !(fi.drapeaux & BOUCHE_FERMEE)) op = 12;
    const float pen = mv[1] * .35f * w; b.tire = m.style == 9 || mv[2] > .02f;
    if (bFaite == &m && !memcmp(bP + 3, mv, sizeof mv) && bP[0] == p[3] && bP[1] == p[4] && bP[2] == p[5] && bD == fi.drapeaux) { zone(b.x - ent(w) - 6 - ex, b.y0, b.x + ent(w) + 6 + ex, b.y1); return; }      // rien n'a bouge : pas de racines carrees
    bFaite = &m; bP[0] = p[3]; bP[1] = p[4]; bP[2] = p[5]; memcpy(bP + 3, mv, sizeof mv); bD = fi.drapeaux; b.xa = N; b.xb = 0;
    float rond = op > 8 ? 1 - fabsf(p[3]) / 4 : 0; if (rond < 0) rond = 0;
    int lo = N * 16, hi = 0;
    if (m.style > 5 && m.style != 9) {       // les formes a part, meme calcul dans moteur.js
      for (int x = 0; x < N; x++) {
        b.oh[x] = 1; b.ob[x] = 0; b.dh[x] = 32; b.db[x] = -32; b.lg[x] = 0; b.haut[x] = b.bas[x] = 0; if (!forme(m.style, x, w, ep, op, cour, Y, HT, D, m.langue != m.dedans, pen)) continue;
        if (b.tire) { const int l = tirer(m.style, x, w, ep, op, HT, Y + cour * .25f, pen); if (l > hi) hi = l; }
        if (x < b.xa) b.xa = x; b.xb = x + 1;
        if (b.oh[x] < b.ob[x]) { if (b.oh[x] < lo) lo = b.oh[x]; if (b.ob[x] > hi) hi = b.ob[x]; }
        if (b.dh[x] < b.db[x]) { if (b.dh[x] < lo) lo = b.dh[x]; if (b.db[x] > hi) hi = b.db[x]; }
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
      if (m.style == 1) dh = 9 * D;
      if (m.style == 2) { float z = 1 - fabsf(a - w * .55f) / (9 * D); db = z > 0 ? z * 18 * D : 0; }
      if (m.style == 3) { float mi = 20 * D, z = fmodf(d + mi * 24, mi * 2), l = z < mi ? z : z - mi; float g = l < 3 * D || l > 17 * D ? 0 : 11 * D; if (z < mi) dh = g; else db = g; }
      if (m.langue != m.dedans && c < w * .62f) lg = op * .45f * sqrtf(1 - c * c / (w * w * .3844f));
      b.dh[x] = ent(dh * 16); b.db[x] = ent(db * 16); b.lg[x] = ent(lg * 16);
      int oh = b.oh[x] - (m.style == 2 ? b.db[x] : 0); if (oh < lo) lo = oh; if (b.ob[x] > hi) hi = b.ob[x]; if (b.tire) { const int l = tirer(m.style, x, w, ep, op, HT, Y + cour * .25f, pen); if (l > hi) hi = l; }
    }
    b.y0 = (lo / 16 - 2) & -g; b.y1 = (hi / 16 + 1 + g) & -g; zone(b.x - ent(w) - 6 - ex, b.y0, b.x + ent(w) + 6 + ex, b.y1);
  }
  // une colonne de la langue tiree : lh son haut, lb son bas, lc le bas de son contour ; toujours sortie pour le style 9, ailleurs c'est l'humeur qui la sort
  int tirer(int st, int x, float w, float ep, float op, float HT, float Y, float pen) {
    const float tire = mv[2], a = abs(cx[x] - b.fx16), tw = w * (st == 8 || st >= 11 ? .3f : .4f), r = st == 9 || tire > .25f ? 1 : tire * 4, tl = tw * (.7f + (op < 20 ? op : 20) * .02f) * HT * 1.1f * (st == 9 ? 1 + .6f * tire : 1.3f * tire), v = a / ent(tw * 16), z = a / ent((tw + ep * r) * 16); const int h = b.haut[x], s = b.bas[x], j = st == 6 || st == 10 ? ent((Y + pen * limite((cx[x] / 16.0f - b.fx) / w)) * 16) : s;      // j : d'ou pend la langue ; une ligne droite sous les levres en vagues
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
  void zone(int x0, int y0, int x1, int y1) { x0 &= -g; y0 &= -g; x1 = (x1 + g - 1) & -g; y1 = (y1 + g - 1) & -g; if (x0 < 0) x0 = 0; if (y0 < 0) y0 = 0; if (x1 > N) x1 = N; if (y1 > N) y1 = N; if (x0 < X0) X0 = x0; if (y0 < Y0) Y0 = y0; if (x1 > X1) X1 = x1; if (y1 > Y1) Y1 = y1;
    if (x1 > x0 && y1 > y0) zones[nbZones++] = { (int16_t)x0, (int16_t)y0, (int16_t)x1, (int16_t)y1 }; }

  static int coeur(int rp, int x, int y) {   // distance au bord : un carre sur la pointe et deux ronds
    int a = rp * 80 / 100, r = a * 181 >> 8; x = abs(x); y -= a / 10;
    int c = (a - x - abs(y)) * 181 >> 8, u = x - a / 2, w = y + a / 2, d = (r * r - u * u - w * w) / (2 * r + 1);
    return c > d ? c : d;
  }
  // Un oeil sur une ligne. Meme resultat que pxOeil de moteur.js, mais ce qui est cache ou plein n'est pas calcule.
  // Tout tient en 32 bits : les distances trop grandes sont ecartees avant d'etre multipliees (vi et vp : seuils ou couv vaut 0).
  void ligneOeil(const PO &q, int y, int x0, int x1, const uint8_t *d, uint32_t *s) const {
    const int dy = cx[y] - q.y; if (abs(dy) > q.ry + 64) return;
    const int uy = dy * dy * q.ay >> 12; if (((65536 - uy) * q.rm >> 17) <= -bord - 8) return;
    int a = (q.x - q.rx - 72 + 15) >> 4, b = ((q.x + q.rx + 56) >> 4) + 1; if (g > 1) { a &= -g; b = (b + g - 1) & -g; } if (a < x0) a = x0; if (b > x1) b = x1;
    const int ay = dy - q.iy, ay2 = ay * ay, cl = ay > 0 ? ay * 110 / q.ri : 0; const uint32_t irisL = mel(q.iris, 0xFFFFFF, borne(cl));      // bas lumineux
    const int r1 = q.ri * 30 / 100, u1 = q.ri * 34 / 100, w1 = ay + q.ri * 38 / 100, m1 = 2 * r1 + 1, n1 = r1 * r1 - w1 * w1;                  // les deux reflets
    const int r2 = q.ri * 14 / 100, u2 = q.ri * 36 / 100, w2 = ay - q.ri * 40 / 100, m2 = 2 * r2 + 1, n2 = r2 * r2 - w2 * w2;
    const int ri2 = q.ri * q.ri, ri3 = q.ri / 3, fr = q.ri * 9 / 10, nf = fr * fr - ay2, np = q.rp * q.rp - ay2, demi = q.rx / 2;
    for (int x = a; x < b; x++) {
      if (d[x]) continue;
      const int dx = cx[x] - q.x; if (g > 1 && abs(dx) > q.rx + 64) continue;
      const int ux = dx * dx * q.ax >> 12, e = (65536 - ux - uy) * q.rm >> 17, co = couv(e + bord);      // 65536 = bord
      if (!co) continue;
      if (q.plein) { s[x - x0] = mel(s[x - x0], q.blanc, co); continue; }
      const int ci = couv(e); uint32_t k = q.trt;
      if (ci) {
        int H = q.h0 + (q.sl * (q.seul ? demi - abs(dx) : dx) >> 8) + (ux * q.hk >> 16), B = q.b0 - (ux * q.bk >> 16);
        if (B < H) B = H;
        const int ch = couv(H - dy), cb = couv(dy - B - (B - H < 32 ? 36 : 0));
        if (ch < 256 && cb < 256) {
          const int ct = couv(H + trait - dy);
          if (ct < 256) {
            int om = e < 112 ? (112 - e) * 90 / 112 : 0, oh = dy - H < 128 ? (128 - (dy - H)) * 100 / 128 : 0;      // volume et ombre de la paupiere
            k = mel(q.blanc, 0x201428, om > oh ? om : oh);
            const int ax = dx - q.ix, ax2 = ax * ax, n = ri2 - ax2 - ay2;
            if (n >= -q.vi && !q.nu) {       // centre a 1 : pas d'iris du tout
              const int ei = n * q.inv >> 16, c = couv(ei);
              if (c) {
                uint32_t i = ei < ri3 ? mel(irisL, q.sombre, borne(256 - ei * 768 / q.ri)) : irisL;                    // bord sombre
                if (q.coeur) i = mel(i, 0xE8234F, couv(coeur(q.rp, ax, ay)));
                else if (q.fente) { const int z = nf - ax2 * 9; if (z >= -q.vi) i = mel(i, 0x0A080E, couv(z * q.inv >> 16)); }
                else { const int z = np - ax2; if (z >= -q.vp) i = mel(i, 0x0A080E, couv(z * q.invp >> 16)); }
                k = mel(k, i, c);
                int u = ax + u1; k = mel(k, 0xFFFFFF, disque(n1 - u * u, m1));
                u = ax - u2; k = mel(k, 0xFFFFFF, disque(n2 - u * u, m2) * 170 >> 8);
              }
            }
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
      int poil = 0; if (b.style == 8) { const int u = couv(Y - b.dh[x]), v = couv(b.db[x] - Y); poil = u < v ? u : v; }
      if (b.ob[x] < b.oh[x] || poil == 256) { if (poil) s[x - x0] = mel(k, b.dent, poil); continue; }
      const int h = b.haut[x], g = b.bas[x], dd = couv(Y - h), ds = couv(g - Y), in = g - h < 24 ? 0 : dd < ds ? dd : ds;
      if (in < 256) { int a = couv(Y - b.oh[x]), c = couv(b.ob[x] - Y); k = mel(k, b.trt, a < c ? a : c); }
      if (b.style == 7) {
        int u = couv(Y - b.dh[x]), v = couv(b.db[x] - Y); k = mel(k, b.dent, u < v ? u : v); u = couv(Y - h + 24); v = couv(g + 24 - Y); k = mel(k, b.trt, u < v ? u : v);
      }
      if (in) {
        uint32_t q = mel(b.dedans, 0x100810, 96 - (Y - h));
        if (b.lg[x]) q = mel(q, b.langue, couv(Y - (g - b.lg[x])));
        if (b.dh[x] && b.style < 4) q = mel(q, b.dent, couv(h + b.dh[x] - Y));
        if (b.db[x] && b.style == 3) q = mel(q, b.dent, couv(Y - (g - b.db[x])));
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

  static void derouler(const uint8_t *calque, int y, uint8_t *l) {        // 3 bits de longueur, 5 bits de couleur
    const uint8_t *c = calque + N * 2 + (calque[y * 2] | calque[y * 2 + 1] << 8);
    for (int x = 0; x < N;) { int n = (*c >> 5) + 1, k = *c++ & 31; while (n-- && x < N) l[x++] = k; }
  }
  void ligne(const Visage &v, int y, int x0, int x1, uint32_t *s) const {
    const uint8_t *base = (const uint8_t *)&v; uint8_t f[N], d[N];
    derouler(base + v.fond, y, f); derouler(base + v.devant, y, d);
    for (int x = x0; x < x1; x++) s[x - x0] = v.pal[d[x] ? d[x] : f[x]];
    for (int i = 0; i < nb; i++) ligneOeil(o[i], y, x0, x1, d, s);
    if (aBouche && y >= b.y0 && y < b.y1) ligneBouche(y, x0, x1, d, s);
  }

  static float limite(float v) { return v < -1 ? -1 : v > 1 ? 1 : v; }
  static void bouge(const Humeur &, float *c) { c[10] = c[11] = c[12] = 0; }      // seules les etapes font bouger la bouche
  static void bouge(const Etape &e, float *c) { c[10] = e.bx * .01f; c[11] = e.coin * .01f; c[12] = e.tire * .01f; }
  template <class F> static void cible(const F &f, float *c) { c[0] = f.haut * .01f; c[1] = f.bas * .01f; c[2] = f.incl * .01f; c[3] = f.sourire * .1f; c[4] = f.ouvert * .1f; c[5] = f.large * .01f; c[6] = f.pupille * .01f; c[7] = f.oeil * .01f; c[8] = f.rx * .01f; c[9] = f.ry * .01f; bouge(f, c); }
  void figer(int h) { humeur = h; float c[13]; cible(fiche(), c); memcpy(p, c, sizeof p); memcpy(mv, c + 10, sizeof mv); gx = c[8]; gy = c[9]; clin = 0; jouee = nullptr; hp = hc = teinte(); }      // pose fixe, sans animation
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
    const Humeur &f = fiche(); if (&f != jouee) { jouee = &f; debut = ms; hp = hc; hc = teinte(); }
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

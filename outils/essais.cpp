// Essais de controles.h sur un ordinateur, lances par outils/essais.mjs avec les programmes des quatre puces.
#include "../sources-firmware/controles.h"
#include "../sources-firmware/fete.h"
#include <string>
#include <vector>
static int rates = 0;
#define VOIR(quoi, ok) do { if (!(ok)) { printf("- carte : %s\n", quoi); rates++; } } while (0)

static const char *J = "0123456789abcdef0123456789abcdef", *K = "fedcba9876543210fedcba9876543210", *H = "mokto-salon.local", *O = "http://mokto-salon.local";
static int rep(const char *chemin, bool lecture, const char *hote, const char *origine, const char *cookie, const char *cle, bool sonWifi = false, const char *jeton = J, const char *cleApi = K) {
  return refuser({ chemin, hote, origine, cookie, cle, lecture }, { "mokto-salon", sonWifi ? "192.168.4.1" : "192.168.1.20", jeton, cleApi, sonWifi }).code;
}
static void acces() {
  const char *C = "autre=1; mokto=0123456789abcdef0123456789abcdef";
  // ouvert a tous : la page, son moteur, l'etat minimal et le code. Tout le reste, meme une route inventee, est ferme.
  for (const char *c : { "/", "/moteur.js", "/etat" }) VOIR(c, rep(c, true, H, "", "", "") == 0);
  VOIR("/code", rep("/code", false, H, O, "", "") == 0);
  for (const char *c : { "/set", "/img", "/dessin", "/humeurs", "/voisins", "/route-ajoutee-plus-tard", "/etat/", "/firmware", "/inviter" }) { VOIR(c, rep(c, true, H, "", "", "") == 401); VOIR(c, rep(c, false, H, O, "", "") == 401); }
  // appareil autorise
  VOIR("cookie, page de la carte", rep("/set", false, H, O, C, "") == 0); VOIR("cookie, par l'IP", rep("/set", false, "192.168.1.20", "http://192.168.1.20", C, "") == 0); VOIR("cookie, firmware", rep("/firmware", false, H, O, C, "") == 0);
  VOIR("cookie sans Origin", rep("/set", false, H, "", C, "") == 403);
  for (const char *c : { "mokto=", "mokto=0123456789abcdef0123456789abcdee", "mokto=0123456789abcdef0123456789abcdef0", "mokto=0123456789abcdef0123456789abcde", "xmokto=0123456789abcdef0123456789abcdef" }) VOIR(c, rep("/set", false, H, O, c, "") == 401);
  VOIR("aucun appareil : cookie vide", rep("/set", false, H, O, "mokto=", "", false, "", "") == 401);
  // autre site, DNS rebinding
  for (const char *o : { "https://mechant.example", "null", "http://192.168.1.20", "https://mokto-salon.local", "http://mokto-salon.local.mechant.example", "https://moktofaces.com" }) { VOIR(o, rep("/set", false, H, o, C, "") == 403); VOIR(o, rep("/code", false, H, o, "", "") == 403); VOIR(o, rep("/set", false, H, o, "", K) == 403); }
  for (const char *h : { "mechant.example", "", "mokto-salon.local.mechant.example", "mokto-salonx", "192.168.1.21", "mokto-salon.local:8080", "mokto-bureau.local" }) { VOIR(h, rep("/", true, h, "", "", "") == 421); VOIR(h, rep("/set", false, h, (std::string("http://") + h).c_str(), C, K) == 421); }
  for (const char *h : { "mokto-salon", "MOKTO-SALON.local", "mokto-salon.local:80", "192.168.1.20:80" }) VOIR(h, rep("/", true, h, "", "", "") == 0);
  // cle d'API
  VOIR("cle", rep("/set", false, H, "", "", K) == 0); VOIR("cle, lecture", rep("/img", true, H, "", "", K) == 0); VOIR("mauvaise cle", rep("/set", false, H, "", "", J) == 401);
  VOIR("la cle n'installe pas de programme", rep("/firmware", false, H, "", "", K) == 401); VOIR("la cle n'invite pas d'appareil", rep("/inviter", false, H, "", "", K) == 401); VOIR("un appareil en invite un autre", rep("/inviter", false, H, O, C, "") == 0); VOIR("inviter, autre site", rep("/inviter", false, H, "https://mechant.example", C, "") == 403); VOIR("pas de cle creee", rep("/set", false, H, "", "", "", false, J, "") == 401);
  // X-Mokto-Code, verifie par la route
  VOIR("/envoi", rep("/envoi", false, H, O, "", "") == 0 && rep("/envoi", false, H, "", "", "") == 0); VOIR("/envoi, autre site", rep("/envoi", false, H, "https://mechant.example", "", "") == 403);
  // wifi cree par la carte : pas de code, mais les memes controles
  VOIR("son wifi", rep("/set", false, "192.168.4.1", "http://192.168.4.1", "", "", true) == 0 && rep("/firmware", false, "192.168.4.1", "http://192.168.4.1", "", "", true) == 0);
  VOIR("son wifi, autre site", rep("/set", false, "192.168.4.1", "https://mechant.example", "", "", true) == 403); VOIR("son wifi, autre nom", rep("/img", true, "mechant.example", "", "", "", true) == 421); VOIR("son wifi, sans Origin", rep("/set", false, "192.168.4.1", "", "", "", true) == 403);
}
static void code() {
  CodeAcces c; VOIR("pas de code demande", c.essayer(0, "000000") == CodeAcces::PERIME && c.essayer(0, "") == CodeAcces::PERIME);
  VOIR("zeros gardes", c.demander(1000, 5000042) && !strcmp(c.chiffres, "000042")); VOIR("meme code tant qu'il est affiche", c.demander(2000, 7) && !strcmp(c.chiffres, "000042"));
  VOIR("bon code", c.essayer(90999, "000042") == CodeAcces::BON); VOIR("une seule fois", c.essayer(90999, "000042") == CodeAcces::PERIME);
  c.demander(0, 1); VOIR("90 secondes", c.essayer(90000, "000001") == CodeAcces::PERIME);
  uint32_t t = 0; int m = 0;                 // les essais comptent d'un code a l'autre
  for (int i = 0; i < 4; i++) { t += 100000; c.demander(t, 1); m += c.essayer(t, i & 1 ? "0000010" : "00000") == CodeAcces::MAUVAIS; } VOIR("quatre mauvais codes", m == 4);
  t += 100000; c.demander(t, 1); VOIR("le cinquieme bloque", c.essayer(t, "999999") == CodeAcces::ATTENDRE && !c.demander(t + 299999, 1) && c.essayer(t + 299999, "000001") == CodeAcces::ATTENDRE); VOIR("puis repart", c.demander(t + 300000, 1) && c.essayer(t + 300000, "000001") == CodeAcces::BON);
  { CodeAcces d; for (int i = 0; i < 5; i++) { d.demander(0, 1); d.essayer(0, "999999"); } VOIR("un appareil autorise leve l'attente", !d.demander(1, 1) && (d.debloquer(), d.demander(1, 1)) && d.essayer(1, "000001") == CodeAcces::BON); }
  c.demander(0xFFFFFF00u, 3); VOIR("compteur qui repasse a zero", c.reste(100) == 90000 - 356 && c.essayer(100, "000003") == CodeAcces::BON);
}

// les confettis : ne redessiner que les cases annoncees doit donner l'image complete, a tous les rythmes, meme relances en route, et ne rien laisser a la fin
static void confettis() {
  const int N = Fete::N, C = Fete::COTE; static uint32_t ecran[Fete::N * Fete::N]; auto fond = [](int x, int y) { return uint32_t(x * 7 + y * 131); };
  for (int pas : { 7, 16, 33, 90, 400 }) for (int relance : { 0, 1 }) {
    Fete f; uint32_t t = 0xFFFFFE00u; int images = 0, pire = 0; bool juste = true, vu = false; for (int i = 0; i < N * N; i++) ecran[i] = fond(i % N, i / N);
    for (f.lancer(t); f.active && images < 2000; t += pas, images++) {
      if (relance && images == 700 / pas) f.lancer(t);
      f.preparer(t); int px = 0;
      for (int y = 0; y < N; y++) {
        uint32_t l[Fete::N]; for (int k = 0; k < N / C; k++) if (f.cases[y / 8] >> k & 1) { for (int x = 0; x < C; x++) l[x] = fond(k * C + x, y); f.ligne(y, k * C, k * C + C, l); memcpy(ecran + y * N + k * C, l, C * 4); px += C; }
        for (int x = 0; x < N; x++) l[x] = fond(x, y); f.ligne(y, 0, N, l); juste &= !memcmp(l, ecran + y * N, sizeof l); for (int x = 0; x < N; x++) vu |= l[x] != fond(x, y);
      }
      if (px > pire) pire = px;
    }
    bool propre = true; for (int i = 0; i < N * N; i++) propre &= ecran[i] == fond(i % N, i / N);
    VOIR("confettis mal dessines", juste && vu); VOIR("des confettis restent a la fin", propre && !f.active); VOIR("la fete dure trop", images * pas <= Fete::DUREE + (relance ? 700 : 0) + 2 * pas); VOIR("les confettis redessinent trop d'ecran", pire < N * N * 55 / 100);
  }
}

int main(int n, char **a) {
  static const struct { const char *nom; uint16_t puce; } P[] = { { "esp32", 0 }, { "esp32c3", 5 }, { "esp32c6", 13 }, { "esp32s3", 9 } };
  for (int i = 1; i < n && i <= 4; i++) {      // les programmes, dans cet ordre : chacun n'est accepte que par sa puce
    std::vector<uint8_t> t(4096); FILE *f = fopen(a[i], "rb"); if (!f) return 2;
    fseek(f, 0x10000, SEEK_SET); if (fread(t.data(), 1, 4096, f) != 4096) return 2;
    for (int j = 0; j < 4; j++) VOIR(P[i - 1].nom, !mauvaisProgramme(t.data(), P[j].nom, P[j].puce) == (j == i - 1));
    fseek(f, 0, SEEK_SET); if (fread(t.data(), 1, 4096, f) != 4096) return 2; fclose(f);
    VOIR("l'image complete est refusee", mauvaisProgramme(t.data(), P[i - 1].nom, P[i - 1].puce));
  }
  acces(); code(); confettis();
  return rates ? 1 : 0;
}

// Mokto : firmware generique pour ecran rond GC9A01 240x240.
// Les visages, les broches et le wifi sont lus dans la partition "visages", ecrite par le site.
#include <LovyanGFX.hpp>
#include <WiFi.h>
#include <WebServer.h>
#include <ESPmDNS.h>
#include <mdns.h>
#include <Preferences.h>
#include <esp_partition.h>
#include <nvs_flash.h>
#include <esp_rom_crc.h>
#include <esp_ota_ops.h>
#include <esp_timer.h>
#include <mbedtls/sha256.h>
#include <lgfx/utility/lgfx_qrcode.h>
#include "moteur.h"
#include "fete.h"
#include "controles.h"
#include "moteur_js.h"                       // public/moteur.js compresse, genere par outils/moteur_js.mjs

#define VERSION "essai"                       // remplacee par la date a la compilation

extern const __attribute__((used, section(".rodata_custom_desc"))) Marque marque = { "MOKTO-PROGRAMME", CONFIG_IDF_TARGET, 1 };      // lue par controles.h et public/carte-memoire.js

// Les sites qui ont le droit d'envoyer des visages ou un programme par la page de la carte (« /#recevoir »). Site heberge ailleurs : ajoute son adresse ici, puis npm run firmware.
#define SITES "['https://moktofaces.com','http://localhost:8787']"

class Ecran : public lgfx::LGFX_Device {
  lgfx::Panel_GC9A01 panel; lgfx::Bus_SPI bus;
public:
  static int8_t br(uint8_t b) { return b == 255 ? -1 : (int8_t)b; }
  void regler(const Pack &c, bool duo) {     // deux ecrans : les CS sont tenus par choisirEcran
    auto b = bus.config();
    b.spi_host = SPI2_HOST; b.spi_mode = 0; b.freq_write = 40000000; b.dma_channel = SPI_DMA_CH_AUTO;
    b.pin_sclk = br(c.sclk); b.pin_mosi = br(c.mosi); b.pin_miso = -1; b.pin_dc = br(c.dc);
    bus.config(b); panel.setBus(&bus);
    auto p = panel.config();
    p.pin_cs = duo ? -1 : br(c.cs); p.pin_rst = br(c.rst); p.pin_busy = -1;
    p.panel_width = 240; p.panel_height = 240; p.invert = c.inverse; p.readable = false;
    panel.config(p); setPanel(&panel);
  }
};

Ecran tft;
Moteur moteur;
WebServer web(80);
Preferences prefs;
const Pack *pack = nullptr;
uint32_t taillePack = 0;
#define VISAGE(i) (*(const Visage *)((const uint8_t *)pack + pack->debut[i]))
int actuel = 0;
uint32_t cercles[24] = {};                   // cerclage de chaque visage. 0 : plein ecran ; sinon la couleur, + 0x1000000
bool autoHumeur = true;
uint32_t prochHumeur = 8000;
uint32_t images = 0, debutMesure = 0, dureeRendu = 0; float ips = 0, msImage = 0;   // vitesse, visible dans /etat
uint32_t renduMax = 0, periodeUsb = 0; float msMax = 0;      // image la plus lente ; periodeUsb : mesures envoyees par USB, 0 = arret

char nom[24] = "", hote[32] = "mokto";        // nom : "salon" ; hote : "mokto-salon"
String voisins = "[]";                       // les autres Mokto du reseau, en JSON
mdns_search_once_t *recherche = nullptr;
uint32_t derniereRecherche = 0, redemarrage = 0;

int erreurMemoire = 0; uint32_t demarrages = 0, empreinte = 0;      // memoire des reglages : 0 = elle marche, sinon code d'erreur ESP
bool essayerMemoire() {                      // un compteur relu a chaque demarrage prouve qu'elle garde ce qu'on ecrit
  erreurMemoire = nvs_flash_init();
  if (!erreurMemoire && !prefs.begin("mokto")) { nvs_handle_t h; erreurMemoire = nvs_open("mokto", NVS_READWRITE, &h); if (!erreurMemoire) { nvs_close(h); erreurMemoire = -1; } }
  if (erreurMemoire) return false;
  demarrages = prefs.getUInt("demarrages", 0) + 1;
  if (!prefs.putUInt("demarrages", demarrages) || prefs.getUInt("demarrages", 0) != demarrages) { prefs.end(); erreurMemoire = -2; return false; }
  return true;
}
void ouvrirMemoire() {
  if (essayerMemoire()) return;
  nvs_flash_deinit(); const esp_partition_t *p = esp_partition_find_first(ESP_PARTITION_TYPE_DATA, ESP_PARTITION_SUBTYPE_DATA_NVS, nullptr);
  int premiere = erreurMemoire, efface = p ? esp_partition_erase_range(p, 0, p->size) : -3;      // abimee : on la remet a neuf
  if (!essayerMemoire()) Serial.printf("Memoire des reglages : %d, effacement %d, puis %d\n", premiere, efface, erreurMemoire);
}

void nettoyerNom(const char *de, char *vers) {        // minuscules, chiffres et tirets, 20 caracteres
  int n = 0;
  if (!strncasecmp(de, "mokto-", 6)) de += 6;
  for (; *de && n < 20; de++) {
    char c = *de >= 'A' && *de <= 'Z' ? *de + 32 : *de;
    if ((c >= 'a' && c <= 'z') || (c >= '0' && c <= '9')) vers[n++] = c;
    else if (n && vers[n - 1] != '-') vers[n++] = '-';
  }
  while (n && vers[n - 1] == '-') n--;
  vers[n] = 0;
}

void choisirNom() {                          // nom choisi sur la page, sinon au flash, sinon tire de la puce
  char flash[24]; memcpy(flash, pack->nom, 23); flash[23] = 0;
  if (prefs.getString("nomFlash", "?") != flash) { prefs.putString("nomFlash", flash); prefs.remove("nom"); }
  nettoyerNom(prefs.getString("nom", flash).c_str(), nom);
  if (!nom[0]) { uint64_t m = ESP.getEfuseMac(); snprintf(nom, sizeof nom, "%02x%02x", (int)(m >> 32 & 255), (int)(m >> 40 & 255)); }
  snprintf(hote, sizeof hote, "mokto-%s", nom);
}

void chercherVoisins() {                     // en tache de fond : l'animation ne s'arrete pas
  if (!recherche) return;
  mdns_result_t *r = nullptr; uint8_t n = 0;
  if (!mdns_query_async_get_results(recherche, 0, &r, &n)) return;
  String s = "[";
  for (mdns_result_t *q = r; q; q = q->next) {
    if (!q->hostname || strncmp(q->hostname, "mokto", 5) || !strcmp(q->hostname, hote) || strspn(q->hostname, "abcdefghijklmnopqrstuvwxyz0123456789-") != strlen(q->hostname)) continue;
    for (mdns_ip_addr_t *a = q->addr; a; a = a->next) if (a->addr.type == ESP_IPADDR_TYPE_V4) {
      if (s.length() > 1) s += ',';
      s += String("{\"nom\":\"") + q->hostname + "\",\"ip\":\"" + IPAddress(a->addr.u_addr.ip4.addr).toString() + "\"}";
      break;
    }
  }
  voisins = s + "]";
  mdns_query_results_free(r); mdns_query_async_delete(recherche); recherche = nullptr;
}

void json(int code, const String &s) { web.sendHeader("Cache-Control", "no-store"); web.send(code, "application/json; charset=utf-8", s); }      // jamais garde par le navigateur

// Qui a le droit : les regles sont dans controles.h, essayees sur ordinateur. Sur le wifi de la maison, un appareil s'autorise avec le code
// montre par l'ecran, puis garde un jeton en cookie. Les scripts envoient la cle d'API, donnee seulement par le cable.
char jeton[SECRET + 1] = "", cleApi[SECRET + 1] = "", motWifi[9] = ""; CodeAcces codeAcces; bool codeEcran = false;      // motWifi : vide si elle est sur le wifi de la maison ; codeEcran : un code demande par un appareil autorise ne prend pas l'ecran
void lireSecret(const char *k, char *v) { const String s = prefs.isKey(k) ? prefs.getString(k, "") : ""; if (s.length() == SECRET) strcpy(v, s.c_str()); else v[0] = 0; }
bool nouveauSecret(const char *k, char *v) {      // wifi allume : esp_fill_random est alors vraiment imprevisible
  uint8_t h[SECRET / 2]; char t[SECRET + 1]; esp_fill_random(h, sizeof h); for (int i = 0; i < SECRET / 2; i++) snprintf(t + i * 2, 3, "%02x", h[i]);
  if (prefs.putString(k, t) != SECRET) return false; strcpy(v, t); return true;
}
bool oublierAppareils() { if (prefs.isKey("jeton") && !prefs.remove("jeton")) return false; jeton[0] = 0; return true; }
template <class R> R demande(R (*f)(const Demande &, const Gardien &)) {
  const String u = web.uri(), h = web.header("Host"), o = web.header("Origin"), c = web.header("Cookie"), k = web.header("X-Mokto-Cle"), ip = (motWifi[0] ? WiFi.softAPIP() : WiFi.localIP()).toString();
  return f({ u.c_str(), h.c_str(), o.c_str(), c.c_str(), k.c_str(), web.method() == HTTP_GET }, { hote, ip.c_str(), jeton, cleApi, motWifi[0] != 0 });
}
Refus refusDemande() { return demande<Refus>(refuser); }
bool estAutorise() { return demande<bool>([](const Demande &d, const Gardien &g) { return autorise(d, g); }); }
bool porte(WebServer &, Middleware::Callback suite) {      // devant toutes les routes
  const Refus r = refusDemande(); if (!r.code) return suite();
  if (r.code == 421) json(421, String("{\"erreur\":\"adresse inconnue : ouvre http://") + (motWifi[0] ? WiFi.softAPIP() : WiFi.localIP()).toString() + "\"}");
  else json(r.code, String("{\"erreur\":\"") + r.erreur + "\"}");
  return true;
}
void recevoirCode() {                        // POST /code : montre un code a l'ecran ; avec essai=123456, l'echange contre le jeton
  const uint32_t t = millis();
  if (motWifi[0]) { json(200, "{\"ok\":true}"); return; }
  auto attendre = [&] { json(429, "{\"erreur\":\"trop d'essais\",\"attente\":" + String((codeAcces.reste(t) + 999) / 1000) + "}"); };
  if (!web.hasArg("essai")) { if (codeAcces.demander(t, esp_random())) codeEcran = true, json(200, "{\"duree\":" + String(codeAcces.reste(t) / 1000) + "}"); else attendre(); return; }
  switch (codeAcces.essayer(t, web.arg("essai").c_str())) {
    case CodeAcces::ATTENDRE: attendre(); return;
    case CodeAcces::PERIME: json(410, "{\"erreur\":\"code perime, affiche-en un autre\"}"); return;
    case CodeAcces::MAUVAIS: json(403, "{\"erreur\":\"mauvais code\",\"essais\":" + String(CodeAcces::ESSAIS - codeAcces.essais) + "}"); return;
    case CodeAcces::BON: break;
  }
  if (!jeton[0] && !nouveauSecret("jeton", jeton)) { json(500, "{\"erreur\":\"la carte n'arrive pas a enregistrer\"}"); return; }
  web.sendHeader("Set-Cookie", String("mokto=") + jeton + "; Path=/; Max-Age=31536000; HttpOnly; SameSite=Strict"); json(200, "{\"ok\":true}");
}

void envoyerVoisins() {
  if (!recherche && (!derniereRecherche || millis() - derniereRecherche > 8000)) { recherche = mdns_query_async_new(nullptr, "_mokto", "_tcp", MDNS_TYPE_PTR, 2500, 20, nullptr); derniereRecherche = millis(); }
  json(200, voisins);
}

// La partition "visages" est coupee en deux moities. L'USB ecrit toujours au debut ; le wifi ecrit dans la moitie
// qui ne sert pas, la verifie, puis la carte bascule dessus. Si le courant coupe en route, elle repart sur l'ancienne.
const esp_partition_t *partVisages = nullptr; const uint8_t *baseVisages = nullptr; uint32_t moitieTaille = 0; int moitie = 0;
bool ouvrirVisages() {
  partVisages = esp_partition_find_first(ESP_PARTITION_TYPE_DATA, (esp_partition_subtype_t)0x40, "visages");
  if (!partVisages) return false;
  const void *ptr; esp_partition_mmap_handle_t h;
  if (esp_partition_mmap(partVisages, 0, partVisages->size, ESP_PARTITION_MMAP_DATA, &ptr, &h) != ESP_OK) return false;
  baseVisages = (const uint8_t *)ptr; moitieTaille = partVisages->size / 2 & ~0xFFFu;
  return true;
}
uint32_t crcDebut() {                        // les 4 premiers Ko, lus dans la flash elle-meme
  static uint8_t t[1024]; uint32_t c = 0;
  for (int o = 0; o < 4096; o += sizeof t) { if (esp_partition_read(partVisages, o, t, sizeof t)) return 0; c = esp_rom_crc32_le(c, t, sizeof t); }
  return c;
}
int choisirMoitie() {                        // la moitie enregistree, sauf si un envoi USB a reecrit le debut depuis
  if (erreurMemoire || prefs.getUChar("moitie", 0) != 1) return 0;
  if (prefs.getBool("ecrit0", false)) return 1;      // le wifi ecrivait la moitie 0 : elle peut etre incomplete
  return prefs.getUInt("crc0", 0) == crcDebut() ? 1 : 0;
}

int etatEnvoi() {                            // 0 : pas de code, 1 : pret, 2 : il faut d'abord une mise a jour par USB
  if (!pack->code[0] || pack->code[15] || strlen(pack->code) < 4 || !moitieTaille) return 0;
  return moitie == 0 && (!pack->taille || pack->taille > moitieTaille) ? 2 : 1;
}
bool chargerPack(int m) {
  moteur.vu = nullptr; moteur.jeu = nullptr;
  pack = (const Pack *)(baseVisages + (m ? moitieTaille : 0));
  taillePack = m ? moitieTaille : partVisages->size;
  if (memcmp(pack->magie, "MKT2", 4) || !pack->nb || pack->nb > 24) return false;
  for (int i = 0; i < pack->nb; i++) {
    uint32_t d = pack->debut[i];
    if (d & 3 || d < sizeof(Pack) || d > taillePack - sizeof(Visage) - 2 * N * 3) return false;
    if (VISAGE(i).fond > taillePack - d - N * 3 || VISAGE(i).devant > taillePack - d - N * 3 || !calquesValides(VISAGE(i), taillePack - d)) return false;
  }
  // humeurs du site, si elles sont presentes et entieres ; sinon les cinq de base
  if (pack->nbHumeurs && pack->humeurs >= sizeof(Pack) && pack->humeurs <= taillePack - pack->nbHumeurs * sizeof(Humeur)) {
    const Humeur *h = (const Humeur *)((const uint8_t *)pack + pack->humeurs); bool bon = true;
    for (int i = 0; i < pack->nbHumeurs; i++) if (!h[i].code[0] || h[i].code[15] || h[i].nom[23]) bon = false;
    if (bon) { moteur.fiches = h; moteur.nbFiches = pack->nbHumeurs; }
    if (bon && pack->nbEtapes && !(pack->etapes & 3) && pack->etapes >= sizeof(Pack) && pack->etapes <= taillePack - pack->nbEtapes * sizeof(Etape)) { moteur.etapes = (const Etape *)((const uint8_t *)pack + pack->etapes); moteur.nbEtapes = pack->nbEtapes; }
  }
  return true;
}

int trouverHumeur(const char *t) {           // numero officiel, code, ou ancien code ; -1 si inconnue
  if (*t >= '0' && *t <= '9') { int n = atoi(t); for (int i = 0; i < moteur.nbFiches; i++) if (moteur.fiches[i].num == n && n != 255) return i; return -1; }
  for (int tour = 0; tour < 2; tour++) {
    for (int i = 0; i < moteur.nbFiches; i++) if (!strcasecmp(moteur.fiches[i].code, t)) return i;
    if (tour || !pack->nbAlias || pack->alias < sizeof(Pack) || pack->alias > taillePack - pack->nbAlias * sizeof(Alias)) return -1;
    const Alias *a = (const Alias *)((const uint8_t *)pack + pack->alias); int i = 0;
    while (i < pack->nbAlias && strncasecmp(a[i].de, t, 16)) i++;
    if (i == pack->nbAlias || a[i].vers[15]) return -1;
    t = a[i].vers;
  }
  return -1;
}

static const uint8_t TRAME[4][4] = { { 0, 4, 1, 5 }, { 6, 2, 7, 3 }, { 1, 5, 0, 4 }, { 7, 3, 6, 2 } };
static inline __attribute__((always_inline)) uint32_t c565(uint32_t k, uint32_t d) {      // tramage leger : evite les bandes dans les degrades
  uint32_t rb = (k & 0xFF00FF) + d * 0x10001, g = (k >> 8 & 255) + (d >> 1);      // rouge et bleu ensemble
  if (rb & 0x1000100) { if (rb & 0x1000000) rb = 0xFF0000 | (rb & 0x1FF); if (rb & 0x100) rb |= 0xFF; }
  if (g > 255) g = 255;
  return (rb >> 16 & 0xF8) | g >> 5 | (g & 0x1C) << 11 | (rb & 0xF8) << 5;      // octets deja dans l'ordre de l'ecran
}
static void couleurs(const uint32_t *l, uint16_t *s, int x0, int x1, int y) {      // un pixel a souvent la couleur de celui d'il y a quatre colonnes : meme trame, meme resultat
  const uint8_t *t = TRAME[y & 3]; uint32_t k[4], v[4]; for (int i = 0; i < 4; i++) { k[i] = 0; v[i] = c565(0, t[i]); }
  for (int x = x0; x < x1; x++, l++) { const int i = x & 3; if (*l != k[i]) { k[i] = *l; v[i] = c565(*l, t[i]); } *s++ = v[i]; }
}

// Deux ecrans sur les memes fils, sauf CS : chacun le sien. Les deux ecoutent en meme temps (demarrage, logo, QR code), ou un seul (son oeil).
#if CONFIG_IDF_TARGET_ESP32C3
static const int CS2 = 5;
#elif CONFIG_IDF_TARGET_ESP32C6
static const int CS2 = 0;
#elif CONFIG_IDF_TARGET_ESP32S3
static const int CS2 = 13;
#else
static const int CS2 = 22;
#endif
bool deux = false, duo = false; int cs2 = -1;      // deux : un oeil par ecran ; duo : la carte tient les deux CS, meme pour un seul visage, donc on passe de l'un a l'autre sans redemarrer
void choisirEcran(int n) { if (duo) { digitalWrite(pack->cs, n & 1 ? LOW : HIGH); digitalWrite(cs2, n & 2 ? LOW : HIGH); } }      // 1, 2, ou 3 : les deux
int brocheCs2() { return pack->cs2 ? pack->cs2 - 1 : CS2; }
bool cs2Libre() { const int b = brocheCs2(); return GPIO_IS_VALID_OUTPUT_GPIO(b) && pack->cs != 255 && b != pack->cs && b != pack->sclk && b != pack->mosi && b != pack->dc && b != pack->rst && b != pack->bl; }
void lireEcrans() {                          // le choix de l'envoi, ou celui fait depuis la carte. Un envoi qui change le cablage reprend la main.
  if (prefs.getUChar("cs2Envoi", 0) != pack->cs2) { prefs.putUChar("cs2Envoi", pack->cs2); prefs.remove("ecrans"); }
  deux = prefs.getUChar("ecrans", pack->cs2 ? 2 : 1) == 2 && cs2Libre();
  duo = deux || (pack->cs2 && cs2Libre()); if (!duo) return;      // un seul visage : les deux ecrans montrent le meme
  cs2 = brocheCs2(); pinMode(pack->cs, OUTPUT); pinMode(cs2, OUTPUT); choisirEcran(3);
}

uint32_t fondYeux = FOND_NOIR; bool vuesPretes = false;      // derriere un oeil seul
int affiche = -1;                            // dernier visage envoye
#ifdef BANC                                  // banc d'essai (docs/usb.md) : ou passe le temps d'une image
uint8_t *ombre = nullptr; int oeilOmbre = 0; static inline uint8_t petite(uint32_t k) { return (k * 2654435761u) >> 24; }      // copie de l'ecran, un octet par pixel
uint32_t tb[4]; static inline uint32_t cy() { return esp_cpu_get_cycle_count(); }
#define TEMPS(i, ...) { const uint32_t c0_ = cy(); __VA_ARGS__; tb[i] += cy() - c0_; }
#else
#define TEMPS(i, ...) { __VA_ARGS__; }
#endif
static Fete fete; static bool enFete = false;      // enFete : cette image porte des confettis, ou efface les derniers
static uint8_t coin[N / 8];                  // les coins d'un ecran rond ne se voient pas : ou commence chaque bande de 8 lignes
void mesurerCoins() { for (int b = 0; b < N / 8; b++) { const int h = b < N / 16 ? 120 - b * 8 - 8 : b * 8 - 120, n = 121 * 121 - h * h; coin[b] = max(0, 120 - (int)sqrtf(n) - 1); } }
void afficherSur(int e, const Visage &v, const Vue *vue, int numero) { // par bandes de 8 lignes, juste la largeur qui a pu changer
  static uint32_t l[N]; alignas(4) static uint16_t tampons[2][N * 8]; static int t = 0;      // l'ecran recoit un tampon pendant que l'autre se remplit
  static Moteur::Trace traces[2]; Moteur::Rect zones[60];
  moteur.cercle = cercles[numero]; TEMPS(0, if (vue) moteur.preparer(*vue); else moteur.preparer(v))
  if (numero != affiche) traces[e].vide = true; int nz; TEMPS(0, nz = moteur.changements(traces[e], zones)) if (!nz && !enFete) return;      // rien n'a bouge
  tft.startWrite();
  for (int y0 = 0; y0 < N; y0 += 8) {
    int x0 = N, x1 = 0;
    if (numero != affiche) { x0 = 0; x1 = N; }
    for (int i = 0; i < nz; i++) {
      const Moteur::Rect &r = zones[i];
      if (r.y0 < y0 + 8 && r.y1 > y0) { x0 = min(x0, (int)r.x0); x1 = max(x1, (int)r.x1); }
    }
    const int g = coin[y0 / 8]; uint32_t cases = enFete ? fete.cases[y0 / 8] : 0;      // pendant la fete, des bouts de ligne : les cases des confettis et celles du visage
    if (enFete && x1 > x0) cases |= (2u << ((x1 - 1) / Fete::COTE)) - (1u << (x0 / Fete::COTE));
    do {
      if (enFete) { if (!cases) break; const int k = __builtin_ctz(cases), n = __builtin_ctz(~(cases >> k)); cases &= ~(((1u << n) - 1) << k); x0 = k * Fete::COTE; x1 = (k + n) * Fete::COTE; }
      x0 = max(x0, g); x1 = min(x1, N - g); if (x1 <= x0) continue;
#ifdef BANC
      if (ombre && e == oeilOmbre) for (int y = y0; y < y0 + 8; y++) { moteur.ligne(v, y, x0, x1, l); for (int x = x0; x < x1; x++) ombre[y * N + x] = petite(l[x - x0]); }
#endif
      uint16_t *s = tampons[t]; t ^= 1; int n = 0;
      for (int y = y0; y < y0 + 8; y++) { TEMPS(1, moteur.ligne(v, y, x0, x1, l); if (enFete) fete.ligne(y, x0, x1, l)) TEMPS(2, couleurs(l, s + n, x0, x1, y)) n += x1 - x0; }
      TEMPS(3, tft.setAddrWindow(x0, y0, x1 - x0, 8); tft.writePixelsDMA((const lgfx::swap565_t *)s, n))      // attend d'abord la fin de l'envoi precedent
    } while (cases);
  }
  TEMPS(3, tft.waitDMA(); tft.endWrite())
}
void afficher(const Visage &v, int numero) {
  enFete = fete.active; if (enFete) fete.preparer(millis());
  if (!deux) afficherSur(0, v, nullptr, numero);
  else {
    static Vue vues[2]; static bool oeil[2]; static const Visage *de = nullptr;
    if (de != &v || !vuesPretes) { for (int e = 0; e < 2; e++) oeil[e] = faireVue(vues[e], v, e ? 1 : -1, fondYeux); de = &v; vuesPretes = true; }
    for (int e = 0; e < 2; e++) { choisirEcran(1 << e); if (oeil[e]) afficherSur(e, vues[e].v, &vues[e], numero); else afficherSur(e, v, nullptr, numero); }
    choisirEcran(3);
  }
  affiche = numero;
}

const char PAGE[] PROGMEM = R"html(<!DOCTYPE html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Mokto</title>
<style>[hidden]{display:none!important}body{margin:0;padding:20px;background:#ffcf33;color:#1d1233;font:17px system-ui}main{max-width:720px;margin:auto}#g{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:14px}
button,input{font:inherit;border:0;background:#fff8;color:inherit;border-radius:14px;padding:10px;min-height:44px}button.on{background:#1d1233;color:#fff}
canvas{width:100%;aspect-ratio:1;border-radius:50%;display:block;margin:0 auto 6px;background:#0002}#g canvas{max-width:120px}#grand,#grand2{max-width:min(240px,60vw);margin-bottom:18px;box-shadow:0 0 0 8px #1d1233}
.l{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 20px}#v a{background:#1d1233;color:#fff;border-radius:14px;padding:10px 14px;text-decoration:none}h1{margin:0 0 14px;overflow-wrap:anywhere}#r{margin-top:24px}#r input{flex:1;min-width:130px}#m{min-height:1.5em;font-weight:600}#ec{gap:22px;margin:0}#ec.deux canvas{max-width:min(240px,36vw)}#ve{font-size:14px}#iv{display:flex;flex-wrap:wrap;gap:12px 22px;align-items:center;background:#fff8;border-radius:22px;padding:16px;margin-bottom:20px}#iq{width:210px}#iq svg{display:block;background:#fff;border-radius:12px}#iv>div+div{flex:1 1 220px}#it{margin:0 0 8px}#ic{font-size:30px;letter-spacing:2px}#cs button,#cs label,#fo label{box-sizing:border-box;width:44px;height:44px;padding:0;border-radius:50%;border:3px solid #fff8;cursor:pointer}#cs label,#fo label{background:conic-gradient(red,#ff0,#0f0,#0ff,#00f,#f0f,red)}#cs input,#fo input{opacity:0;width:100%;height:100%;min-height:0;padding:0;cursor:pointer}#cs label:focus-within,#fo label:focus-within{outline:2px solid}#cs .on,#fo label.on{border-color:#1d1233}</style>
<main><h1 id="n">Mokto</h1><div id="cle" hidden><p>Pour commander ce Mokto, autorise cet appareil une fois : un code à six chiffres s'affiche sur son écran.</p><div class="l"><button id="cv" class="on">Afficher le code</button></div><form id="cf" class="l" hidden><input id="cn" inputmode="numeric" autocomplete="one-time-code" maxlength="7" aria-label="Code à six chiffres" placeholder="123 456"><button>Valider</button></form></div><div id="tout" hidden><div id="v" class="l"></div><div id="ec" class="l" style="justify-content:center"><canvas id="grand"></canvas><canvas id="grand2" hidden></canvas></div><div class="l" style="justify-content:center"><button id="t">↻ Tourner l'image</button><button id="e" hidden></button><button id="c">Cerclage</button><span id="cs" class="l" style="margin:0"></span></div><div id="fo" class="l" style="justify-content:center;align-items:center" hidden></div><div id="h" class="l"></div><div id="g"></div>
<form id="r" class="l"><input id="nom" maxlength="30" autocomplete="off" aria-label="Nouveau nom" placeholder="Nouveau nom, par exemple salon"><button>Renommer</button></form><div class="l"><button id="in" aria-expanded="false">Ajouter un appareil</button></div><div id="iv" hidden><div id="iq"></div><div><p id="it"></p><b id="ic"></b></div></div></div><div id="q" hidden><p></p><div class="l"><button class="on"></button><button>Annuler</button></div></div><p id="m"></p><p id="ve"></p></main>
<script src="/moteur.js?)html" VERSION R"html("></script><script>
const $=i=>document.getElementById(i),dit=t=>$('m').textContent=t,pause=ms=>new Promise(r=>setTimeout(r,ms));
const lis=async(u,q)=>{const r=await fetch(u,{cache:'no-store',...(q==null?{}:{method:'POST',body:new URLSearchParams(q)})}),j=await r.json();if(r.status==401)verrou();if(!r.ok)throw Object.assign(Error(j.erreur),j);return j},regle=q=>lis('/set',q);
// appareil pas encore autorise : le code a six chiffres, une fois. Le nom .local et l'adresse IP ont chacun leur cookie, donc chacun leur code.
let ouvre,attente;function verrou(){if(attente)return attente;$('tout').hidden=true;$('cle').hidden=false;return attente=new Promise(ok=>ouvre=()=>{attente=0;$('cle').hidden=true;$('tout').hidden=!(e&&e.visages);$('m').textContent='';ok()})}
const minutes=x=>x.attente?'Trop d\'essais. Attends '+Math.ceil(x.attente/60)+' min.':'Raté : '+x.message;
$('cv').onclick=()=>lis('/code','').then(r=>{$('cf').hidden=false;$('cn').focus();dit('Le code est sur l\'écran du Mokto, pour '+(r.duree||90)+' secondes.')}).catch(x=>dit(minutes(x)));
$('cf').onsubmit=async v=>{v.preventDefault();const c=$('cn').value.replace(/\D/g,'');if(c.length!=6)return dit('Le code a six chiffres.');try{await lis('/code','essai='+c)}catch(x){$('cn').value='';return dit(x.essais?'Mauvais code. Encore '+x.essais+(x.essais>1?' essais.':' essai.'):minutes(x))}
$('cn').value='';const n=await lis('/etat').catch(()=>0);if(!n.autorise)return dit('Ton navigateur n\'a pas gardé l\'autorisation : accepte les cookies de cette page, puis recommence.');ouvre()};
const confirme=(t,oui)=>new Promise(ok=>{const q=$('q'),[a,b]=q.querySelectorAll('button');q.firstChild.textContent=t;a.textContent=oui;q.hidden=false;q.scrollIntoView();a.onclick=()=>{q.hidden=true;ok(true)};b.onclick=()=>{q.hidden=true;ok(false)}});
const go=q=>regle(q).then(e=>{dit('');dessine(e)}).catch(x=>dit('Raté : '+x.message));
let e,dessins=[],petits=[],montre=-1,quarts=0;const grand=new Mokto.Acteur($('grand')),grand2=new Mokto.Acteur($('grand2'));grand2.maitre=grand;
let fiches=[];const fiche=c=>fiches.find(f=>f.code==c)||Mokto.trouver(c)||Mokto.HUMEURS[0];
function dessine(n){e=n;const d=(e.rotation-quarts)&3;quarts+=d==3?-1:d;for(const g of['grand','grand2'])$(g).style.transform='rotate('+quarts*90+'deg)';const deux=e.ecrans==2;$('grand2').hidden=!deux;$('ec').className='l'+(deux?' deux':'');$('e').hidden=e.cs2<0;$('e').textContent=deux?'Un seul visage':'Un œil par écran';$('n').textContent=document.title='mokto-'+e.nom;$('ve').textContent='Version '+e.version.split('+')[0];
$('h').replaceChildren(...[...e.humeurs,{code:'auto',nom:'Auto'}].map(m=>{const b=document.createElement('button');b.textContent=m.nom;b.className=m.code==(e.auto?'auto':e.humeur)?'on':'';b.onclick=()=>go('h='+m.code);return b}));
if(!petits.length)$('g').replaceChildren(...e.visages.map((n,i)=>{const b=document.createElement('button'),c=document.createElement('canvas');petits[i]=new Mokto.Acteur(c);b.append(c,n);b.onclick=()=>go('v='+i);return b}));
[...$('g').children].forEach((b,i)=>b.className=i==e.visage?'on':'');
const fy=e.fondYeux,cle=e.visage+'/'+e.ecrans+fy;fonds(deux);if(dessins[e.visage]&&montre!=cle){montre=cle;const v=dessins[e.visage];grand.charger(deux?Mokto.vue(v,-1,fy):v);if(deux)grand2.charger(Mokto.vue(v,1,fy));pastilles='?'}grand.humeur=fiche(e.humeur);[...petits,grand,grand2].forEach((a,i)=>{const c=e.cercles[a==grand||a==grand2?e.visage:i];if((a.cercle||'')!=c){a.cercle=c;a.tout=true}});cerclage()}
let vuF='?';function fonds(deux){$('fo').hidden=!deux;if(!deux||vuF==e.fondYeux)return;vuF=e.fondYeux;const b=[['Fond noir','noir','#000000'],['Fond du personnage','perso','']].map(([n,q,k])=>{const b=document.createElement('button');b.textContent=n;b.className=k==vuF?'on':'';b.onclick=()=>go('f='+q);return b}),i=document.createElement('input'),l=document.createElement('label');l.append(i);i.type='color';i.value=vuF||'#000000';l.className=vuF&&vuF!='#000000'?'on':'';i.ariaLabel=l.title='Une autre couleur derrière les yeux';i.onchange=()=>go('f='+i.value.slice(1));$('fo').replaceChildren(...b,l)}
let pastilles='?';function cerclage(){const c=e.cercles[e.visage],k=e.visage+c;if(k==pastilles)return;pastilles=k;$('c').textContent=c?'Plein écran':'Cerclage';const l=c?dessins[e.visage]?.cercles||[]:[],p=l.map((h,i)=>{const b=document.createElement('button');b.style.background=h;b.className=h==c?'on':'';b.ariaLabel=i?'Autre couleur du personnage':'Couleur du personnage';b.onclick=()=>go('c='+(i?h.slice(1):'auto'));return b});
if(c){const i=document.createElement('input'),b=document.createElement('label');b.append(i);i.type='color';i.value=c;b.className=l.includes(c)?'':'on';i.ariaLabel=b.title='Choisir une autre couleur';i.onchange=()=>go('c='+i.value.slice(1));p.push(b)}$('cs').replaceChildren(...p)}
async function charge(){const l=e.visages.map((_,i)=>i).sort((a,b)=>(b==e.visage)-(a==e.visage));
for(const i of l){for(let k=0;k<3&&!dessins[i];k++)try{const r=await fetch('/dessin?v='+i+'&c='+e.dessins);if(!r.ok)throw 0;dessins[i]=Mokto.deballer(await r.arrayBuffer());petits[i].charger(dessins[i]);petits[i].humeur=1;petits[i].t=performance.now();petits[i].pc+=petits[i].t;dessine(e)}catch{await pause(500)}await pause(120)}}
let der=0;const calme=matchMedia('(prefers-reduced-motion:reduce)').matches;
function anime(t){if(t-der>(calme?1000:40)){der=t;for(const a of[grand,grand2,...petits])if(a&&a.v){const r=a.cv.getBoundingClientRect();if(r.bottom>0&&r.top<innerHeight)calme?a.figer((a.maitre||a).humeur):a.animer(t)}}requestAnimationFrame(anime)}requestAnimationFrame(anime);
$('e').onclick=()=>regle('e='+(e.ecrans==2?1:2)).then(n=>{dessine(n);dit(n.ecrans==2?'Un œil par écran.':'Un seul visage.')}).catch(x=>dit('Raté : '+x.message));
$('c').onclick=()=>go('c='+(e.cercles[e.visage]?0:'auto'));
$('t').onclick=()=>regle('r='+(e.rotation+1)%4).then(n=>{if(!calme)for(const g of['grand','grand2'])$(g).style.transition='transform .3s';dessine(n);dit('Image tournée d\'un quart de tour.')}).catch(x=>dit('Raté : '+x.message));
$('r').onsubmit=async v=>{v.preventDefault();const n=Mokto.nomCarte($('nom').value);if(!n)return dit('Utilise des lettres ou des chiffres.');if(n==e.nom)return dit('Il a déjà ce nom.');
try{await regle('nom='+n)}catch(x){return dit('Raté : '+x.message)}arret=1;const wifi=e.ip=='192.168.4.1';dit('Il redémarre…');await pause(5000);
if(wifi)return dit('Reconnecte-toi au wifi « Mokto-'+n+' », puis recharge cette page.');
for(let k=0;k<20;k++){try{const q=await Promise.race([lis('/etat'),pause(3000).then(()=>{throw 0})]);if(q.nom==n){location.href='http://'+q.ip;return}if(k>3)return dit('La carte a redémarré avec son ancien nom. Code mémoire : '+q.memoireReglages+', démarrages : '+q.demarrages)}catch{}await pause(1500)}
location.href='http://'+e.ip};
// un autre appareil : la carte donne un code (ou son wifi) et un QR code, que cette page montre. Le code change des qu'il a servi ou expire ; ferme au bout de dix minutes.
let inv=0,vuQr='';const ferme=()=>{inv=0;vuQr='';$('iv').hidden=true;$('in').textContent='Ajouter un appareil';$('in').setAttribute('aria-expanded',false)};
const qr=b=>{const n=Math.sqrt(b.length);let d='';for(let i=0;i<b.length;i++)if(b[i]=='1')d+='M'+i%n+' '+(i/n|0)+'h1v1h-1z';return'<svg viewBox="-4 -4 '+(n+8)+' '+(n+8)+'" role="img" aria-label="QR code" shape-rendering="crispEdges"><path d="'+d+'"/></svg>'};
async function invite(k,fin,q){if(k!=inv)return;if(Date.now()>fin)return ferme();if(!document.hidden)try{const r=await lis('/inviter',q);if(k!=inv)return;if(vuQr!=r.qr||$('iv').hidden){vuQr=r.qr;$('iq').innerHTML=r.qr?qr(r.qr):'';
$('it').textContent=r.code?'Vise ce QR code avec l\'autre appareil, sur le même wifi : il est autorisé tout de suite. Sinon, ouvre http://'+r.adresse+' et tape ce code :':'Vise ce QR code avec l\'autre appareil pour rejoindre le wifi « '+r.reseau+' », puis ouvre http://'+r.adresse+'. Son mot de passe :';
$('ic').textContent=r.code?r.code.slice(0,3)+' '+r.code.slice(3):r.motDePasse;if($('iv').hidden){$('iv').hidden=false;$('in').textContent='Fermer';$('in').setAttribute('aria-expanded',true);$('iv').scrollIntoView({block:'nearest'})}}}
catch(x){if(x.attente||$('iv').hidden){ferme();return dit(minutes(x))}}setTimeout(()=>invite(k,fin,''),4000)}
$('in').onclick=()=>{if(inv)return ferme();dit('');inv=Date.now();invite(inv,inv+600000,'debloque=1')};
let arret=0,tours=0;async function suit(){if(!arret&&!document.hidden)try{const n=await lis('/etat');if(!n.autorise){await verrou();return setTimeout(suit,100)}dessine(n);if(tours++%6<2)$('v').replaceChildren(...(await lis('/voisins')).map(m=>{const a=document.createElement('a');a.href='http://'+m.ip;a.textContent=m.nom;return a}))}catch{}setTimeout(suit,2500)}
function demarre(n){$('tout').hidden=false;dessine(n);fetch('/humeurs').then(r=>r.ok?r.arrayBuffer():0).then(b=>{if(b){fiches=Mokto.deballerHumeurs(b,n.humeurs.length);grand.humeur=fiche(e.humeur)}}).catch(()=>{});charge();setTimeout(suit,1500)}
// ouverte par ce QR code : le code est dans l'adresse
const recu=/^#code=(\d{6})$/.exec(location.hash);if(recu)history.replaceState(null,'','/');
(recu?lis('/code','essai='+recu[1]).then(()=>dit('Cet appareil est autorisé.'),x=>dit(minutes(x))):Promise.resolve()).then(()=>lis('/etat')).then(async n=>{e=n;$('n').textContent=document.title='mokto-'+n.nom;$('ve').textContent='Version '+n.version.split('+')[0];if(!n.autorise){if(location.hash=='#recevoir'&&opener){$('cle').hidden=true;return}await verrou();n=await lis('/etat')}demarre(n)}).catch(x=>dit(x.erreur||'La carte ne répond pas. Recharge la page.'))
// le site a ouvert cette page (« /#recevoir ») : il donne des visages ou un programme, que la page envoie a la carte
if(location.hash=='#recevoir'&&opener){const SITES=)html" SITES R"html(;let pris=0;const dis=(m,o)=>(o?[o]:SITES).forEach(s=>opener.postMessage(m,s)),t=setInterval(()=>e&&dis({type:'mokto-pret',...infos()}),300),infos=()=>({nom:e.nom,version:e.version,cible:e.cible,majWifi:e.majWifi,place:e.place});
const envoie=(u,h,corps,o)=>new Promise(ok=>{const x=new XMLHttpRequest();x.open('POST',u);x.timeout=240000;for(const k in h)x.setRequestHeader(k,String(h[k]));x.upload.onprogress=v=>v.total&&dis({type:'mokto-avance',v:v.loaded/v.total},o);
x.onload=()=>{let j={};try{j=JSON.parse(x.responseText)}catch{}ok(x.status==200?'':j.erreur||'erreur '+x.status)};x.onerror=x.ontimeout=()=>ok('connexion coupée');x.send(corps)});
async function visages(d,o){dit('Réception du site…');const x=await envoie('/envoi',{'Content-Type':'application/octet-stream','X-Mokto-Code':d.code,'X-Mokto-Crc':d.crc,'X-Mokto-Taille':d.paquet.byteLength},d.paquet,o);if(x)throw Error(x);arret=1;dit('C\'est reçu. Il redémarre…');setTimeout(()=>location.replace('/'),9000)}
async function programme(d,o){const attend=texte=>dis({type:'mokto-attend',texte},o),v=(new TextDecoder('latin1').decode(d.programme).match(/(\d+\.\d+\.\d+)\+\d{4}\.\d\d\.\d\d-\d{4}/)||[])[1];let av=e.programme;if(!v)throw Error('ce n\'est pas un programme Mokto');
if(!e.autorise){attend('Autorise d\'abord cet appareil, sur la page du Mokto.');await verrou();e=await lis('/etat');av=e.programme}
attend('Confirme sur la page du Mokto.');if(!await confirme('Installer la version '+v+' ? Ce Mokto a la '+e.version.split('+')[0]+'. Il garde ses visages et ses réglages. Ne le débranche pas.','Installer'))throw Error('refusé sur la page du Mokto');
arret=1;dit('Mise à jour en cours…');const x=await envoie('/firmware',{'Content-Type':'application/octet-stream','X-Mokto-Taille':d.programme.byteLength,'X-Mokto-Sha256':d.sha256},d.programme,o);if(x){arret=0;throw Error(x)}
dit('C\'est reçu. Il redémarre…');attend('Il redémarre…');await pause(6000);
for(let k=0;k<30;k++){try{const n=await Promise.race([lis('/etat'),pause(3000).then(()=>{throw 0})]);if(!n.essai){if(n.programme==av)throw Error('le nouveau programme n\'a pas démarré, il a gardé l\'ancien');e=n;setTimeout(()=>location.replace('/'),3000);return dit('Mis à jour : version '+n.version.split('+')[0]+'.')}}catch(x){if(x&&x.message&&x.message.startsWith('le nouveau'))throw x}await pause(2000)}
dit('Il ne répond plus d\'ici. Reconnecte-toi à son wifi, puis recharge cette page.');return{doute:true}}
addEventListener('message',async m=>{const d=m.data,o=m.origin;if(pris||m.source!=opener||!SITES.includes(o)||!d)return;const f=d.type=='mokto-paquet'&&d.paquet instanceof ArrayBuffer?visages:d.type=='mokto-programme'&&d.programme instanceof ArrayBuffer?programme:0;if(!f)return;pris=1;clearInterval(t);
try{const r=await f(d,o);dis({type:'mokto-fini',ok:true,...infos(),...r},o)}catch(x){dit('Raté : '+x.message);dis({type:'mokto-fini',ok:false,erreur:x.message},o)}})}</script></html>)html";

void logo() {                                // le M de Mokto au demarrage
  static const uint8_t r[][5] = {            // x, y, largeur, hauteur (unite 6 px), couleur
    {0,0,4,22,0}, {20,0,4,22,0}, {4,2,2,16,0}, {18,2,2,16,0}, {6,4,2,14,0}, {16,4,2,14,0}, {8,6,2,12,0}, {14,6,2,12,0}, {10,8,4,10,0},
    {4,8,2,6,1}, {6,10,4,4,1}, {18,8,2,6,1}, {14,10,4,4,1}, {7,11,2,2,0}, {15,11,2,2,0}, {8,18,2,2,2}, {14,18,2,2,2} };
  static const uint32_t c[] = { 0x21123A, 0xFFCB2E, 0xFFF6DC };
  tft.fillScreen(tft.color888(0xFF, 0xCB, 0x2E));
  for (auto &q : r) tft.fillRect(48 + q[0] * 6, 56 + q[1] * 6, q[2] * 6, q[3] * 6, tft.color888(c[q[4]] >> 16, c[q[4]] >> 8 & 255, c[q[4]] & 255));
  affiche = -1;
}

void ecrire(const char *t, int y) {          // texte centre sous le logo
  tft.setFont(&fonts::FreeSansBold9pt7b); tft.setTextDatum(middle_center); tft.setTextColor(tft.color888(0x21, 0x12, 0x3A)); tft.drawString(t, N / 2, y);
}

void texteJson(String &s, const char *t, int max) {
  s += '"';
  for (const char *c = t; *c && c < t + max; c++) { if (*c == '"' || *c == '\\') s += '\\'; if ((uint8_t)*c >= 32) s += *c; }
  s += '"';
}

// Sans wifi enregistre, la carte cree le sien. Son mot de passe est tire au sort une fois, puis garde : un flash complet en donne un autre.
char reseau[32] = "";
void choisirMotWifi() {                      // a appeler wifi allume : c'est lui qui rend esp_random vraiment imprevisible
  static const char A[] = "abcdefghjkmnpqrstuvwxyz23456789";      // sans i, l, o, 0 ni 1, faciles a confondre
  const String s = prefs.getString("motWifi", "");
  if (s.length() == 8) { strcpy(motWifi, s.c_str()); return; }
  for (int i = 0; i < 8; i++) motWifi[i] = A[esp_random() % (sizeof A - 1)];
  motWifi[8] = 0; prefs.putString("motWifi", motWifi);
}
// Un QR code a viser avec le telephone, et la meme chose en clair. Points ronds, et un semis jaune jusqu'au bord de l'ecran :
// assez clair pour que le lecteur l'ignore. Les trois reperes restent presque carres, sinon beaucoup de lecteurs ne les voient plus.
void montrerCode(const char *titre, const char *lien, const char *gros, const char *petit, uint32_t teinte) {
  const uint16_t creme = tft.color888(0xFF, 0xF6, 0xDC), violet = tft.color888(0x21, 0x12, 0x3A), vif = tft.color888(teinte >> 16, teinte >> 8 & 255, teinte & 255), jaune = tft.color888(0xFF, 0xCB, 0x2E);
  static uint8_t t[128]; QRCode q; int c = 5, ecc = 2;      // c : cote d'une case en pixels. Un lien court tient en version 2, 25 cases de 5 : plus facile a viser
  if (lgfx_qrcode_initText(&q, t, 2, ecc, lien)) { c = 4; while (ecc >= 0 && lgfx_qrcode_initText(&q, t, 3, ecc, lien)) ecc--; }      // sinon version 3, 29 cases de 4 : 52 lettres au plus, avec la meilleure correction possible
  tft.startWrite(); tft.fillScreen(creme);
  if (ecc >= 0) {
    const int n = q.size, ox = N / 2 - n * c / 2, oy = 102 - n * c / 2;
    for (int iy = -12; iy < n + 12; iy++) for (int ix = -16; ix < n + 16; ix++) {
      const int x = ox + ix * c, y = oy + iy * c, dx = x + 2 - N / 2, dy = y + 2 - N / 2;
      if (ix >= 0 && ix < n && iy >= 0 && iy < n) {
        if ((ix < 7 || ix >= n - 7) && iy < 7 || ix < 7 && iy >= n - 7) continue;
        if (lgfx_qrcode_getModule(&q, ix, iy)) { tft.fillRect(x + 1, y, c - 2, c, violet); tft.fillRect(x, y + 1, c, c - 2, violet); }
      } else if ((ix < -2 || ix >= n + 2 || iy < -2 || iy >= n + 2) && y < 166 && y > 38 && dx * dx + dy * dy < 111 * 111 && ((ix * 7 + iy * 13 + ix * iy * 5) % 11 + 11) % 11 < 5) {
        tft.fillRect(x, y + 1, 3, 1, jaune); tft.fillRect(x + 1, y, 1, 3, jaune);
      }
    }
    for (int k = 0; k < 3; k++) {
      const int x = ox + (k == 1 ? (n - 7) * c : 0), y = oy + (k == 2 ? (n - 7) * c : 0);
      tft.fillRoundRect(x, y, 7 * c, 7 * c, 2, violet); tft.fillRoundRect(x + c, y + c, 5 * c, 5 * c, 1, creme); tft.fillRoundRect(x + 2 * c, y + 2 * c, 3 * c, 3 * c, 2, vif);
    }
  }
  ecrire(petit, 207); tft.setFont(&fonts::FreeSansBold12pt7b); tft.drawString(gros, N / 2, 183); tft.setTextColor(vif); tft.drawString(titre, N / 2, 26);
  tft.fillArc(N / 2, N / 2, 116, 119, 0, 360, vif);      // le temps qui reste : cet anneau se vide
  tft.endWrite(); affiche = -1;
}
void anneau(float de, float a) { tft.fillArc(N / 2, N / 2, 115, 120, 270 + de, 270 + a, tft.color888(0xFF, 0xF6, 0xDC)); }      // en degres, la part du temps passe
// Le code qui autorise un appareil, demande depuis la page. Meme regle que les QR codes : l'ecran est a lui tant que gererAcces renvoie true.
bool gererAcces() {
  static char vu[7] = ""; static float vide = 0; const uint32_t t = millis(); codeAcces.passer(t);
  if (!codeAcces.chiffres[0]) codeEcran = false; if (!codeEcran) { if (vu[0]) { vu[0] = 0; affiche = -1; } return false; }
  if (strcmp(vu, codeAcces.chiffres) || affiche != -2) {      // -2 : le code est a l'ecran ; un envoi ou une rotation l'efface, on le redessine
    strcpy(vu, codeAcces.chiffres); vide = 0; const uint16_t rouge = tft.color888(0xEE, 0x44, 0x38);
    tft.startWrite(); tft.fillScreen(tft.color888(0xFF, 0xF6, 0xDC)); ecrire("Code d'acces", 74); ecrire(nom, 172);
    tft.setFont(&fonts::FreeSansBold24pt7b); tft.setTextColor(rouge); tft.drawString((String(vu).substring(0, 3) + " " + String(vu).substring(3)).c_str(), N / 2, 122);
    tft.fillArc(N / 2, N / 2, 116, 119, 0, 360, rouge); tft.endWrite(); affiche = -2;
  }
  const float a = 360.0f - 360.0f * codeAcces.reste(t) / CodeAcces::DUREE; if (a - vide >= 1) { anneau(vide, a); vide = a; }
  return true;
}
// Deux ecrans, l'un apres l'autre : 1, rejoindre le wifi ; 2, ouvrir la page, des qu'un telephone est entre, meme en retard.
// Rien n'attend ici : loop() appelle gererCode a chaque tour, et laisse l'ecran au code tant qu'il renvoie true.
int code = 0; bool pageProposee = false, visite = false; uint32_t debutCode = 0; float videCode = 0;      // visite : la page est ouverte, le code a fini son travail
const uint32_t DUREE_CODE[3] = { 0, 25000, 20000 }, RETARD_MAX = 180000;
void lancerCode(int n) {
  code = n; videCode = 0;
  if (n == 1) montrerCode("1. Wifi", (String("WIFI:T:WPA;S:") + reseau + ";P:" + motWifi + ";;").c_str(), motWifi, nom, 0xEE4438);
  else { const String ip = WiFi.softAPIP().toString(); pageProposee = true; montrerCode("2. Ouvrir", ("http://" + ip).c_str(), ip.c_str(), nom, 0x044248); }      // tres fonce : l'ecran eclaircit les verts, et les reperes devenaient illisibles
  debutCode = millis();
}
bool gererCode() {
  if (!motWifi[0]) return false;             // elle est sur le wifi de la maison
  if (visite) { code = 0; return false; }
  if (code != 2 && !pageProposee && (code || millis() < RETARD_MAX) && WiFi.softAPgetStationNum()) lancerCode(2);
  if (!code) return false;
  const uint32_t t = millis() - debutCode; if (t >= DUREE_CODE[code]) { code = 0; return false; }
  const float a = 360.0f * t / DUREE_CODE[code];
  if (a - videCode >= 1) { anneau(videCode, a); videCode = a; }
  return true;
}

// Les cases d'un QR code, ligne par ligne, en 0 et 1. Lues dans sa memoire : lgfx_qrcode_getModule renvoie 1, 2, 4... 128 et pas vrai ou faux, ce qui ne marche que dans un « if ».
String casesQr(const char *lien) {
  static uint8_t m[128]; QRCode q; int ecc = 2; while (ecc >= 0 && lgfx_qrcode_initText(&q, m, 3, ecc, lien)) ecc--;
  String s; if (ecc >= 0) for (int i = 0; i < q.size * q.size; i++) s += (char)('0' + (q.modules[i >> 3] >> (7 - (i & 7)) & 1));
  return s;
}
// POST /inviter, depuis un appareil autorise : de quoi en ajouter un autre, montre par la page. Sur le wifi de la maison, un code et un QR code qui l'emporte
// (« /#code=123456 » : ce qui suit # reste dans le navigateur) ; sur son propre wifi, le QR code du reseau. debloque=1 : l'appareil a touche le bouton.
void inviter() {
  const uint32_t t = millis(); const String ip = (motWifi[0] ? WiFi.softAPIP() : WiFi.localIP()).toString(); String s = "{\"adresse\":\"" + ip + "\"", lien;
  if (motWifi[0]) { lien = String("WIFI:T:WPA;S:") + reseau + ";P:" + motWifi + ";;"; s += String(",\"reseau\":\"") + reseau + "\",\"motDePasse\":\"" + motWifi + "\""; }
  else {
    if (web.hasArg("debloque")) codeAcces.debloquer();
    if (!codeAcces.demander(t, esp_random())) { json(429, "{\"erreur\":\"trop d'essais\",\"attente\":" + String((codeAcces.reste(t) + 999) / 1000) + "}"); return; }
    lien = "http://" + ip + "/#code=" + codeAcces.chiffres; s += String(",\"code\":\"") + codeAcces.chiffres + "\"";
  }
  s += ",\"qr\":\"" + casesQr(lien.c_str());
  json(200, s + "\"}");
}

// Le sens de l'image : celui de l'envoi, ou celui choisi depuis la page. Un envoi qui change le sens reprend la main.
int rotation = 0;
void lireRotation() {
  const int r = pack->rotation & 3; if (prefs.getUChar("rotEnvoi", 255) != r) { prefs.putUChar("rotEnvoi", r); prefs.remove("rotation"); }
  rotation = prefs.getUChar("rotation", r) & 3;
}
void tourner(int r) { r &= 3; if (r == rotation) return; rotation = r; visite = true; prefs.putUChar("rotation", r); tft.setRotation(r); affiche = -1; }

// Le cerclage : un anneau de couleur au bord de l'ecran, choisi pour chaque visage depuis la page. Garde sous le nom du visage : il survit a un nouvel envoi.
static const uint32_t CERCLE_AUTO = 0x2000000;
void cleCercle(int v, char *k) { char n[32] = ""; strncpy(n, VISAGE(v).nom, 31); snprintf(k, 12, "c%08x", (unsigned)esp_rom_crc32_le(0, (const uint8_t *)n, strlen(n))); }
void lireCercle(int v) {
  char k[12]; cleCercle(v, k); const uint32_t c = prefs.isKey(k) ? prefs.getUInt(k, 0) : 0, a = VISAGE(v).cercle[0];
  cercles[v] = c == CERCLE_AUTO ? (a >> 24 ? a : 0x1FFFFFF) : c;      // automatique : la couleur du personnage ; blanc si le site ne l'a pas donnee
}
bool choisirCercle(const char *t) {          // "0" : plein ecran, "auto", ou une couleur "1f3c8c", pour le visage affiche
  char k[12]; cleCercle(actuel, k); uint32_t c = 0;
  if (!strcmp(t, "auto")) c = CERCLE_AUTO; else if (strlen(t) == 6 && strspn(t, "0123456789abcdefABCDEF") == 6) c = 0x1000000 | strtoul(t, nullptr, 16); else if (strcmp(t, "0")) return false;
  if (c) prefs.putUInt(k, c); else if (prefs.isKey(k)) prefs.remove(k);
  for (int i = 0; i < pack->nb; i++) lireCercle(i); affiche = -1; visite = true; return true;
}

void lireFond() {                            // le choix de l'envoi, ou celui fait depuis la carte. Un envoi qui change le fond reprend la main.
  if (prefs.getUInt("fondEnvoi", 0) != pack->fondYeux) { prefs.putUInt("fondEnvoi", pack->fondYeux); prefs.remove("fondYeux"); }
  const uint32_t f = prefs.getUInt("fondYeux", pack->fondYeux); fondYeux = f == FOND_PERSO || f >> 24 == 1 ? f : FOND_NOIR;
}
bool choisirFond(const char *t) {            // "noir", "perso", ou une couleur "1f3c8c"
  uint32_t f; if (!strcmp(t, "noir")) f = FOND_NOIR; else if (!strcmp(t, "perso")) f = FOND_PERSO; else { if (strlen(t) != 6 || strspn(t, "0123456789abcdefABCDEF") != 6) return false; f = FOND_NOIR | strtoul(t, nullptr, 16); }
  if (f != fondYeux) { fondYeux = f; prefs.putUInt("fondYeux", f); vuesPretes = false; affiche = -1; } return true;
}
const char *choisirEcrans(int n) {           // 1 ou 2 ; renvoie ce qui ne va pas
  if (n != 1 && n != 2) return "ecrans : 1 ou 2"; if (n == 2 && !cs2Libre()) return "la broche CS du deuxieme ecran est deja prise";
  if (n == (deux ? 2 : 1)) return nullptr; prefs.putUChar("ecrans", n);
  if (duo) { deux = n == 2; choisirEcran(3); vuesPretes = false; affiche = -1; visite = true; } else redemarrage = millis() + 800; return nullptr;      // le deuxieme ecran n'etait pas declare : ses broches se reglent au demarrage
}

// Le programme a deux emplacements : une mise a jour par le wifi ecrit celui qui ne sert pas. nullptr : ancien decoupage, un seul emplacement.
const esp_partition_t *emplacementLibre() { const esp_partition_t *p = esp_ota_get_next_update_partition(nullptr); return p && p != esp_ota_get_running_partition() ? p : nullptr; }

bool aLessai = false; uint32_t pretDepuis = 0;      // aLessai : programme tout juste installe, pas encore valide

String etat() {
  String s = String("{\"autorise\":true,\"nom\":\"") + nom + "\",\"visage\":" + String(actuel) + ",\"humeur\":\"" + moteur.fiche().code + "\",\"auto\":" + (autoHumeur ? "true" : "false") + ",\"ips\":" + String(ips, 1) + ",\"msImage\":" + String(msImage, 1) + ",\"puce\":\"" + ESP.getChipModel() + "\",\"version\":\"" VERSION "\",\"ip\":\"" + (WiFi.getMode() == WIFI_AP ? WiFi.softAPIP() : WiFi.localIP()).toString() + "\",\"dessins\":\"" + String(empreinte, HEX) + "\",\"demarrages\":" + String(demarrages) + ",\"memoireReglages\":" + String(erreurMemoire) + ",\"visageEnregistre\":" + String(prefs.getInt("visage", -1)) + ",\"memoireLibre\":" + String(ESP.getFreeHeap()) + ",\"cible\":\"" CONFIG_IDF_TARGET "\",\"majWifi\":" + (emplacementLibre() ? "true" : "false") + ",\"programme\":\"" + esp_ota_get_running_partition()->label + "\",\"essai\":" + (aLessai ? "true" : "false") + ",\"majRatee\":" + (esp_ota_get_last_invalid_partition() ? "true" : "false") + ",\"place\":" + String(moitieTaille) + ",\"envoiWifi\":" + String(etatEnvoi()) + ",\"moitie\":" + String(moitie) + ",\"rotation\":" + String(rotation) + ",\"ecrans\":" + String(deux ? 2 : 1) + ",\"cs2\":" + String(deux || pack->cs2 ? brocheCs2() : -1) + ",\"visages\":[";
  for (int i = 0; i < pack->nb; i++) {
    if (i) s += ',';
    texteJson(s, VISAGE(i).nom, 31);
  }
  char fy[10] = ""; if (fondYeux != FOND_PERSO) snprintf(fy, sizeof fy, "#%06x", (unsigned)(fondYeux & 0xFFFFFF)); s += String("],\"fondYeux\":\"") + fy;      // "" : celui du personnage
  s += "\",\"cercles\":[";                    // "" : plein ecran
  for (int i = 0; i < pack->nb; i++) { char h[12] = "\"\""; if (cercles[i]) snprintf(h, sizeof h, "\"#%06x\"", (unsigned)(cercles[i] & 0xFFFFFF)); if (i) s += ','; s += h; }
  s += "],\"humeurs\":[";
  for (int i = 0; i < moteur.nbFiches; i++) {
    const Humeur &h = moteur.fiches[i];
    if (i) s += ',';
    s += "{\"code\":"; texteJson(s, h.code, 15); s += ",\"nom\":"; texteJson(s, h.nom, 23); s += ",\"num\":"; s += h.num == 255 ? "null" : String(h.num); s += '}';
  }
  return s + "]}";
}
void envoyerEtat() {                         // sans autorisation : de quoi reconnaitre la carte et savoir si elle se met a jour, rien d'autre
  if (estAutorise()) { json(200, etat()); return; }
  json(200, String("{\"autorise\":false,\"nom\":\"") + nom + "\",\"version\":\"" VERSION "\",\"puce\":\"" + ESP.getChipModel() + "\",\"cible\":\"" CONFIG_IDF_TARGET "\",\"majWifi\":" + (emplacementLibre() ? "true" : "false") + ",\"place\":" + String(moitieTaille) + "}");
}

void choisirVisage(int v) { if (v >= 0 && v < pack->nb && v != actuel) { actuel = v; prefs.putInt("visage", v); } }
void choisirHumeur(int hu) {                 // -1 : automatique
  autoHumeur = hu < 0; if (!autoHumeur) moteur.humeur = hu;
  prochHumeur = millis() + 5000;
  const char *c = autoHumeur ? "auto" : moteur.fiche().code; if (prefs.getString("humeur", "auto") != c) prefs.putString("humeur", c);
}

void regler() {                              // POST /set, v=2&h=content, c=auto, h=1, h=k7x2p9 ou h=auto ; sinon=content : a la place, si h est inconnue
  if (web.method() != HTTP_POST) { json(405, "{\"erreur\":\"/set demande POST\"}"); return; }
  int hu = -1; const bool automatique = web.arg("h") == "auto";
  if (web.hasArg("h") && !automatique) {
    hu = trouverHumeur(web.arg("h").c_str()); if (hu < 0 && web.hasArg("sinon")) hu = trouverHumeur(web.arg("sinon").c_str());
    if (hu < 0) { json(404, "{\"erreur\":\"humeur inconnue\"}"); return; }
  }
  if (web.hasArg("v")) choisirVisage(web.arg("v").toInt());
  if (web.hasArg("h")) choisirHumeur(hu);
  if (web.hasArg("r")) { const String r = web.arg("r"); if (r.length() != 1 || r[0] < '0' || r[0] > '3') { json(400, "{\"erreur\":\"rotation : 0 a 3\"}"); return; } tourner(r[0] - '0'); }
  if (web.hasArg("c") && !choisirCercle(web.arg("c").c_str())) { json(400, "{\"erreur\":\"cercle : 0, auto ou une couleur\"}"); return; }
  if (web.hasArg("f") && !choisirFond(web.arg("f").c_str())) { json(400, "{\"erreur\":\"fond : noir, perso ou une couleur\"}"); return; }
  if (web.hasArg("e")) { const char *x = choisirEcrans(web.arg("e").toInt()); if (x) { json(400, String("{\"erreur\":\"") + x + "\"}"); return; } }
  if (web.hasArg("nom")) {
    char n[24]; nettoyerNom(web.arg("nom").c_str(), n);
    if (!n[0]) { json(400, "{\"erreur\":\"nom vide\"}"); return; }
    if (strcmp(n, nom)) {
      prefs.putString("nom", n);
      if (prefs.getString("nom", "") != n) { json(500, "{\"erreur\":\"la carte n'arrive pas a enregistrer, code " + String(erreurMemoire) + "\"}"); return; }
      redemarrage = millis() + 800;
    }
  }
  envoyerEtat();
}

// Liaison USB (docs/usb.md) : une commande par ligne, une reponse JSON par ligne. Personne n'ecoute : rien n'attend.
void direUsb(const String &s) { Serial.print(s + "\n"); }
void mesureUsb() {
  String s = String("{\"type\":\"mesure\",\"t\":") + millis() + ",\"ips\":" + String(ips, 1) + ",\"msImage\":" + String(msImage, 1) + ",\"msMax\":" + String(msMax, 1) + ",\"visage\":" + String(actuel) + ",\"humeur\":\"" + moteur.fiche().code + "\",\"auto\":" + (autoHumeur ? "true" : "false") + ",\"memoireLibre\":" + String(ESP.getFreeHeap()) + ",\"memoireMin\":" + String(ESP.getMinFreeHeap()) + "}";
  if (Serial.availableForWrite() > (int)s.length()) direUsb(s);      // tampon plein : cette mesure est sautee
}
#ifdef BANC
void banc() {                                // chaque visage rejoue la meme animation ; l'empreinte dit si un seul pixel a change
  static uint32_t l[N]; const int hu = moteur.humeur;
  for (int v = 0; v < pack->nb; v++) {
    const Visage &V = VISAGE(v); uint32_t crc = 0, total = 0, pire = 0; memset(tb, 0, sizeof tb);
    static Vue vues[2]; bool o[2] = { false, false }; if (deux) for (int e = 0; e < 2; e++) o[e] = faireVue(vues[e], V, e ? 1 : -1, fondYeux);
    Moteur *N1 = new Moteur, &n = *N1; n.fiches = moteur.fiches; n.nbFiches = moteur.nbFiches; n.etapes = moteur.etapes; n.nbEtapes = moteur.nbEtapes; moteur = n; delete N1;
    for (int i = 0; i < 100; i++) {
      moteur.humeur = i / 20 % moteur.nbFiches; moteur.animer(i * 50); if (!i) { afficher(V, v); memset(tb, 0, sizeof tb); continue; }
      const uint32_t c = cy(); afficher(V, v); const uint32_t d = cy() - c; total += d / 160; pire = max(pire, d / 160);
      if (i % 7 == 0) for (int e = 0; e < (deux ? 2 : 1); e++) {
        moteur.cercle = cercles[v]; if (o[e]) moteur.preparer(vues[e]); else moteur.preparer(V);
        const Visage &W = o[e] ? vues[e].v : V; for (int y = 0; y < N; y++) { moteur.ligne(W, y, 0, N, l); crc = esp_rom_crc32_le(crc, (const uint8_t *)l, sizeof l); }
      }
      delay(1);
    }
    uint32_t detail[4]; memcpy(detail, tb, sizeof tb); uint32_t fond = 0; { const Vue *k = o[0] ? &vues[0] : nullptr; if (k) moteur.preparer(*k); else moteur.preparer(V); moteur.nb = 0; moteur.nbC = 0; moteur.aBouche = false; const uint32_t c = cy(); for (int y = 0; y < N; y++) moteur.ligne(k ? k->v : V, y, 0, N, l); fond = cy() - c; }
    uint32_t faux = 0; for (oeilOmbre = 0; oeilOmbre < (deux ? 2 : 1); oeilOmbre++) {      // apres chaque image, l'ecran doit etre celui d'un dessin complet
      N1 = new Moteur; N1->fiches = moteur.fiches; N1->nbFiches = moteur.nbFiches; N1->etapes = moteur.etapes; N1->nbEtapes = moteur.nbEtapes; moteur = *N1; delete N1;
      ombre = (uint8_t *)malloc(N * N); if (!ombre) { faux = 999999; break; } affiche = -1;
      for (int i = 0; i < 100; i++) {
        moteur.humeur = i / 20 % moteur.nbFiches; moteur.animer(i * 50); afficher(V, v); const int e = oeilOmbre; if (o[e]) moteur.preparer(vues[e]); else moteur.preparer(V);
        const Visage &W = o[e] ? vues[e].v : V; for (int y = 0; y < N; y++) { moteur.ligne(W, y, 0, N, l); for (int x = coin[y / 8]; x < N - coin[y / 8]; x++) if (ombre[y * N + x] != petite(l[x])) { if (!faux) Serial.printf("premier ecart : image %d x %d y %d\n", i, x, y); faux++; } }
        if (i % 4 == 0) delay(1);
      }
      free(ombre); ombre = nullptr;
    }
    char s[280]; snprintf(s, sizeof s, "{\"type\":\"banc\",\"visage\":%d,\"ms\":%.1f,\"pire\":%.1f,\"prepare\":%.1f,\"lignes\":%.1f,\"couleurs\":%.1f,\"envoi\":%.1f,\"crc\":\"%08x\",\"fond\":%.1f,\"faux\":%u,\"libre\":%u}", v, total / 99e3, pire / 1e3, detail[0] / 99 / 160e3, detail[1] / 99 / 160e3, detail[2] / 99 / 160e3, detail[3] / 99 / 160e3, (unsigned)crc, fond / 160e3, (unsigned)faux, (unsigned)ESP.getFreeHeap()); direUsb(s); delay(50);
  }
  moteur.humeur = hu; affiche = -1;
}
#endif
void commandeUsb(char *l) {
  char *a = strchr(l, ' '); if (a) { *a++ = 0; while (*a == ' ') a++; } else a = l + strlen(l);
  const bool nombre = *a && strspn(a, "0123456789") == strlen(a) && strlen(a) < 7; const char *erreur = nullptr;
  if (!strcmp(l, "etat")) { direUsb("{\"type\":\"etat\"," + etat().substring(1)); return; }
#ifdef BANC
  if (!strcmp(l, "banc")) { banc(); return; }
#endif
  if (!strcmp(l, "wifi")) {                  // seulement par le cable : /etat ne donne jamais le mot de passe
    String s = String("{\"type\":\"wifi\",\"cree\":") + (motWifi[0] ? "true" : "false");
    if (motWifi[0]) { s += ",\"reseau\":"; texteJson(s, reseau, 31); s += ",\"motDePasse\":"; texteJson(s, motWifi, 8); s += ",\"telephones\":" + String(WiFi.softAPgetStationNum()) + ",\"ecran\":" + String(code); }
    direUsb(s + "}"); return;
  }
  if (!strcmp(l, "cle") && (!*a || !strcmp(a, "nouvelle"))) {      // seulement par le cable : /etat ne donne jamais la cle
    if ((cleApi[0] && !*a) || nouveauSecret("cle", cleApi)) { direUsb(String("{\"type\":\"cle\",\"cle\":\"") + cleApi + "\"}"); return; }
    erreur = "la carte n'arrive pas a enregistrer";
  } else if (!strcmp(l, "cle")) erreur = "cle, ou cle nouvelle";
  else if (!strcmp(l, "oublier")) { if (!oublierAppareils()) erreur = "la carte n'arrive pas a enregistrer"; }
  else if (!strcmp(l, "mesure")) {                // mesure 1000 : toutes les 1000 ms ; mesure 0 : arret
    if (*a && !nombre) erreur = "duree en millisecondes attendue";
    else { const int n = *a ? atoi(a) : 1000; periodeUsb = n ? constrain(n, 200, 60000) : 0; images = dureeRendu = renduMax = 0; debutMesure = millis(); }
  } else if (!strcmp(l, "visage")) { if (nombre && atoi(a) < pack->nb) choisirVisage(atoi(a)); else erreur = "visage inconnu"; }
  else if (!strcmp(l, "rotation")) { if (nombre && atoi(a) < 4) tourner(atoi(a)); else erreur = "rotation : 0 a 3"; }
  else if (!strcmp(l, "cercle")) { if (!choisirCercle(a)) erreur = "cercle : 0, auto ou une couleur (1f3c8c)"; }
  else if (!strcmp(l, "fond")) { if (!choisirFond(a)) erreur = "fond : noir, perso ou une couleur (1f3c8c)"; }
  else if (!strcmp(l, "fete")) fete.lancer(millis());      // des confettis, deux secondes et demie ; rien n'est garde
  else if (!strcmp(l, "ecrans")) erreur = choisirEcrans(nombre ? atoi(a) : 0);
  else if (!strcmp(l, "humeur")) { const bool automatique = !strcmp(a, "auto"); const int h = automatique ? -1 : *a ? trouverHumeur(a) : -1; if (automatique || h >= 0) choisirHumeur(h); else erreur = "humeur inconnue"; }
  else erreur = "commande inconnue";
  String s = "{\"type\":\""; s += erreur ? "erreur" : "ok"; s += "\",\"commande\":"; texteJson(s, l, 20);
  if (erreur) { s += ",\"erreur\":"; texteJson(s, erreur, 60); }
  direUsb(s + "}");
}
void ecouterUsb() {
  static char l[64]; static uint8_t n = 0; static bool trop = false;
  for (int k = 0; k < 256 && Serial.available(); k++) {
    const char c = Serial.read();
    if (c != '\n' && c != '\r') { if (n < sizeof l - 1) l[n++] = c; else trop = true; continue; }
    l[n] = 0; if (trop) direUsb("{\"type\":\"erreur\",\"erreur\":\"ligne trop longue\"}"); else if (n) commandeUsb(l);
    n = 0; trop = false;
  }
}

void envoyerDessin() {                       // un visage complet, pour que la page l'anime
  int v = web.arg("v").toInt(); if (v < 0 || v >= pack->nb) { web.send(404, "text/plain", "?"); return; }
  uint32_t d = pack->debut[v], fin = taillePack;
  for (int i = 0; i < pack->nb; i++) if (pack->debut[i] > d && pack->debut[i] < fin) fin = pack->debut[i];
  if (pack->humeurs > d && pack->humeurs < fin) fin = pack->humeurs;
  if (fin - d > 500000) fin = d + 500000;
  web.sendHeader("Cache-Control", "max-age=31536000, immutable"); web.send_P(200, "application/octet-stream", (PGM_P)((const uint8_t *)pack + d), fin - d);      // l'adresse contient l'empreinte
}

void envoyerHumeurs() {                      // les fiches puis leurs etapes, pour que la page joue aussi les humeurs customs
  const size_t a = moteur.nbFiches * sizeof(Humeur), b = moteur.nbEtapes * sizeof(Etape); web.setContentLength(a + b); web.send(200, "application/octet-stream", "");
  web.sendContent_P((PGM_P)moteur.fiches, a); if (b) web.sendContent_P((PGM_P)moteur.etapes, b);
}

// Le serveur web lit le corps d'un envoi avant tout le reste : c'est ici qu'on refuse, des le premier morceau. La reponse, elle, part de la porte (setup).
// Un formulaire n'a pas de contenu brut : rien a lire.
template <void (*SUITE)(HTTPRaw &)> void garde() {
  static bool ok = false; if (web.header("Content-Type").startsWith("multipart")) return;
  HTTPRaw &r = web.raw(); if (r.status == RAW_START) ok = !refusDemande().code;
  if (ok) SUITE(r);
}

// Envoi par wifi : POST /envoi, le paquet en binaire ; en-tetes X-Mokto-Code, X-Mokto-Crc et X-Mokto-Taille.
// Le paquet arrive par morceaux de 1436 octets, range par secteurs de 4 Ko : efface, ecrit, relu.
struct { String erreur; uint32_t taille, crc, attendu, ecrit, n; int dest; bool actif; } envoi;
alignas(4) uint8_t secteur[4096], relu[4096];
bool memeCode(const String &c) {             // en temps constant
  uint8_t d = c.length() > 15; for (int i = 0; i < 16; i++) d |= (uint8_t)(i < (int)c.length() ? c[i] : 0) ^ (uint8_t)pack->code[i];
  return !d;
}
void barre(uint32_t fait, uint32_t total) { tft.fillRect(50, 224, 140, 8, tft.color888(0xFF, 0xF6, 0xDC)); tft.fillRect(50, 224, 140 * (uint64_t)fait / max(total, (uint32_t)1), 8, tft.color888(0x21, 0x12, 0x3A)); }
void viderSecteur() {                        // le secteur en cours part dans la flash
  if (!envoi.n || envoi.erreur.length()) return;
  if (!envoi.ecrit) {                        // l'en-tete garde le cablage, le wifi, le nom et le code de la carte
    memcpy(secteur + 5, (const uint8_t *)pack + 5, 7); memcpy(secteur + 12, pack->ssid, 98); secteur[110] = pack->rotation; secteur[111] = pack->cs2;
    memcpy(secteur + 112, pack->nom, 24); memcpy(secteur + 156, pack->code, 16);
  }
  const uint32_t o = (envoi.dest ? moitieTaille : 0) + envoi.ecrit;
  if (esp_partition_erase_range(partVisages, o, 4096) || esp_partition_write(partVisages, o, secteur, envoi.n) || esp_partition_read(partVisages, o, relu, envoi.n) || memcmp(secteur, relu, envoi.n)) envoi.erreur = "la carte n'arrive pas a ecrire sa memoire";
  envoi.ecrit += envoi.n; envoi.n = 0;
  barre(envoi.ecrit, envoi.taille);
}
void annulerEnvoi() {                        // rate : la carte garde la moitie qu'elle lisait
  envoi.actif = false; logo(); ecrire("Rate", 206); delay(1500);
  if (envoi.dest == 0) {                     // le debut incomplet est efface : la moitie 0 ne sera plus jamais prise pour bonne
    esp_partition_erase_range(partVisages, 0, 4096); prefs.putUInt("crc0", crcDebut()); prefs.putBool("ecrit0", false);
  }
}
void recevoir(HTTPRaw &r) {
  if (r.status == RAW_START) {
    envoi.erreur = ""; envoi.crc = envoi.ecrit = envoi.n = 0; envoi.actif = false;
    envoi.taille = web.header("X-Mokto-Taille").toInt(); envoi.attendu = strtoul(web.header("X-Mokto-Crc").c_str(), nullptr, 10); envoi.dest = 1 - moitie;
    const int e = etatEnvoi();
    if (!e) envoi.erreur = "envoi par wifi pas active : choisis un code puis envoie une fois par USB";
    else if (!memeCode(web.header("X-Mokto-Code"))) { envoi.erreur = "mauvais code"; delay(1000); }      // ralentit les essais au hasard
    else if (e == 2) envoi.erreur = "envoie une fois par USB pour activer l'envoi par wifi";
    else if (envoi.taille < sizeof(Pack) || envoi.taille > moitieTaille) envoi.erreur = "paquet trop grand pour l'envoi par wifi : passe par l'USB";
    if (envoi.erreur.length()) return;
    if (envoi.dest == 0 && !prefs.putBool("ecrit0", true)) { envoi.erreur = "la carte n'arrive pas a enregistrer"; return; }
    envoi.actif = true; logo(); ecrire("Reception", 206); barre(0, 1);
  } else if (r.status == RAW_WRITE) {
    if (!envoi.actif) return;
    envoi.crc = esp_rom_crc32_le(envoi.crc, r.buf, r.currentSize);
    for (size_t i = 0; i < r.currentSize && !envoi.erreur.length(); ) {
      if (envoi.ecrit + envoi.n + (r.currentSize - i) > envoi.taille) { envoi.erreur = "paquet plus long que prevu"; break; }
      const size_t k = min((size_t)(r.currentSize - i), (size_t)(sizeof secteur - envoi.n));
      memcpy(secteur + envoi.n, r.buf + i, k); envoi.n += k; i += k;
      if (envoi.n == sizeof secteur) viderSecteur();
    }
  } else if (r.status == RAW_END) {
    if (!envoi.actif) return;
    viderSecteur();
    if (!envoi.erreur.length() && envoi.ecrit != envoi.taille) envoi.erreur = "paquet incomplet";
    if (!envoi.erreur.length() && envoi.crc != envoi.attendu) envoi.erreur = "paquet abime en route";
    if (!envoi.erreur.length()) {
      esp_partition_read(partVisages, envoi.dest ? moitieTaille : 0, relu, 4);
      if (memcmp(relu, "MKT2", 4)) envoi.erreur = "ce n'est pas un paquet Mokto";
    }
    if (!envoi.erreur.length()) {
      bool ok = prefs.putUChar("moitie", envoi.dest) && prefs.putBool("ecrit0", false);
      if (envoi.dest == 1) ok = ok && prefs.putUInt("crc0", crcDebut());
      if (!ok) envoi.erreur = "la carte n'arrive pas a enregistrer";
    }
  } else if (r.status == RAW_ABORTED) {
    if (envoi.actif) { envoi.erreur = "connexion coupee"; annulerEnvoi(); }
  }
  if (r.status == RAW_END && envoi.actif && envoi.erreur.length()) annulerEnvoi();
}
void finEnvoi() {
  const bool ok = envoi.actif && !envoi.erreur.length();
  if (!ok) { String s = "{\"erreur\":"; texteJson(s, envoi.erreur.length() ? envoi.erreur.c_str() : "rien recu", 120); json(envoi.erreur == "mauvais code" ? 403 : 400, s + "}"); envoi.actif = false; return; }
  logo(); ecrire("C'est recu", 206);
  json(200, "{\"ok\":true}"); envoi.actif = false; redemarrage = millis() + 800;
}

// Mise a jour par wifi : POST /firmware, le programme seul (sans bootloader ni table) ; en-tetes X-Mokto-Taille et X-Mokto-Sha256.
// Il va dans l'emplacement libre. La carte ne bascule dessus qu'apres avoir tout verifie : au moindre echec, rien ne change.
const uint32_t PROGRAMME_MIN = 65536;
struct { String erreur; uint32_t taille, ecrit, n; char somme[65]; const esp_partition_t *dest; esp_ota_handle_t h; bool actif, ouvert, pret; } maj;
mbedtls_sha256_context majSomme;
void viderProgramme() {                      // le secteur en cours part dans l'emplacement libre
  if (!maj.n || maj.erreur.length()) return;
  if (!maj.ouvert) {
    const char *x = mauvaisProgramme(secteur, CONFIG_IDF_TARGET, CONFIG_IDF_FIRMWARE_CHIP_ID); if (x) { maj.erreur = x; return; }
    if (esp_ota_begin(maj.dest, OTA_WITH_SEQUENTIAL_WRITES, &maj.h)) { maj.erreur = "la carte n'arrive pas a preparer sa memoire"; return; }
    maj.ouvert = true;
  }
  mbedtls_sha256_update(&majSomme, secteur, maj.n);
  if (esp_ota_write(maj.h, secteur, maj.n)) maj.erreur = "la carte n'arrive pas a ecrire sa memoire";
  maj.ecrit += maj.n; maj.n = 0; barre(maj.ecrit, maj.taille); delay(1);      // laisse souffler le reste : le chien de garde redemarre une puce occupee plus de 5 s
}
void annulerProgramme() { maj.actif = false; mbedtls_sha256_free(&majSomme); if (maj.ouvert) { esp_ota_abort(maj.h); maj.ouvert = false; } logo(); ecrire("Rate", 206); delay(1500); }
void recevoirProgramme(HTTPRaw &r) {
  if (r.status == RAW_START) {
    maj.erreur = ""; maj.ecrit = maj.n = 0; maj.actif = maj.ouvert = maj.pret = false; maj.dest = emplacementLibre();
    maj.taille = web.header("X-Mokto-Taille").toInt(); const String s = web.header("X-Mokto-Sha256");
    if (!maj.dest) maj.erreur = "ancien decoupage : fais un envoi complet par USB";
    else if (maj.taille < PROGRAMME_MIN || maj.taille > maj.dest->size) maj.erreur = "taille du programme refusee";
    else if (s.length() != 64 || strspn(s.c_str(), "0123456789abcdef") != 64) maj.erreur = "somme SHA-256 absente";
    if (maj.erreur.length()) return;
    strcpy(maj.somme, s.c_str()); mbedtls_sha256_init(&majSomme); mbedtls_sha256_starts(&majSomme, 0);
    maj.actif = true; logo(); ecrire("Mise a jour", 206); barre(0, 1);
  } else if (!maj.actif) return;
  else if (r.status == RAW_WRITE) {
    for (size_t i = 0; i < r.currentSize && !maj.erreur.length(); ) {
      if (maj.ecrit + maj.n + (r.currentSize - i) > maj.taille) { maj.erreur = "programme plus long que prevu"; break; }
      const size_t k = min((size_t)(r.currentSize - i), (size_t)(sizeof secteur - maj.n));
      memcpy(secteur + maj.n, r.buf + i, k); maj.n += k; i += k; if (maj.n == sizeof secteur) viderProgramme();
    }
  } else if (r.status == RAW_END) {
    viderProgramme();
    if (!maj.erreur.length() && maj.ecrit != maj.taille) maj.erreur = "programme incomplet";
    if (!maj.erreur.length()) {
      uint8_t s[32]; char t[65]; mbedtls_sha256_finish(&majSomme, s); for (int i = 0; i < 32; i++) snprintf(t + i * 2, 3, "%02x", s[i]);
      if (strcmp(t, maj.somme)) maj.erreur = "programme abime en route";
    }
    if (!maj.erreur.length()) { maj.ouvert = false; if (esp_ota_end(maj.h)) maj.erreur = "programme refuse par la carte"; }      // relit tout l'emplacement
    if (!maj.erreur.length() && esp_ota_set_boot_partition(maj.dest)) maj.erreur = "la carte n'arrive pas a basculer";
    if (maj.erreur.length()) annulerProgramme(); else { maj.pret = true; maj.actif = false; mbedtls_sha256_free(&majSomme); }
  } else if (r.status == RAW_ABORTED) { maj.erreur = "connexion coupee"; annulerProgramme(); }
}
void finProgramme() {
  if (!maj.pret) { String s = "{\"erreur\":"; texteJson(s, maj.erreur.length() ? maj.erreur.c_str() : "rien recu", 120); json(400, s + "}"); return; }
  maj.pret = false; logo(); ecrire("Il redemarre", 206); json(200, "{\"ok\":true}"); redemarrage = millis() + 800;
}

// Le nouveau programme est a l'essai jusqu'a ce que tout marche. S'il plante ou se fige avant, la carte redemarre et le bootloader remet l'ancien.
extern "C" bool verifyRollbackLater() { return true; }      // sinon Arduino le valide des l'allumage
void commencerEssai() {
  asm volatile("" :: "r"(&marque));          // sans cet usage, l'editeur de liens retire la marque
  esp_ota_img_states_t e; aLessai = esp_ota_get_state_partition(esp_ota_get_running_partition(), &e) == ESP_OK && e == ESP_OTA_IMG_PENDING_VERIFY; if (!aLessai) return;
  static esp_timer_handle_t t; esp_timer_create_args_t a = {}; a.callback = [](void *) { if (aLessai) esp_restart(); }; a.name = "essai";
  if (!esp_timer_create(&a, &t)) esp_timer_start_once(t, 60000000);
}
void finirEssai() { if (aLessai && pretDepuis && millis() - pretDepuis > 3000) { aLessai = false; esp_ota_mark_app_valid_cancel_rollback(); Serial.println("Mokto : nouveau programme valide."); } }

void envoyerImage() {                        // vignette en BMP
  int v = web.arg("v").toInt();
  if (v < 0 || v >= pack->nb) { web.send(404, "text/plain", "?"); return; }
  const int P = N / 2;
  uint8_t e[66] = { 'B', 'M' };
  auto u32 = [&](int o, uint32_t n) { memcpy(e + o, &n, 4); };
  u32(2, 66 + P * P * 2); u32(10, 66); u32(14, 40); u32(18, P); u32(22, (uint32_t)-P); e[26] = 1; e[28] = 16;
  u32(30, 3); u32(34, P * P * 2); u32(54, 0xF800); u32(58, 0x07E0); u32(62, 0x001F);
  web.sendHeader("Cache-Control", "no-store");
  web.setContentLength(66 + P * P * 2);
  web.send(200, "image/bmp", "");
  web.client().write(e, 66);
  static Moteur pose; static uint32_t l[N]; static uint16_t s[P * 8];      // un second moteur, pour ne pas toucher a l'animation
  const float q[8] = { .05f, .1f, 0, 8, 6, 1, .55f, 0 };
  memcpy(pose.p, q, sizeof q); pose.humeur = CONTENT; pose.cercle = cercles[v]; pose.preparer(VISAGE(v));
  for (int y = 0, n = 0; y < P; y++) {
    pose.ligne(VISAGE(v), y * 2, 0, N, l);
    for (int x = 0; x < P; x++) s[n++] = __builtin_bswap16(c565(l[x * 2], TRAME[y & 3][x & 3]));
    if (n == P * 8) { web.client().write((const uint8_t *)s, n * 2); n = 0; }
  }
}

void setup() {
  Serial.setTxBufferSize(4096); Serial.begin(115200);
#if ARDUINO_USB_CDC_ON_BOOT
  Serial.setTxTimeoutMs(20);                 // cable debranche ou port ferme : on n'attend pas
#endif
  commencerEssai();
  ouvrirMemoire();                           // avant les visages : elle dit quelle moitie lire
  if (ouvrirVisages()) { const int m = choisirMoitie(); moitie = chargerPack(m) ? m : chargerPack(1 - m) ? 1 - m : -1; } else moitie = -1;
  if (moitie >= 0 && !erreurMemoire && prefs.getUChar("moitie", 0) != moitie) prefs.putUChar("moitie", moitie);
  if (moitie < 0 && aLessai) esp_ota_mark_app_invalid_rollback_and_reboot();      // il ne sait pas lire les visages : retour a l'ancien
  if (moitie < 0) { while (true) { Serial.println("Mokto : aucun visage, reflashe depuis le site."); delay(2000); } }
  if (pack->bl != 255) { pinMode(pack->bl, OUTPUT); digitalWrite(pack->bl, HIGH); }
  lireEcrans(); tft.regler(*pack, duo); tft.init(); lireRotation(); tft.setRotation(rotation); tft.setColorDepth(16);
  choisirNom(); lireSecret("jeton", jeton); lireSecret("cle", cleApi);
  uint32_t bout = pack->humeurs && pack->humeurs < taillePack ? pack->humeurs : taillePack; empreinte = esp_rom_crc32_le(0, (const uint8_t *)pack, bout);
  logo(); ecrire(nom, 208); delay(1200);
  for (int i = 0; i < pack->nb; i++) lireCercle(i); lireFond(); mesurerCoins();
  actuel = prefs.getInt("visage", 0); if (actuel < 0 || actuel >= pack->nb) actuel = 0;
  String hu = prefs.getString("humeur", "auto"); int nh = trouverHumeur(hu.c_str()); if (hu != "auto" && nh >= 0) { autoHumeur = false; moteur.humeur = nh; }

  if (aLessai) { moteur.animer(millis()); afficher(VISAGE(actuel), actuel); }      // un visage dessine en entier, avant de valider

  bool ok = false;
#if CONFIG_IDF_TARGET_ESP32C3
  const bool petit = true;                   // antenne des SuperMini : a pleine puissance, beaucoup n'arrivent pas a se connecter
#else
  const bool petit = false;
#endif
  if (pack->ssid[0]) {
    WiFi.mode(WIFI_STA); WiFi.setHostname(hote); WiFi.begin(pack->ssid, pack->mdp); if (petit) WiFi.setTxPower(WIFI_POWER_8_5dBm);
    uint32_t d = millis();
    while (!(ok = WiFi.status() == WL_CONNECTED) && millis() - d < 15000) { moteur.animer(millis()); afficher(VISAGE(actuel), actuel); delay(5); }
  }
  if (!ok) { WiFi.mode(WIFI_AP); choisirMotWifi(); snprintf(reseau, sizeof reseau, "Mokto-%s", nom); WiFi.softAP(reseau, motWifi); if (petit) WiFi.setTxPower(WIFI_POWER_8_5dBm); }
  String ip = (ok ? WiFi.localIP() : WiFi.softAPIP()).toString();
  Serial.printf("%s.local %s\n", hote, ip.c_str());
  if (ok) { logo(); ecrire(nom, 206); ecrire(ip.c_str(), 226); delay(2500); }      // l'adresse a taper, le temps de la lire
  if (MDNS.begin(hote)) { MDNS.setInstanceName(hote); MDNS.addService("mokto", "tcp", 80); MDNS.addService("http", "tcp", 80); }
  // La porte protege toute route ajoutee ici ; les exceptions sont dans controles.h. Une route qui recoit un contenu brut passe par garde<...>.
  web.addMiddleware(porte); web.on("/code", HTTP_POST, recevoirCode); web.on("/inviter", HTTP_POST, inviter);
  web.on("/", [] { visite = true; web.sendHeader("Cache-Control", "no-store"); web.sendHeader("X-Frame-Options", "DENY"); web.sendHeader("Content-Security-Policy", "frame-ancestors 'none'"); web.send_P(200, "text/html; charset=utf-8", PAGE); });
  web.on("/moteur.js", [] { web.sendHeader("Content-Encoding", "gzip"); web.sendHeader("Cache-Control", "max-age=31536000, immutable"); web.send_P(200, "text/javascript", (PGM_P)MOTEUR_JS, sizeof MOTEUR_JS); });
  web.on("/etat", envoyerEtat); web.on("/set", regler); web.on("/img", envoyerImage); web.on("/dessin", envoyerDessin); web.on("/humeurs", envoyerHumeurs); web.on("/voisins", envoyerVoisins);
  web.on("/envoi", HTTP_POST, finEnvoi, garde<recevoir>);
  web.on("/firmware", HTTP_POST, finProgramme, garde<recevoirProgramme>);
  const char *entetes[] = { "X-Mokto-Code", "X-Mokto-Crc", "X-Mokto-Taille", "X-Mokto-Sha256", "Content-Type", "Host", "Origin", "Cookie", "X-Mokto-Cle" }; web.collectHeaders(entetes, 9);
  web.begin(); pretDepuis = millis();
  if (!ok) lancerCode(1);
}

void loop() {
  web.handleClient(); chercherVoisins(); ecouterUsb(); finirEssai();
  uint32_t m = millis();
  if (redemarrage && (int32_t)(m - redemarrage) > 0) ESP.restart();
  if (gererAcces() || gererCode()) { if (fete.active) fete.lancer(m); delay(5); return; }      // un code occupe l'ecran : la fete attend son tour
  if (autoHumeur && (int32_t)(m - prochHumeur) > 0) {
    int total = 0; for (int i = 0; i < moteur.nbFiches; i++) total += moteur.fiches[i].poids;      // chaque fiche dit ses chances et sa duree
    int r = total ? esp_random() % total : 0, i = 0; while (i < moteur.nbFiches - 1 && (r -= moteur.fiches[i].poids) >= 0) i++;
    moteur.humeur = i; const Humeur &f = moteur.fiche();
    prochHumeur = m + max(5, (int)f.duree) * 100 + (f.alea ? esp_random() % (f.alea * 100) : 0);
  }
  uint32_t u = micros();
  moteur.animer(m); afficher(VISAGE(actuel), actuel);
  u = micros() - u; dureeRendu += u; renduMax = max(renduMax, u); images++;
  if (m - debutMesure >= (periodeUsb ? periodeUsb : 2000)) {
    ips = images * 1000.0f / (m - debutMesure); msImage = dureeRendu / 1000.0f / images; msMax = renduMax / 1000.0f;
    images = dureeRendu = renduMax = 0; debutMesure = m; if (periodeUsb) mesureUsb();
  }
  const uint32_t d = millis() - m; delay(d < 16 ? 16 - d : 1);      // 60 images par seconde au plus : quand rien ne bouge, la puce se repose
}

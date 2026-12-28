// Ce que la carte accepte : quel programme, quel appareil, quel code. Rien d'Arduino ici, pour l'essayer sur un ordinateur (outils/essais.cpp).
#pragma once
#include <stdint.h>
#include <stdio.h>
#include <string.h>
#include <strings.h>

// ---- programme recu par le wifi ----
// La marque des programmes Mokto, a une place fixe : la carte et le site la lisent avant d'installer quoi que ce soit.
struct Marque { char magie[16], cible[12]; uint32_t format; };
static const char MAGIE[16] = "MOKTO-PROGRAMME"; static const int PLACE_MARQUE = 288;      // apres l'en-tete (32 octets) et la fiche d'Espressif (256)
static inline const char *mauvaisProgramme(const uint8_t *a, const char *cible, uint16_t puce) {      // a : les 4 premiers Ko ; nullptr s'il est bon
  uint16_t p; memcpy(&p, a + 12, 2); Marque m; memcpy(&m, a + PLACE_MARQUE, sizeof m);
  if (a[0] != 0xE9 || memcmp(m.magie, MAGIE, sizeof MAGIE)) return "ce n'est pas un programme Mokto pour le wifi";
  if (p != puce || strncmp(m.cible, cible, sizeof m.cible)) return "ce programme est pour une autre puce";
  return nullptr;
}

// ---- qui a le droit ----
static inline bool memeSecret(const char *recu, const char *secret, int n) {      // en temps constant, pour un secret de n signes ; un secret vide n'ouvre jamais
  uint8_t d = !secret[0]; bool fini = false;
  for (int i = 0; i <= n; i++) { const char c = fini ? 0 : recu[i]; fini |= !c; d |= (uint8_t)c ^ (uint8_t)(i < n ? secret[i] : 0); }
  return !d;
}
static const int SECRET = 32;                // jeton des appareils et cle d'API : 128 bits, en hexadecimal
static inline bool jetonDans(const char *cookie, const char *jeton) {      // cookie : "autre=1; mokto=..."
  bool ok = false;
  for (const char *p = cookie; p; p = strchr(p, ';')) {
    while (*p == ';' || *p == ' ') p++;
    if (strncmp(p, "mokto=", 6)) continue;
    char v[SECRET + 2] = ""; for (int i = 0; i <= SECRET && p[6 + i] && p[6 + i] != ';'; i++) v[i] = p[6 + i];
    ok |= memeSecret(v, jeton, SECRET);
  }
  return ok;
}
// Toute route demande une autorisation. Seules celles-ci font exception : une route ajoutee plus tard est protegee d'office.
enum Acces { PROTEGE, PUBLIC, AVEC_CODE, APPAREIL };      // AVEC_CODE : la route verifie elle-meme X-Mokto-Code ; APPAREIL : la cle d'API ne suffit pas
static const struct { const char *chemin; Acces acces; } EXCEPTIONS[] = { { "/", PUBLIC }, { "/moteur.js", PUBLIC }, { "/etat", PUBLIC }, { "/code", PUBLIC }, { "/envoi", AVEC_CODE }, { "/firmware", APPAREIL }, { "/inviter", APPAREIL } };
static inline Acces accesDe(const char *chemin) { for (auto &e : EXCEPTIONS) if (!strcmp(e.chemin, chemin)) return e.acces; return PROTEGE; }

struct Demande { const char *chemin, *hote, *origine, *cookie, *cle; bool lecture; };      // lecture : GET, tout le reste change quelque chose
struct Gardien { const char *hote, *ip, *jeton, *cle; bool sonWifi; };                      // sonWifi : le wifi cree par la carte, deja protege par son mot de passe
struct Refus { int code; const char *erreur; };                                             // code 0 : accepte

static inline bool hoteConnu(const char *h, const Gardien &g) {      // sinon un site peut faire passer son propre nom pour la carte (DNS rebinding)
  char n[64]; if (strlen(h) >= sizeof n) return false; strcpy(n, h);
  const size_t l = strlen(n); if (l > 3 && !strcmp(n + l - 3, ":80")) n[l - 3] = 0;
  const size_t k = strlen(g.hote);
  return !strcmp(n, g.ip) || (!strncasecmp(n, g.hote, k) && (!n[k] || !strcasecmp(n + k, ".local")));
}
static inline bool autorise(const Demande &d, const Gardien &g, bool cleAdmise = true) { return g.sonWifi || jetonDans(d.cookie, g.jeton) || (cleAdmise && memeSecret(d.cle, g.cle, SECRET)); }
static inline Refus refuser(const Demande &d, const Gardien &g) {
  if (!hoteConnu(d.hote, g)) return { 421, "adresse inconnue" };
  if (d.origine[0] && (strncasecmp(d.origine, "http://", 7) || strcasecmp(d.origine + 7, d.hote))) return { 403, "appel depuis un autre site" };
  const Acces a = accesDe(d.chemin); const bool parCle = memeSecret(d.cle, g.cle, SECRET);
  if ((a == PROTEGE || a == APPAREIL) && !autorise(d, g, a != APPAREIL)) return { 401, a == APPAREIL ? "il faut un appareil autorise : ouvre la page du Mokto" : "autorisation demandee : ouvre la page du Mokto, ou envoie en POST la cle d'API (commande cle par USB) dans l'en-tete X-Mokto-Cle" };
  if (!d.lecture && !d.origine[0] && a != AVEC_CODE && !(parCle && a != APPAREIL)) return { 403, "en-tete Origin absent : utilise la cle d'API" };      // un navigateur l'envoie toujours
  return { 0, nullptr };
}

// ---- code a six chiffres, montre par l'ecran ----
struct CodeAcces {
  static const uint32_t DUREE = 90000, ATTENTE = 300000; static const int ESSAIS = 5;
  char chiffres[7] = ""; uint32_t debut = 0; int essais = 0; bool bloque = false;      // debut : du code, ou de l'attente. Les essais comptent d'un code a l'autre.
  void passer(uint32_t t) { if (bloque && t - debut >= ATTENTE) { bloque = false; essais = 0; } if (chiffres[0] && t - debut >= DUREE) chiffres[0] = 0; }
  uint32_t reste(uint32_t t) const { return bloque ? ATTENTE - (t - debut) : chiffres[0] ? DUREE - (t - debut) : 0; }
  bool demander(uint32_t t, uint32_t hasard) {      // un code deja a l'ecran reste le meme ; false : il faut attendre
    passer(t); if (bloque) return false; if (!chiffres[0]) { snprintf(chiffres, sizeof chiffres, "%06u", (unsigned)(hasard % 1000000)); debut = t; } return true;
  }
  void debloquer() { if (bloque) { bloque = false; essais = 0; } }      // un appareil deja autorise n'attend pas
  enum Avis { BON, MAUVAIS, PERIME, ATTENDRE };
  Avis essayer(uint32_t t, const char *recu) {
    passer(t); if (bloque) return ATTENDRE; if (!chiffres[0]) return PERIME;
    if (memeSecret(recu, chiffres, 6)) { chiffres[0] = 0; essais = 0; return BON; }
    if (++essais < ESSAIS) return MAUVAIS; chiffres[0] = 0; bloque = true; debut = t; return ATTENDRE;
  }
};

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

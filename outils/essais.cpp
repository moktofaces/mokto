// Essais de controles.h sur un ordinateur, lances par outils/essais.mjs avec les programmes des quatre puces.
#include "../sources-firmware/controles.h"
#include <vector>
static int rates = 0;
#define VOIR(quoi, ok) do { if (!(ok)) { printf("- carte : %s\n", quoi); rates++; } } while (0)

int main(int n, char **a) {
  static const struct { const char *nom; uint16_t puce; } P[] = { { "esp32", 0 }, { "esp32c3", 5 }, { "esp32c6", 13 }, { "esp32s3", 9 } };
  for (int i = 1; i < n && i <= 4; i++) {      // les programmes, dans cet ordre : chacun n'est accepte que par sa puce
    std::vector<uint8_t> t(4096); FILE *f = fopen(a[i], "rb"); if (!f) return 2;
    fseek(f, 0x10000, SEEK_SET); if (fread(t.data(), 1, 4096, f) != 4096) return 2;
    for (int j = 0; j < 4; j++) VOIR(P[i - 1].nom, !mauvaisProgramme(t.data(), P[j].nom, P[j].puce) == (j == i - 1));
    fseek(f, 0, SEEK_SET); if (fread(t.data(), 1, 4096, f) != 4096) return 2; fclose(f);
    VOIR("l'image complete est refusee", mauvaisProgramme(t.data(), P[i - 1].nom, P[i - 1].puce));
  }
  return rates ? 1 : 0;
}

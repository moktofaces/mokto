// La fete : des confettis par-dessus le visage, tires des deux bas de l'ecran. Leur place ne depend que du temps ecoule :
// une image en retard ne ralentit rien, et a la fin tous sont sortis de l'ecran. Aucune memoire allouee, que des entiers.
#pragma once
#include <stdint.h>
struct Fete {
  static const int NB = 26, N = 240, DUREE = 2600; static const int COTE = 16;      // COTE : largeur d'une case a redessiner
  struct Confetti { int16_t x, y, l, h, pente; uint32_t k; bool la; } c[NB];
  uint32_t debut = 0; bool active = false; uint16_t avant[N / 8] = {}, cases[N / 8] = {};      // un bit par case de 16 pixels, une ligne par bande de 8
  static uint32_t hasard(uint32_t i) { i = (i + 1) * 2654435761u; i ^= i >> 15; i *= 2246822519u; return i ^ i >> 13; }
  void lancer(uint32_t t) { debut = t; active = true; }      // relancee en route : avant garde les confettis a effacer
  // place chaque confetti et dit quelles cases redessiner : celles d'avant et celles de maintenant. Faux quand c'est fini (cette image efface les derniers)
  void preparer(uint32_t t) {
    static const uint32_t K[] = { 0xffcf33, 0xff5470, 0x3ddc97, 0x38b6ff, 0xffffff, 0xb07cff };
    static const int8_t SIN[16] = { 0, 49, 90, 117, 127, 117, 90, 49, 0, -49, -90, -117, -127, -117, -90, -49 };
    const int e = t - debut; uint16_t la[N / 8] = {};
    for (int i = 0; i < NB; i++) {
      const uint32_t r = hasard(i), q = hasard(i + 100); const int a = e - (int)(r % 500), g = i & 1; Confetti &f = c[i]; f.la = false; if (a < 0 || e >= DUREE) continue;
      const int vx = 25 + (r >> 9) % 130, vy = 300 + (r >> 17) % 150;      // pixels par seconde ; pesanteur 430
      const int x = (g ? N + 4 : -4) + (g ? -vx : vx) * a / 1000, y = N - 30 - vy * a / 1000 + 215 * (a * a / 1000) / 1000;
      const int p = (a * (int)(6 + q % 7) / 400 + (q >> 8)) & 15, s = SIN[p], w = SIN[(p + 4) & 15];      // il tourne sur lui-meme
      f.l = 4 + (s < 0 ? -s : s) * 12 / 127; f.h = 9 + (q >> 12) % 4; f.pente = w / 2; f.k = K[(q >> 16) % 6]; f.x = x; f.y = y;
      const int d = (f.h * 64) / 128 + 1, x0 = x - f.l / 2 - d, x1 = x + f.l / 2 + d + 1, y0 = y - f.h / 2, y1 = y0 + f.h;
      if (x1 <= 0 || x0 >= N || y1 <= 0 || y0 >= N) continue;
      f.la = true;
      const int k0 = (x0 < 0 ? 0 : x0) / COTE, k1 = (x1 > N ? N - 1 : x1 - 1) / COTE; const uint16_t m = (uint16_t)((2u << k1) - (1u << k0));
      for (int b = (y0 < 0 ? 0 : y0) >> 3; b <= ((y1 > N ? N : y1) - 1) >> 3; b++) la[b] |= m;
    }
    for (int b = 0; b < N / 8; b++) { cases[b] = la[b] | avant[b]; avant[b] = la[b]; }
    if (e >= DUREE) active = false;
  }
  void ligne(int y, int x0, int x1, uint32_t *s) const {      // par-dessus une ligne deja dessinee, s[0] etant la colonne x0
    for (const Confetti &f : c) {
      const int dy = y - (f.y - f.h / 2); if (!f.la || dy < 0 || dy >= f.h) continue;
      int a = f.x - f.l / 2 + (dy - f.h / 2) * f.pente / 64, b = a + f.l; if (a < x0) a = x0; if (b > x1) b = x1;
      for (; a < b; a++) s[a - x0] = f.k;
    }
  }
};

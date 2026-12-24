// Un visage Mokto sur ecran GC9A01, avec LovyanGFX. Broches : ESP32-C3 SuperMini.
#include <LovyanGFX.hpp>
#include <MoktoFaces.h>
#include "visage.h"

class Ecran : public lgfx::LGFX_Device {
  lgfx::Panel_GC9A01 panel; lgfx::Bus_SPI bus;
public:
  Ecran() {
    auto b = bus.config(); b.spi_host = SPI2_HOST; b.freq_write = 40000000;
    b.pin_sclk = 4; b.pin_mosi = 6; b.pin_miso = -1; b.pin_dc = 3; bus.config(b); panel.setBus(&bus);
    auto p = panel.config(); p.pin_cs = 7; p.pin_rst = 10; p.panel_width = 240; p.panel_height = 240; p.invert = true; panel.config(p); setPanel(&panel);
  }
};
Ecran tft;
Moteur moteur;
const Visage &v = *(const Visage *)visage;

void setup() { tft.init(); tft.setColorDepth(16); }

void loop() {
  static uint32_t ligne[240]; static lgfx::rgb888_t couleurs[240];
  moteur.humeur = millis() / 4000 % NB_HUMEURS;        // change d'humeur toutes les 4 secondes
  moteur.animer(millis());
  moteur.preparer(v);
  tft.startWrite(); tft.setAddrWindow(0, 0, 240, 240);
  for (int y = 0; y < 240; y++) {
    moteur.ligne(v, y, 0, 240, ligne);
    for (int x = 0; x < 240; x++) couleurs[x] = lgfx::rgb888_t(ligne[x] >> 16, ligne[x] >> 8 & 255, ligne[x] & 255);
    tft.writePixels(couleurs, 240);
  }
  tft.endWrite();
}

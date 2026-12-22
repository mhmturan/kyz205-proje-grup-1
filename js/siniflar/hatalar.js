/* AURUM — hatalar.js : rezervasyon katmanının özel hata sınıfları */
(function (kok) {
  'use strict';

  class RezervasyonHatasi extends Error {
    constructor(mesaj) {
      super(mesaj);
      this.name = this.constructor.name;
    }
  }

  /* alan: hatalı form alanının adı (arayüz o alanı işaretler) */
  class GecersizBilgiHatasi extends RezervasyonHatasi {
    constructor(mesaj, alan) {
      super(mesaj);
      this.alan = alan || null;
    }
  }

  class MusaitDegilHatasi extends RezervasyonHatasi {}
  class BulunamadiHatasi extends RezervasyonHatasi {}
  class YetkiHatasi extends RezervasyonHatasi {}

  Object.assign(kok.OTEL = kok.OTEL || {}, {
    RezervasyonHatasi, GecersizBilgiHatasi, MusaitDegilHatasi, BulunamadiHatasi, YetkiHatasi
  });
})(globalThis);

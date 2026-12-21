/* AURUM — konaklama.js : Konaklama (soyut) → Suit, Villa */
(function (kok) {
  'use strict';

  class Konaklama {
    #id; #ad; #m2; #kapasite; #fiyat; #indirim;

    constructor({ id, ad, m2, kapasite, fiyat, indirim }) {
      if (new.target === Konaklama) throw new TypeError('Konaklama soyut bir sınıftır.');
      this.#id = id;
      this.#ad = ad;
      this.#m2 = m2;
      this.#kapasite = kapasite;
      this.#fiyat = fiyat;
      this.#indirim = indirim;
    }

    get id() { return this.#id; }
    get ad() { return this.#ad; }
    get m2() { return this.#m2; }
    get kapasite() { return this.#kapasite; }
    get listeFiyati() { return this.#fiyat; }

    /* İndirimli gecelik fiyat — 50 TL'ye yuvarlanır */
    gecelikFiyat() {
      return Math.round(this.#fiyat * (100 - this.#indirim) / 100 / 50) * 50;
    }

    kapasiteUygunMu(kisi) { return kisi >= 1 && kisi <= this.#kapasite; }

    /* Alt sınıflar kendi tanıtım satırını yazar */
    tanitim() { throw new Error('tanitim() alt sınıfta yazılmalı.'); }

    /* Katalog kaydından doğru alt sınıfı üretir */
    static olustur(kayit) {
      return kayit.tur === 'villa' ? new Villa(kayit) : new Suit(kayit);
    }
  }

  class Suit extends Konaklama {
    tanitim() { return 'Süit · ' + this.m2 + ' m² · en fazla ' + this.kapasite + ' kişi'; }
  }

  class Villa extends Konaklama {
    tanitim() { return 'Bağımsız villa · ' + this.m2 + ' m² · en fazla ' + this.kapasite + ' kişi'; }
  }

  Object.assign(kok.OTEL, { Konaklama, Suit, Villa });
})(globalThis);

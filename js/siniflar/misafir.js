/* AURUM — misafir.js : rezervasyonu yapan kişi ve iletişim bilgileri */
(function (kok) {
  'use strict';
  const { GecersizBilgiHatasi } = kok.OTEL;

  function zorunlu(deger, etiket, alan) {
    const temiz = typeof deger === 'string' ? deger.trim() : '';
    if (!temiz) throw new GecersizBilgiHatasi(etiket + ' boş bırakılamaz.', alan);
    if (temiz.length > 200) throw new GecersizBilgiHatasi(etiket + ' çok uzun.', alan);
    /* PostgreSQL metinde NUL karakteri saklayamaz */
    if (temiz.includes('\u0000')) throw new GecersizBilgiHatasi(etiket + ' geçersiz karakter içeriyor.', alan);
    return temiz;
  }

  class Misafir {
    #ad; #soyad; #eposta; #telefon;

    constructor({ ad, soyad, eposta, telefon }) {
      this.#ad = zorunlu(ad, 'Ad', 'ad');
      this.#soyad = zorunlu(soyad, 'Soyad', 'soyad');
      this.#eposta = Misafir.epostaDenetle(eposta);
      this.#telefon = zorunlu(telefon, 'Telefon', 'telefon');

      const rakam = this.#telefon.replace(/\D/g, '').length;
      if (!/^\+?[\d\s()-]+$/.test(this.#telefon) || rakam < 10 || rakam > 15) {
        throw new GecersizBilgiHatasi('Geçerli bir telefon numarası girin.', 'telefon');
      }
    }

    get eposta() { return this.#eposta; }
    get telefon() { return this.#telefon; }
    tamAd() { return this.#ad + ' ' + this.#soyad; }

    static epostaDuzelt(eposta) { return typeof eposta === 'string' ? eposta.trim().toLowerCase() : ''; }

    static epostaDenetle(eposta) {
      const temiz = zorunlu(Misafir.epostaDuzelt(eposta), 'E-posta', 'eposta');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(temiz)) {
        throw new GecersizBilgiHatasi('Geçerli bir e-posta adresi girin.', 'eposta');
      }
      return temiz;
    }

    toJSON() {
      return { ad: this.#ad, soyad: this.#soyad, eposta: this.#eposta, telefon: this.#telefon };
    }
  }

  kok.OTEL.Misafir = Misafir;
})(globalThis);

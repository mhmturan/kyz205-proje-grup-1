/* AURUM — tarih-araligi.js : giriş–çıkış aralığı (YYYY-AA-GG) */
(function (kok) {
  'use strict';
  const { GecersizBilgiHatasi } = kok.OTEL;
  const GUN = 86400000;
  const EN_FAZLA_GECE = 30;
  const EN_FAZLA_ILERI_GUN = 365;

  /* Gün numarası UTC üzerinden hesaplanır; yaz saati geçişi geceyi kaydırmaz */
  function gunNo(iso) {
    const ms = typeof iso === 'string' && /^2\d{3}-\d{2}-\d{2}$/.test(iso) ? Date.parse(iso + 'T00:00:00Z') : NaN;
    /* 2027-02-30 gibi olmayan günler de reddedilir */
    if (Number.isNaN(ms) || new Date(ms).toISOString().slice(0, 10) !== iso) {
      throw new GecersizBilgiHatasi('Geçerli bir tarih seçin.', 'tarih');
    }
    return ms / GUN;
  }

  class TarihAraligi {
    #giris; #cikis;

    constructor(giris, cikis) {
      if (gunNo(cikis) <= gunNo(giris)) {
        throw new GecersizBilgiHatasi('Çıkış tarihi, giriş tarihinden sonra olmalı.', 'tarih');
      }
      this.#giris = giris;
      this.#cikis = cikis;
    }

    get giris() { return this.#giris; }
    get cikis() { return this.#cikis; }
    get gece() { return gunNo(this.#cikis) - gunNo(this.#giris); }

    /* Çıkış günü yeni misafir girebilir: uç uca aralıklar çakışmaz */
    cakisiyorMu(diger) {
      return this.#giris < diger.cikis && diger.giris < this.#cikis;
    }

    /* Verilen günden girişe kaç gün var (geçmişse negatif) */
    giriseKalanGun(bugun) { return gunNo(this.#giris) - gunNo(bugun); }

    /* Bu tarihlere rezervasyon yapılamıyorsa nedeni, yapılabiliyorsa '' */
    rezervasyonEngeli(bugun) {
      const kalan = this.giriseKalanGun(bugun);
      if (kalan < 0) return 'Giriş tarihi geçmişte olamaz.';
      if (kalan > EN_FAZLA_ILERI_GUN) return 'En fazla 1 yıl sonrasına rezervasyon yapılabilir.';
      if (this.gece > EN_FAZLA_GECE) return 'Çevrimiçi en fazla ' + EN_FAZLA_GECE + ' gece rezervasyon yapılabilir.';
      return '';
    }

    /* Adres satırı gibi güvenilmeyen kaynaktan okur: geçersizse hata yerine null */
    static oku(giris, cikis) {
      try { return new TarihAraligi(giris, cikis); } catch (e) { return null; }
    }

    /* Otelin bulunduğu yerin tarihi; sunucu UTC'de çalışsa da kaymaz */
    static bugun() {
      return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul',
        year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    }
  }

  kok.OTEL.TarihAraligi = TarihAraligi;
})(globalThis);

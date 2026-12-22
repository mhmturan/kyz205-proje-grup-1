/* AURUM — rezervasyon.js : tek bir rezervasyon kaydı */
(function (kok) {
  'use strict';
  const { GecersizBilgiHatasi, RezervasyonHatasi, TarihAraligi, Misafir } = kok.OTEL;

  const DURUM = Object.freeze({ ONAYLI: 'onayli', IPTAL: 'iptal' });
  const UCRETSIZ_IPTAL_GUNU = 7;

  class Rezervasyon {
    #durum;

    /* Fiyatlar kayda kopyalanır: katalog sonradan değişse de tutar sabit kalır */
    constructor({ kod, konaklamaId, konaklamaAdi, listeFiyati, gecelikFiyat,
                  misafir, aralik, yetiskin, cocukYaslari = [], durum = DURUM.ONAYLI }) {
      if (!Number.isInteger(yetiskin) || yetiskin < 1) {
        throw new GecersizBilgiHatasi('En az 1 yetişkin gerekli.', 'yetiskin');
      }
      if (!Array.isArray(cocukYaslari) || !cocukYaslari.every((y) => Number.isInteger(y) && y >= 0 && y <= 17)) {
        throw new GecersizBilgiHatasi('Lütfen her çocuk için yaş seçin.', 'yaslar');
      }
      this.kod = kod;
      this.konaklamaId = konaklamaId;
      this.konaklamaAdi = konaklamaAdi;
      this.listeFiyati = listeFiyati;
      this.gecelikFiyat = gecelikFiyat;
      this.misafir = misafir;
      this.aralik = aralik;
      this.yetiskin = yetiskin;
      this.cocukYaslari = cocukYaslari.slice();
      this.#durum = durum;
      Object.freeze(this);            /* Durum yalnızca iptal metotlarıyla değişir */
    }

    get aktifMi() { return this.#durum === DURUM.ONAYLI; }
    get kisiSayisi() { return this.yetiskin + this.cocukYaslari.length; }

    toplam() { return this.gecelikFiyat * this.aralik.gece; }
    kazanc() { return (this.listeFiyati - this.gecelikFiyat) * this.aralik.gece; }

    iptalEdilebilirMi(bugun) {
      return this.aktifMi && this.aralik.giriseKalanGun(bugun) >= UCRETSIZ_IPTAL_GUNU;
    }

    iptalEt(bugun) {
      if (!this.aktifMi) throw new RezervasyonHatasi('Bu rezervasyon zaten iptal edilmiş.');
      if (!this.iptalEdilebilirMi(bugun)) {
        throw new RezervasyonHatasi('Girişe ' + UCRETSIZ_IPTAL_GUNU +
          ' günden az kaldığı için çevrimiçi iptal yapılamaz.');
      }
      this.#durum = DURUM.IPTAL;
    }

    /* Otel 7 gün kuralına bağlı değildir ama biten konaklamayı iptal edemez */
    yoneticiIptalEt(bugun) {
      if (!this.aktifMi) throw new RezervasyonHatasi('Bu rezervasyon zaten iptal edilmiş.');
      if (this.aralik.cikis <= bugun) throw new RezervasyonHatasi('Tamamlanmış konaklama iptal edilemez.');
      this.#durum = DURUM.IPTAL;
    }

    toJSON() {
      return {
        kod: this.kod, konaklamaId: this.konaklamaId, konaklamaAdi: this.konaklamaAdi,
        listeFiyati: this.listeFiyati, gecelikFiyat: this.gecelikFiyat,
        misafir: this.misafir.toJSON(),
        giris: this.aralik.giris, cikis: this.aralik.cikis,
        yetiskin: this.yetiskin, cocukYaslari: this.cocukYaslari.slice(), durum: this.#durum
      };
    }

    static jsondan(k) {
      return new Rezervasyon({
        ...k, misafir: new Misafir(k.misafir), aralik: new TarihAraligi(k.giris, k.cikis)
      });
    }
  }

  kok.OTEL.Rezervasyon = Rezervasyon;
})(globalThis);

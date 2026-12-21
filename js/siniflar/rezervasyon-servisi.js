/* AURUM — rezervasyon-servisi.js : müsaitlik, rezervasyon oluşturma ve iptal
   Sunucuda çalışır; tarayıcı bu servise api-istemcisi.js ile ulaşır. */
(function (kok) {
  'use strict';
  const { GecersizBilgiHatasi, BulunamadiHatasi, Konaklama, Misafir, Rezervasyon, TarihAraligi } = kok.OTEL;

  const HARFLER = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   /* 32 karakter; karışan I/O/0/1 yok */
  const EN_FAZLA_GECE = 30;

  class RezervasyonServisi {
    #katalog; #depo; #bugun;

    constructor(kayitlar, depo, bugun = TarihAraligi.bugun) {
      this.#katalog = new Map(kayitlar.map((k) => [k.id, Konaklama.olustur(k)]));
      this.#depo = depo;
      this.#bugun = bugun;
    }

    async doluIdler(giris, cikis) { return this.#depo.doluIdler(new TarihAraligi(giris, cikis)); }

    async olustur({ konaklamaId, giris, cikis, yetiskin, cocukYaslari = [], misafir }) {
      const konaklama = this.#katalog.get(konaklamaId);
      if (!konaklama) throw new BulunamadiHatasi('Seçilen süit bulunamadı.');

      const aralik = new TarihAraligi(giris, cikis);
      if (aralik.giriseKalanGun(this.#bugun()) < 0) {
        throw new GecersizBilgiHatasi('Giriş tarihi geçmişte olamaz.', 'tarih');
      }
      if (aralik.gece > EN_FAZLA_GECE) {
        throw new GecersizBilgiHatasi('Çevrimiçi en fazla ' + EN_FAZLA_GECE + ' gece rezervasyon yapılabilir.', 'tarih');
      }

      const yeni = new Rezervasyon({
        kod: RezervasyonServisi.#kodUret(),
        konaklamaId, konaklamaAdi: konaklama.ad,
        listeFiyati: konaklama.listeFiyati, gecelikFiyat: konaklama.gecelikFiyat(),
        misafir: new Misafir(misafir || {}), aralik, yetiskin, cocukYaslari
      });
      if (!konaklama.kapasiteUygunMu(yeni.kisiSayisi)) {
        throw new GecersizBilgiHatasi(konaklama.ad + ' en fazla ' + konaklama.kapasite +
          ' kişi ağırlar.', 'yetiskin');
      }
      await this.#depo.ekle(yeni);
      return yeni;
    }

    /* Kod tek başına yetmez: e-posta da eşleşmeli. Hangisinin yanlış
       olduğu söylenmez ki başkasının kaydı yoklanamasın. */
    async sorgula(kod, eposta) {
      const r = await this.#depo.bul(String(kod || '').trim().toUpperCase());
      if (!r || r.misafir.eposta !== Misafir.epostaDuzelt(eposta)) {
        throw new BulunamadiHatasi('Bu kod ve e-posta ile eşleşen rezervasyon bulunamadı.');
      }
      return r;
    }

    async iptalEt(kod, eposta) {
      const r = await this.sorgula(kod, eposta);
      r.iptalEt(this.#bugun());
      await this.#depo.iptalKaydet(r.kod);
      return r;
    }

    static #kodUret() {
      const bayt = kok.crypto.getRandomValues(new Uint8Array(8));
      return 'AUR-' + Array.from(bayt, (b) => HARFLER[b % 32]).join('');
    }
  }

  kok.OTEL.RezervasyonServisi = RezervasyonServisi;
})(globalThis);

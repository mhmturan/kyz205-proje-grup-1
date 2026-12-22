/* AURUM — rezervasyon-servisi.js : müsaitlik, rezervasyon oluşturma ve iptal
   Sunucuda çalışır; tarayıcı bu servise api-istemcisi.js ile ulaşır. */
(function (kok) {
  'use strict';
  const { GecersizBilgiHatasi, BulunamadiHatasi, Konaklama, Misafir, Rezervasyon, TarihAraligi } = kok.OTEL;

  const HARFLER = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   /* 32 karakter; karışan I/O/0/1 yok */
  const KOD_DESENI = /^AUR-[A-HJ-NP-Z2-9]{8}$/;

  class RezervasyonServisi {
    #katalog; #depo; #bugun;

    constructor(kayitlar, depo, bugun = TarihAraligi.bugun) {
      this.#katalog = new Map(kayitlar.map((k) => [k.id, Konaklama.olustur(k)]));
      this.#depo = depo;
      this.#bugun = bugun;
    }

    async doluIdler(giris, cikis) { return this.#depo.doluIdler(new TarihAraligi(giris, cikis)); }

    async olustur({ konaklamaId, giris, cikis, yetiskin, cocukYaslari = [], misafir }, uyeEposta = null) {
      const konaklama = this.#katalog.get(konaklamaId);
      if (!konaklama) throw new BulunamadiHatasi('Seçilen süit bulunamadı.');

      const aralik = new TarihAraligi(giris, cikis);
      const engel = aralik.rezervasyonEngeli(this.#bugun());
      if (engel) throw new GecersizBilgiHatasi(engel, 'tarih');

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
      await this.#depo.ekle(yeni, uyeEposta);
      return yeni;
    }

    /* Kod tek başına yetmez: e-posta da eşleşmeli. Hangisinin yanlış
       olduğu söylenmez ki başkasının kaydı yoklanamasın. */
    async sorgula(kod, eposta) {
      const temiz = typeof kod === 'string' ? kod.trim().toUpperCase() : '';
      const r = KOD_DESENI.test(temiz) ? await this.#depo.bul(temiz) : null;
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

    async uyeninkiler(eposta) { return this.#depo.uyeninkiler(eposta); }

    /* Yönetim paneli: yetki denetimi uç noktada yapılır (sunucu/yonetici.js) */
    async tumu() { return this.#depo.tumu(); }

    async yoneticiIptalEt(kod) {
      const r = typeof kod === 'string' && KOD_DESENI.test(kod) ? await this.#depo.bul(kod) : null;
      if (!r) throw new BulunamadiHatasi('Rezervasyon bulunamadı.');
      r.yoneticiIptalEt(this.#bugun());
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

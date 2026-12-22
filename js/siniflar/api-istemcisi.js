/* AURUM — api-istemcisi.js : tarayıcıdan sunucu API'sine erişim */
(function (kok) {
  'use strict';
  const { RezervasyonHatasi, GecersizBilgiHatasi, MusaitDegilHatasi, BulunamadiHatasi, Rezervasyon } = kok.OTEL;

  class ApiIstemcisi {
    async doluIdler(giris, cikis) {
      const q = new URLSearchParams({ giris, cikis });
      return (await this.#istek('musaitlik?' + q)).dolu;
    }
    async olustur(istek) { return Rezervasyon.jsondan(await this.#istek('rezervasyon-olustur', istek)); }
    async sorgula(kod, eposta) { return Rezervasyon.jsondan(await this.#istek('rezervasyon-sorgula', { kod, eposta })); }
    async iptalEt(kod, eposta) { return Rezervasyon.jsondan(await this.#istek('rezervasyon-iptal', { kod, eposta })); }

    /* islem: 'kayit', 'giris' veya 'cikis' */
    async uye(islem, bilgi) { return (await this.#istek('uye', { ...bilgi, islem })).uye; }
    async hesabim() {
      const h = await this.#istek('hesabim');
      return { uye: h.uye, rezervasyonlar: h.rezervasyonlar.map((r) => Rezervasyon.jsondan(r)) };
    }

    /* Sunucudaki hata, arayüzün tanıdığı hata sınıfına geri çevrilir */
    async #istek(yol, govde) {
      let yanit, veri;
      try {
        yanit = await fetch('/api/' + yol, {
          method: govde ? 'POST' : 'GET',
          headers: govde ? { 'Content-Type': 'application/json' } : {},
          body: govde ? JSON.stringify(govde) : undefined,
          signal: AbortSignal.timeout(20000)
        });
        veri = await yanit.json();
      } catch (e) {
        throw new RezervasyonHatasi('Sunucuya ulaşılamadı. Bağlantınızı kontrol edip tekrar deneyin.');
      }
      if (yanit.ok) return veri;
      const mesaj = veri.hata || 'Beklenmeyen bir hata oluştu.';
      if (yanit.status === 400) throw new GecersizBilgiHatasi(mesaj, veri.alan);
      if (yanit.status === 404) throw new BulunamadiHatasi(mesaj);
      if (veri.tur === 'MusaitDegilHatasi') throw new MusaitDegilHatasi(mesaj);
      throw new RezervasyonHatasi(mesaj);
    }
  }

  kok.OTEL.ApiIstemcisi = ApiIstemcisi;
})(globalThis);

/* AURUM — depolar.js : RezervasyonDeposu (soyut) → BellekDeposu
   Veritabanı sürümü: sunucu/postgres-depo.js */
(function (kok) {
  'use strict';
  const { MusaitDegilHatasi, Rezervasyon } = kok.OTEL;

  class RezervasyonDeposu {
    constructor() {
      if (new.target === RezervasyonDeposu) throw new TypeError('RezervasyonDeposu soyut bir sınıftır.');
    }
    /* Çakışma varsa MusaitDegilHatasi verir; denetim ve kayıt tek adımdır */
    async ekle(rezervasyon, uyeEposta) { throw new Error('ekle() alt sınıfta yazılmalı.'); }
    async bul(kod) { throw new Error('bul() alt sınıfta yazılmalı.'); }
    async uyeninkiler(eposta) { throw new Error('uyeninkiler() alt sınıfta yazılmalı.'); }
    async tumu() { throw new Error('tumu() alt sınıfta yazılmalı.'); }
    async iptalKaydet(kod) { throw new Error('iptalKaydet() alt sınıfta yazılmalı.'); }
    async doluIdler(aralik) { throw new Error('doluIdler() alt sınıfta yazılmalı.'); }
  }

  /* Testlerde kullanılır; kayıtlar program kapanınca kaybolur */
  class BellekDeposu extends RezervasyonDeposu {
    #kayitlar = new Map();
    #uyeler = new Map();             /* kod → üyenin e-postası */

    async ekle(r, uyeEposta = null) {
      if (this.#dolular(r.aralik).has(r.konaklamaId)) {
        throw new MusaitDegilHatasi(r.konaklamaAdi + ' bu tarihlerde dolu.');
      }
      this.#kayitlar.set(r.kod, r.toJSON());
      if (uyeEposta) this.#uyeler.set(r.kod, uyeEposta);
    }
    async bul(kod) {
      const k = this.#kayitlar.get(kod);
      return k ? Rezervasyon.jsondan(k) : null;
    }
    async uyeninkiler(eposta) {
      return (await this.tumu()).filter((r) => this.#uyeler.get(r.kod) === eposta);
    }
    async tumu() {
      return [...this.#kayitlar.values()].map((k) => Rezervasyon.jsondan(k))
        .sort((a, b) => a.aralik.giris.localeCompare(b.aralik.giris));
    }
    async iptalKaydet(kod) { this.#kayitlar.get(kod).durum = 'iptal'; }
    async doluIdler(aralik) { return [...this.#dolular(aralik)]; }

    #dolular(aralik) {
      return new Set([...this.#kayitlar.values()].map((k) => Rezervasyon.jsondan(k))
        .filter((r) => r.aktifMi && r.aralik.cakisiyorMu(aralik)).map((r) => r.konaklamaId));
    }
  }

  Object.assign(kok.OTEL, { RezervasyonDeposu, BellekDeposu });
})(globalThis);

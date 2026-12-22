/* RezervasyonDeposu'nun PostgreSQL sürümü */
const { OTEL } = require('./siniflar.js');

const SECIM = `SELECT *, to_char(giris, 'YYYY-MM-DD') AS giris_iso, to_char(cikis, 'YYYY-MM-DD') AS cikis_iso
  FROM rezervasyonlar`;

function satirdan(s) {
  return OTEL.Rezervasyon.jsondan({
    kod: s.kod, konaklamaId: s.konaklama_id, konaklamaAdi: s.konaklama_adi,
    listeFiyati: s.liste_fiyati, gecelikFiyat: s.gecelik_fiyat,
    misafir: { ad: s.ad, soyad: s.soyad, eposta: s.eposta, telefon: s.telefon },
    giris: s.giris_iso, cikis: s.cikis_iso, yetiskin: s.yetiskin,
    cocukYaslari: s.cocuk_yaslari, durum: s.durum
  });
}

class PostgresDepo extends OTEL.RezervasyonDeposu {
  #sorgu;
  constructor(sorgu) { super(); this.#sorgu = sorgu; }

  async ekle(r, uyeEposta = null) {
    const k = r.toJSON();
    try {
      await this.#sorgu(
        `INSERT INTO rezervasyonlar (kod, konaklama_id, konaklama_adi, liste_fiyati, gecelik_fiyat,
           ad, soyad, eposta, telefon, giris, cikis, yetiskin, cocuk_yaslari, uye_eposta)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13::jsonb, $14)`,
        [k.kod, k.konaklamaId, k.konaklamaAdi, k.listeFiyati, k.gecelikFiyat,
         k.misafir.ad, k.misafir.soyad, k.misafir.eposta, k.misafir.telefon,
         k.giris, k.cikis, k.yetiskin, JSON.stringify(k.cocukYaslari), uyeEposta]);
    } catch (e) {
      if (e.code === '23P01') {                /* exclusion_violation */
        throw new OTEL.MusaitDegilHatasi(k.konaklamaAdi + ' bu tarihlerde dolu.');
      }
      throw e;
    }
  }

  async bul(kod) {
    const [s] = await this.#sorgu(SECIM + ' WHERE kod = $1', [kod]);
    return s ? satirdan(s) : null;
  }

  async uyeninkiler(eposta) {
    return (await this.#sorgu(SECIM + ' WHERE uye_eposta = $1 ORDER BY giris', [eposta])).map(satirdan);
  }

  async tumu() { return (await this.#sorgu(SECIM + ' ORDER BY giris, olusturma', [])).map(satirdan); }

  async iptalKaydet(kod) {
    await this.#sorgu("UPDATE rezervasyonlar SET durum = 'iptal' WHERE kod = $1", [kod]);
  }

  async doluIdler(aralik) {
    const satirlar = await this.#sorgu(
      `SELECT DISTINCT konaklama_id FROM rezervasyonlar
        WHERE durum = 'onayli' AND daterange(giris, cikis) && daterange($1::date, $2::date)`,
      [aralik.giris, aralik.cikis]);
    return satirlar.map((s) => s.konaklama_id);
  }
}

module.exports = { PostgresDepo };

const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { OTEL, AURUM, ISTEK, MISAFIR } = require('./yukle.js');
const { gomuluVeritabani } = require('../sunucu/gelistirme.js');
const { sorgu } = require('../sunucu/veritabani.js');
const { PostgresDepo } = require('../sunucu/postgres-depo.js');
const { RezervasyonServisi, RezervasyonDeposu, BellekDeposu,
        GecersizBilgiHatasi, MusaitDegilHatasi, BulunamadiHatasi } = OTEL;

const EPOSTA = MISAFIR.eposta;
let db;
before(async () => { db = await gomuluVeritabani(); });
after(() => db.close());

/* Aynı kurallar iki depoda da geçerli olmalı */
const DEPOLAR = {
  BellekDeposu: async () => new BellekDeposu(),
  PostgresDepo: async () => { await sorgu('DELETE FROM rezervasyonlar'); return new PostgresDepo(sorgu); }
};

for (const [ad, depoKur] of Object.entries(DEPOLAR)) {
  describe(ad, () => {
    const kur = (depo, bugun = '2027-01-01') => new RezervasyonServisi(AURUM.SUITLER, depo, () => bugun);

    test('olustur: tutar ve kod doğru, kayıt eksiksiz geri gelir', async () => {
      const s = kur(await depoKur());
      const r = await s.olustur({ ...ISTEK, konaklamaId: 'royal-villa', cocukYaslari: [5, 9] });
      assert.equal(r.toplam(), 98400);
      assert.equal(r.kazanc(), 21597);
      assert.match(r.kod, /^AUR-[A-Z2-9]{8}$/);
      assert.deepEqual((await s.sorgula(r.kod, EPOSTA)).toJSON(), r.toJSON());
    });

    test('olustur: çakışan tarih reddedilir, uç uca ve farklı süit kabul edilir', async () => {
      const s = kur(await depoKur());
      await s.olustur(ISTEK);
      await assert.rejects(s.olustur({ ...ISTEK, giris: '2027-01-12', cikis: '2027-01-14' }), MusaitDegilHatasi);
      await s.olustur({ ...ISTEK, giris: '2027-01-13', cikis: '2027-01-14' });
      await s.olustur({ ...ISTEK, konaklamaId: 'deluxe-suite' });
      assert.deepEqual((await s.doluIdler('2027-01-11', '2027-01-12')).sort(), ['deluxe-suite', 'executive-suite']);
      assert.deepEqual(await s.doluIdler('2027-01-14', '2027-01-16'), []);
    });

    test('olustur: aynı anda gelen 10 istekten yalnızca biri kazanır', async () => {
      const s = kur(await depoKur());
      const sonuc = await Promise.allSettled(Array.from({ length: 10 }, () => s.olustur(ISTEK)));
      assert.equal(sonuc.filter((x) => x.status === 'fulfilled').length, 1);
      assert.ok(sonuc.every((x) => !x.reason || x.reason instanceof MusaitDegilHatasi));
    });

    test('sorgula: kod tek başına yetmez, yazım farkı sorun olmaz', async () => {
      const s = kur(await depoKur());
      const { kod } = await s.olustur(ISTEK);
      await assert.rejects(s.sorgula(kod, 'baska@example.com'), BulunamadiHatasi);
      await assert.rejects(s.sorgula('AUR-YOKYOKYO', EPOSTA), BulunamadiHatasi);
      assert.equal((await s.sorgula(' ' + kod.toLowerCase(), 'ALI@example.com')).kod, kod);
    });

    test('iptalEt: tarih yeniden açılır, ikinci iptal ve yabancı e-posta reddedilir', async () => {
      const s = kur(await depoKur());
      const { kod } = await s.olustur(ISTEK);
      await assert.rejects(s.iptalEt(kod, 'baska@example.com'), BulunamadiHatasi);
      assert.equal((await s.iptalEt(kod, EPOSTA)).aktifMi, false);
      assert.equal((await s.sorgula(kod, EPOSTA)).aktifMi, false);
      await assert.rejects(s.iptalEt(kod, EPOSTA), /zaten iptal/);
      await s.olustur(ISTEK);
    });

    test('iptalEt: 7 gün kala olur, 6 gün kala olmaz', async () => {
      const depo = await depoKur();
      const { kod } = await kur(depo).olustur(ISTEK);
      await assert.rejects(kur(depo, '2027-01-04').iptalEt(kod, EPOSTA), /7 günden az/);
      await kur(depo, '2027-01-03').iptalEt(kod, EPOSTA);
    });

    test('yönetim: kayıtlar girişe göre sıralanır, biten konaklama iptal edilemez', async () => {
      const depo = await depoKur();
      const s = kur(depo);
      const gec = await s.olustur({ ...ISTEK, giris: '2027-02-10', cikis: '2027-02-12' });
      const erken = await s.olustur(ISTEK);
      assert.deepEqual((await s.tumu()).map((r) => r.kod), [erken.kod, gec.kod]);
      await assert.rejects(kur(depo, '2027-01-13').yoneticiIptalEt(erken.kod), /Tamamlanmış/);
      assert.equal((await kur(depo, '2027-01-12').yoneticiIptalEt(erken.kod)).aktifMi, false);
      await assert.rejects(s.yoneticiIptalEt(erken.kod), /zaten iptal/);
      await assert.rejects(s.yoneticiIptalEt({ x: 1 }), BulunamadiHatasi);
    });
  });
}

test('olustur: kurallara uymayan istekler reddedilir', async () => {
  const s = new RezervasyonServisi(AURUM.SUITLER, new BellekDeposu(), () => '2027-01-10');
  const hatali = [{ cocukYaslari: [5] }, { yetiskin: 0 }, { yetiskin: '2' }, { cocukYaslari: 'x' },
                  { konaklamaId: 'royal-villa', cocukYaslari: [null] }, { misafir: null },
                  { giris: '2027-01-09' }, { cikis: '2027-02-10' }, { giris: null }];
  for (const h of hatali) await assert.rejects(s.olustur({ ...ISTEK, ...h }), GecersizBilgiHatasi, JSON.stringify(h));
  await assert.rejects(s.olustur({ ...ISTEK, konaklamaId: 'yok' }), BulunamadiHatasi);
  await s.olustur(ISTEK);                              /* Bugün giriş yapılabilir */
});

test('RezervasyonDeposu: soyuttur, doğrudan üretilemez', () => {
  assert.throws(() => new RezervasyonDeposu(), TypeError);
});

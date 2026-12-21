const test = require('node:test');
const assert = require('node:assert/strict');
const { OTEL, AURUM, MISAFIR } = require('./yukle.js');
const { TarihAraligi, Konaklama, Suit, Villa, Misafir, GecersizBilgiHatasi } = OTEL;

test('TarihAraligi: gece sayısı ay geçişinde ve artık yılda doğru', () => {
  assert.equal(new TarihAraligi('2027-01-10', '2027-01-13').gece, 3);
  assert.equal(new TarihAraligi('2028-02-28', '2028-03-01').gece, 2);
});

test('TarihAraligi: ters, eşit ve geçersiz tarihler reddedilir', () => {
  for (const [g, c] of [['2027-01-13', '2027-01-10'], ['2027-01-10', '2027-01-10'],
                        ['2027-02-30', '2027-03-05'], ['', '2027-01-10'], ['abc', 'def']]) {
    assert.throws(() => new TarihAraligi(g, c), GecersizBilgiHatasi);
  }
});

test('TarihAraligi: kesişen aralıklar çakışır, uç uca olanlar çakışmaz', () => {
  const a = new TarihAraligi('2027-01-10', '2027-01-13');
  assert.equal(a.cakisiyorMu(new TarihAraligi('2027-01-12', '2027-01-15')), true);
  assert.equal(a.cakisiyorMu(new TarihAraligi('2027-01-11', '2027-01-12')), true);
  assert.equal(a.cakisiyorMu(new TarihAraligi('2027-01-13', '2027-01-15')), false);
  assert.equal(a.cakisiyorMu(new TarihAraligi('2027-01-08', '2027-01-10')), false);
});

test('TarihAraligi: güvenilmeyen girdi null döner, rezervasyon sınırları uygulanır', () => {
  for (const g of ['"><img src=x onerror=alert(1)>', null, ['2027-01-10'], '0000-01-01', '9999-01-01']) {
    assert.equal(TarihAraligi.oku(g, '2027-01-13'), null);
  }
  const engel = (g, c) => TarihAraligi.oku(g, c).rezervasyonEngeli('2027-01-01');
  assert.equal(engel('2027-01-01', '2027-01-31'), '');
  assert.match(engel('2026-12-31', '2027-01-02'), /geçmişte/);
  assert.match(engel('2027-01-01', '2027-02-01'), /30 gece/);
  assert.equal(engel('2028-01-01', '2028-01-02'), '');
  assert.match(engel('2028-01-02', '2028-01-03'), /1 yıl/);
});

test('Konaklama: soyuttur, doğrudan üretilemez', () => {
  assert.throws(() => new Konaklama({}), TypeError);
});

test('Konaklama: katalogdan doğru alt sınıf üretilir (çok biçimlilik)', () => {
  const suit = Konaklama.olustur(AURUM.suitBul('executive-suite'));
  const villa = Konaklama.olustur(AURUM.suitBul('royal-villa'));
  assert.ok(suit instanceof Suit && villa instanceof Villa);
  assert.match(suit.tanitim(), /^Süit/);
  assert.match(villa.tanitim(), /^Bağımsız villa/);
});

test('Konaklama: indirimli fiyat 50 TL\'ye yuvarlanır', () => {
  assert.equal(Konaklama.olustur(AURUM.suitBul('executive-suite')).gecelikFiyat(), 11250);
  assert.equal(AURUM.indirimliFiyat(AURUM.suitBul('royal-villa')), 32800);
});

test('Misafir: bilgiler kırpılır, tam ad üretilir', () => {
  assert.equal(new Misafir({ ...MISAFIR, ad: '  Ali ' }).tamAd(), 'Ali Demir');
});

test('Misafir: eksik ya da hatalı alan adıyla bildirilir', () => {
  for (const [alan, deger] of [['ad', ' '], ['soyad', ''], ['eposta', 'ali@'], ['telefon', '123'],
                               ['telefon', 'abc0555 111 22 33']]) {
    assert.throws(() => new Misafir({ ...MISAFIR, [alan]: deger }),
      (e) => e instanceof GecersizBilgiHatasi && e.alan === alan);
  }
});

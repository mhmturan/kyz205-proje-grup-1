const { test, before, after } = require('node:test');
const { createHash } = require('node:crypto');
const assert = require('node:assert/strict');
const { ISTEK } = require('./yukle.js');
const { gomuluVeritabani, sunucuKur } = require('../sunucu/gelistirme.js');
const { sorgu } = require('../sunucu/veritabani.js');

let db, sunucu, kok;
before(async () => {
  db = await gomuluVeritabani();
  sunucu = sunucuKur();
  await new Promise((r) => sunucu.listen(0, '127.0.0.1', r));
  kok = 'http://127.0.0.1:' + sunucu.address().port;
});
after(async () => { sunucu.closeAllConnections(); sunucu.close(); await db.close(); });

const gonder = async (yol, govde, tur = 'application/json') => {
  const r = await fetch(kok + '/api/' + yol, { method: 'POST', headers: { 'Content-Type': tur },
    body: typeof govde === 'string' ? govde : JSON.stringify(govde) });
  return { kod: r.status, veri: await r.json() };
};
/* Uç noktalar gerçek tarihi kullanır: giriş 60 gün sonrası */
const gun = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
const istek = { ...ISTEK, giris: gun(60), cikis: gun(63) };

test('API: oluştur → dolu → sorgula → iptal → müsait', async () => {
  const yeni = await gonder('rezervasyon-olustur', istek);
  assert.equal(yeni.kod, 201);
  const kimlik = { kod: yeni.veri.kod, eposta: istek.misafir.eposta };
  const dolu = async () => (await (await fetch(kok + '/api/musaitlik?giris=' + istek.giris + '&cikis=' + istek.cikis)).json()).dolu;

  assert.deepEqual(await dolu(), ['executive-suite']);
  const ikinci = await gonder('rezervasyon-olustur', istek);
  assert.deepEqual([ikinci.kod, ikinci.veri.tur], [409, 'MusaitDegilHatasi']);
  assert.equal((await gonder('rezervasyon-sorgula', kimlik)).veri.durum, 'onayli');
  assert.equal((await gonder('rezervasyon-sorgula', { kod: kimlik.kod })).kod, 404);
  assert.equal((await gonder('rezervasyon-iptal', kimlik)).veri.durum, 'iptal');
  assert.deepEqual(await dolu(), []);
});

test('API: hatalı istekler 4xx ile ve alan adıyla döner', async () => {
  const eposta = await gonder('rezervasyon-olustur', { ...istek, misafir: { ...istek.misafir, eposta: 'x' } });
  assert.deepEqual([eposta.kod, eposta.veri.alan], [400, 'eposta']);
  for (const govde of ['{bozuk', '[]', 'null']) assert.equal((await gonder('rezervasyon-olustur', govde)).kod, 400);
  assert.equal((await gonder('rezervasyon-olustur', 'a=1', 'text/plain')).kod, 400);
  assert.equal((await fetch(kok + '/api/rezervasyon-iptal')).status, 405);
  assert.equal((await fetch(kok + '/api/musaitlik')).status, 400);
});

test('API: bozuk girdiler sunucu hatasına (500) yol açmaz', async () => {
  for (const ad of ['A\u0000', { x: 1 }, { toString: 1 }, 5]) {
    const y = await gonder('rezervasyon-olustur', { ...istek, misafir: { ...istek.misafir, ad } });
    assert.deepEqual([y.kod, y.veri.alan], [400, 'ad']);
  }
  for (const kod of ['A\u0000', { toString: 1 }, null]) assert.equal((await gonder('rezervasyon-sorgula', { kod, eposta: 'a' })).kod, 404);
  assert.equal((await gonder('bulten', { eposta: 'a\u0000@example.com' })).kod, 400);
  assert.equal((await fetch(kok + '/api/musaitlik?giris=0000-01-01&cikis=0000-01-05')).status, 400);
});

test('API: aynı adresten saatlik sınır aşılınca 429 döner', async () => {
  let son;
  for (let i = 0; i < 31; i++) son = await gonder('rezervasyon-iptal', { kod: 'AUR-YYYYYYYY', eposta: 'a@example.com' });
  assert.equal(son.kod, 429);
  assert.match(son.veri.hata, /Çok fazla istek/);
  assert.equal((await gonder('rezervasyon-sorgula', { kod: 'x' })).kod, 404);      /* Diğer işlemler etkilenmez */
});

test('Güvenlik başlıkları gönderilir, sayfalardaki satır içi betikler CSP ile uyumludur', async () => {
  for (const sayfa of ['index', 'suitler', 'suit-detay', 'rezervasyon', 'rezervasyonlarim']) {
    const y = await fetch(kok + '/' + sayfa + '.html');
    const csp = y.headers.get('content-security-policy');
    assert.equal(y.headers.get('x-content-type-options'), 'nosniff');
    assert.match(csp, /frame-ancestors 'none'/);
    for (const [, kod] of (await y.text()).matchAll(/<script>([\s\S]*?)<\/script>/g)) {
      assert.ok(csp.includes("'sha256-" + createHash('sha256').update(kod).digest('base64') + "'"), sayfa);
    }
  }
});

test('API: bülten adresi bir kez kaydedilir', async () => {
  for (const e of ['Ali@example.com', 'ali@example.com']) assert.equal((await gonder('bulten', { eposta: e })).kod, 200);
  assert.equal((await gonder('bulten', { eposta: 'x' })).kod, 400);
  assert.deepEqual((await sorgu('SELECT eposta FROM bulten')).map((s) => s.eposta), ['ali@example.com']);
});

test('Yerel sunucu: sayfa ve video parçası verir, gizli dosya vermez', async () => {
  assert.equal((await fetch(kok + '/')).status, 200);
  const v = await fetch(kok + '/assets/video/hero.mp4', { headers: { Range: 'bytes=10-19' } });
  assert.deepEqual([v.status, (await v.arrayBuffer()).byteLength], [206, 10]);
  for (const y of ['/.env.local', '/..%2f..%2fx.js', '/node_modules/@electric-sql/pglite/dist/index.js', '/%ff']) {
    assert.ok((await fetch(kok + y)).status >= 400, y);
  }
});

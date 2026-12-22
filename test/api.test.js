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
  for (const sayfa of ['index', 'suitler', 'suit-detay', 'rezervasyon', 'rezervasyonlarim', 'yonetim', 'giris']) {
    const y = await fetch(kok + '/' + sayfa + '.html');
    const csp = y.headers.get('content-security-policy');
    assert.equal(y.headers.get('x-content-type-options'), 'nosniff');
    assert.match(csp, /frame-ancestors 'none'/);
    for (const [, kod] of (await y.text()).matchAll(/<script>([\s\S]*?)<\/script>/g)) {
      assert.ok(csp.includes("'sha256-" + createHash('sha256').update(kod).digest('base64') + "'"), sayfa);
    }
  }
});

test('Yönetim: şifresiz ve sahte oturumla erişilemez', async () => {
  const iste = (yol, cerez, govde) => fetch(kok + '/api/' + yol, { method: govde ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', ...(cerez && { Cookie: cerez }) },
    body: govde && JSON.stringify(govde) });

  delete process.env.YONETICI_SIFRESI;
  assert.equal((await gonder('yonetim-giris', { sifre: 'admin123' })).kod, 200);  /* Varsayılan şifre */
  assert.equal((await iste('yonetim-liste')).status, 401);
  process.env.YONETICI_SIFRESI = 'deneme-sifresi';
  assert.equal((await gonder('yonetim-giris', { sifre: 'admin123' })).kod, 401);  /* Değişken varsa geçmez */
  assert.equal((await iste('yonetim-liste')).status, 401);
  assert.equal((await iste('yonetim-iptal', null, { kod: 'AUR-YYYYYYYY' })).status, 401);
  for (const sifre of ['yanlis', '', null, { x: 1 }]) assert.equal((await gonder('yonetim-giris', { sifre })).kod, 401);
  const ileri = Date.now() + 1e6;
  assert.equal((await iste('yonetim-liste', 'aurum_yonetici=' + ileri + '.' + 'a'.repeat(64))).status, 401);

  const giris = await iste('yonetim-giris', null, { sifre: 'deneme-sifresi' });
  assert.equal(giris.status, 200);
  assert.match(giris.headers.get('set-cookie'), /HttpOnly; SameSite=Strict/);
  const cerez = giris.headers.get('set-cookie').split(';')[0];
  /* Bitiş tarihi uzatılırsa imza tutmaz */
  assert.equal((await iste('yonetim-liste', cerez.replace(/=\d/, '=9'))).status, 401);

  const { kod } = (await gonder('rezervasyon-olustur', { ...istek, giris: gun(3), cikis: gun(5) })).veri;
  const liste = async () => (await (await iste('yonetim-liste', cerez)).json()).rezervasyonlar;
  assert.equal((await liste()).find((r) => r.kod === kod).durum, 'onayli');
  assert.equal((await iste('yonetim-iptal', cerez, { kod })).status, 200);         /* 7 günden az kalsa da */
  assert.equal((await liste()).find((r) => r.kod === kod).durum, 'iptal');
  assert.equal((await iste('yonetim-iptal', cerez, { kod: 'AUR-YYYYYYYY' })).status, 404);

  process.env.YONETICI_SIFRESI = 'yeni-uzun-sifre';                                /* Eski oturum düşer */
  assert.equal((await iste('yonetim-liste', cerez)).status, 401);
});

test('Üyelik: kayıt, giriş, çıkış ve hesaba bağlı rezervasyon', async () => {
  const iste = (yol, cerez, govde) => fetch(kok + '/api/' + yol, { method: govde ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', ...(cerez && { Cookie: cerez }) }, body: govde && JSON.stringify(govde) });
  const cerezi = (y) => y.headers.get('set-cookie').split(';')[0];
  const hesap = async (cerez) => (await iste('hesabim', cerez)).json();
  const kisi = { ad: 'Ece', soyad: 'Ak', eposta: 'Ece@example.com', telefon: '0555 000 00 00', sifre: 'gizli-sifre' };

  assert.equal((await gonder('uye', { islem: 'kayit', ...kisi, sifre: 'kisa' })).veri.alan, 'sifre');
  assert.equal((await gonder('uye', { islem: 'kayit', ...kisi, telefon: 'x' })).veri.alan, 'telefon');
  assert.equal((await gonder('uye', { islem: 'yok' })).kod, 400);
  const yeni = await iste('uye', null, { islem: 'kayit', ...kisi });
  assert.equal(yeni.status, 200);
  assert.match(yeni.headers.get('set-cookie'), /HttpOnly; SameSite=Strict/);
  assert.equal((await gonder('uye', { islem: 'kayit', ...kisi })).kod, 409);          /* Aynı e-posta */

  /* Şifre ve oturum anahtarı veritabanında açık durmaz */
  const kayitli = JSON.stringify([await sorgu('SELECT * FROM uyeler'), await sorgu('SELECT * FROM oturumlar')]);
  assert.ok(!kayitli.includes(kisi.sifre) && !kayitli.includes(cerezi(yeni).split('=')[1]));

  for (const b of [{ sifre: 'yanlis-sifre' }, { eposta: 'yok@example.com' }, { sifre: null }, { eposta: 'a\u0000' }]) {
    const y = await gonder('uye', { islem: 'giris', ...kisi, ...b });
    assert.deepEqual([y.kod, y.veri.hata], [401, 'E-posta veya şifre hatalı.']);
  }
  const giris = await iste('uye', null, { islem: 'giris', eposta: ' ECE@example.com', sifre: kisi.sifre });
  const cerez = cerezi(giris);
  assert.equal((await hesap(cerez)).uye.eposta, 'ece@example.com');
  assert.deepEqual(await hesap('aurum_uye=' + 'a'.repeat(64)), { uye: null, rezervasyonlar: [] });

  /* Üyeliksiz yapılan kayıt, e-posta aynı olsa da hesapta görünmez */
  const misafir = { ...istek.misafir, eposta: 'ece@example.com' };
  await gonder('rezervasyon-olustur', { ...istek, misafir, giris: gun(80), cikis: gun(82) });
  const r = await (await iste('rezervasyon-olustur', cerez, { ...istek, misafir, giris: gun(90), cikis: gun(92) })).json();
  assert.deepEqual((await hesap(cerez)).rezervasyonlar.map((x) => x.kod), [r.kod]);

  await iste('uye', cerez, { islem: 'cikis' });
  assert.equal((await hesap(cerez)).uye, null);
  assert.equal((await hesap(cerezi(yeni))).uye.ad, 'Ece');                             /* Diğer cihaz açık kalır */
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

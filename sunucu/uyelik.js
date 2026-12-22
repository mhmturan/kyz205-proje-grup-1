/* Misafir üyeliği. Şifre scrypt özetiyle, oturum anahtarı da yalnızca özetiyle saklanır:
   veritabanını gören biri ne şifreyi öğrenebilir ne de oturumu kullanabilir. */
const { scrypt, randomBytes, createHash, timingSafeEqual } = require('node:crypto');
const { promisify } = require('node:util');
const { OTEL } = require('./siniflar.js');
const { sorgu } = require('./veritabani.js');

const CEREZ = 'aurum_uye';
const SURE_GUN = 30;
const SAHTE_TUZ = '0'.repeat(32);
const sifrele = promisify(scrypt);
const ozet = (metin) => createHash('sha256').update(metin).digest('hex');

function cerezYaz(res, deger, saniye) {
  res.setHeader('Set-Cookie', CEREZ + '=' + deger + '; Path=/api; HttpOnly; SameSite=Strict; Max-Age=' + saniye +
    (process.env.VERCEL ? '; Secure' : ''));
}

function anahtar(req) {
  const m = new RegExp('(?:^|;\\s*)' + CEREZ + '=([0-9a-f]{64})(?:;|$)').exec(req.headers.cookie || '');
  return m && ozet(m[1]);
}

async function oturumAc(res, eposta) {
  const yeni = randomBytes(32).toString('hex');
  await sorgu('DELETE FROM oturumlar WHERE bitis < now()');
  await sorgu("INSERT INTO oturumlar (ozet, eposta, bitis) VALUES ($1, $2, now() + $3 * interval '1 day')",
    [ozet(yeni), eposta, SURE_GUN]);
  cerezYaz(res, yeni, SURE_GUN * 86400);
}

const disari = (u) => ({ ad: u.ad, soyad: u.soyad, eposta: u.eposta, telefon: u.telefon });

async function kayit(g, res) {
  const m = new OTEL.Misafir(g).toJSON();
  if (typeof g.sifre !== 'string' || g.sifre.length < 8 || g.sifre.length > 200) {
    throw new OTEL.GecersizBilgiHatasi('Şifre en az 8 karakter olmalı.', 'sifre');
  }
  const tuz = randomBytes(16).toString('hex');
  const eklenen = await sorgu(
    `INSERT INTO uyeler (eposta, ad, soyad, telefon, tuz, sifre) VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT DO NOTHING RETURNING eposta`,
    [m.eposta, m.ad, m.soyad, m.telefon, tuz, (await sifrele(g.sifre, tuz, 32)).toString('hex')]);
  if (!eklenen.length) throw new OTEL.RezervasyonHatasi('Bu e-posta ile kayıtlı bir hesap var. Giriş yapın.');
  await oturumAc(res, m.eposta);
  return { uye: m };
}

async function giris(g, res) {
  const eposta = OTEL.Misafir.epostaDuzelt(g.eposta);
  const [u] = eposta.includes('\u0000') ? [] : await sorgu('SELECT * FROM uyeler WHERE eposta = $1', [eposta]);
  /* Hesap yokken de aynı iş yapılır: yanıt süresi e-postanın kayıtlı olduğunu ele vermez */
  const deneme = typeof g.sifre === 'string' && g.sifre.length <= 200 ? g.sifre : '';
  const sonuc = await sifrele(deneme, u ? u.tuz : SAHTE_TUZ, 32);
  if (!u || !timingSafeEqual(sonuc, Buffer.from(u.sifre, 'hex'))) {
    throw new OTEL.YetkiHatasi('E-posta veya şifre hatalı.');
  }
  await oturumAc(res, u.eposta);
  return { uye: disari(u) };
}

async function cikis(req, res) {
  const a = anahtar(req);
  if (a) await sorgu('DELETE FROM oturumlar WHERE ozet = $1', [a]);
  cerezYaz(res, '', 0);
  return { uye: null };
}

/* Oturum yoksa veya süresi dolduysa null */
async function uyeBul(req) {
  const a = anahtar(req);
  if (!a) return null;
  const [u] = await sorgu(
    'SELECT u.* FROM oturumlar o JOIN uyeler u USING (eposta) WHERE o.ozet = $1 AND o.bitis > now()', [a]);
  return u ? disari(u) : null;
}

module.exports = { kayit, giris, cikis, uyeBul };

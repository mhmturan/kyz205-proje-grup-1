/* Yönetim paneli oturumu: tek şifre (YONETICI_SIFRESI) ve imzalı çerez.
   Değişken tanımlı değilse VARSAYILAN_SIFRE geçerlidir. Bu şifre herkese açık depoda
   göründüğü için gerçek misafir bilgisi girilecekse YONETICI_SIFRESI tanımlanmalıdır.
   Şifre değişince açık oturumlar da geçersiz olur. */
const { createHmac, createHash, timingSafeEqual } = require('node:crypto');
const { OTEL } = require('./siniflar.js');

const CEREZ = 'aurum_yonetici';
const SURE_SN = 8 * 3600;
const VARSAYILAN_SIFRE = 'admin123';
const EN_KISA_SIFRE = 8;

function sifre() {
  const s = process.env.YONETICI_SIFRESI || VARSAYILAN_SIFRE;
  if (s.length < EN_KISA_SIFRE) {
    throw new OTEL.YetkiHatasi('Yönetim paneli kapalı: YONETICI_SIFRESI en az ' + EN_KISA_SIFRE +
      ' karakter olmalı.');
  }
  return s;
}

const ozet = (metin) => createHash('sha256').update(metin).digest();
const imza = (bitis) => createHmac('sha256', ozet('oturum:' + sifre())).update(bitis).digest('hex');
/* Özetler eşit uzunluktadır; karşılaştırma süresi şifre hakkında ipucu vermez */
const esit = (a, b) => timingSafeEqual(ozet(a), ozet(b));

function cerezYaz(res, deger, sure) {
  res.setHeader('Set-Cookie', CEREZ + '=' + deger + '; Path=/api; HttpOnly; SameSite=Strict; Max-Age=' + sure +
    (process.env.VERCEL ? '; Secure' : ''));
}

function girisYap(res, deneme) {
  if (typeof deneme !== 'string' || !esit(deneme, sifre())) throw new OTEL.YetkiHatasi('Şifre hatalı.');
  const bitis = String(Date.now() + SURE_SN * 1000);
  cerezYaz(res, bitis + '.' + imza(bitis), SURE_SN);
}

function cikisYap(res) { cerezYaz(res, '', 0); }

function oturumDenetle(req) {
  const m = new RegExp('(?:^|;\\s*)' + CEREZ + '=(\\d+)\\.([0-9a-f]{64})(?:;|$)').exec(req.headers.cookie || '');
  const beklenen = imza(m ? m[1] : '0');
  if (!m || !esit(m[2], beklenen) || +m[1] < Date.now()) throw new OTEL.YetkiHatasi('Oturum açmanız gerekiyor.');
}

module.exports = { girisYap, cikisYap, oturumDenetle };

/* PostgreSQL bağlantısı. Tablolar ilk istekte kendiliğinden kurulur. */
const { neon } = require('@neondatabase/serverless');

const SEMA = [
  'CREATE EXTENSION IF NOT EXISTS btree_gist',
  `CREATE TABLE IF NOT EXISTS bulten (
     eposta text PRIMARY KEY,
     olusturma timestamptz NOT NULL DEFAULT now()
   )`,
  /* EXCLUDE: aynı süite kesişen iki onaylı kayıt, istekler aynı anda gelse bile yazılamaz */
  `CREATE TABLE IF NOT EXISTS rezervasyonlar (
     kod text PRIMARY KEY,
     konaklama_id text NOT NULL,
     konaklama_adi text NOT NULL,
     liste_fiyati integer NOT NULL,
     gecelik_fiyat integer NOT NULL,
     ad text NOT NULL,
     soyad text NOT NULL,
     eposta text NOT NULL,
     telefon text NOT NULL,
     giris date NOT NULL,
     cikis date NOT NULL CHECK (cikis > giris),
     yetiskin integer NOT NULL CHECK (yetiskin > 0),
     cocuk_yaslari jsonb NOT NULL DEFAULT '[]',
     durum text NOT NULL DEFAULT 'onayli' CHECK (durum IN ('onayli', 'iptal')),
     olusturma timestamptz NOT NULL DEFAULT now(),
     CONSTRAINT cakisma_yok EXCLUDE USING gist
       (konaklama_id WITH =, daterange(giris, cikis) WITH &&) WHERE (durum = 'onayli')
   )`,
  /* Üye oturumuyla yapılan rezervasyonlar; üyeliksizlerde boştur */
  'ALTER TABLE rezervasyonlar ADD COLUMN IF NOT EXISTS uye_eposta text',
  /* Saatlik istek sayacı (sunucu/istek-siniri.js) */
  `CREATE TABLE IF NOT EXISTS istek_sayaci (
     anahtar text NOT NULL,
     saat integer NOT NULL,
     adet integer NOT NULL,
     PRIMARY KEY (anahtar, saat)
   )`,
  `CREATE TABLE IF NOT EXISTS uyeler (
     eposta text PRIMARY KEY,
     ad text NOT NULL,
     soyad text NOT NULL,
     telefon text NOT NULL,
     tuz text NOT NULL,
     sifre text NOT NULL,
     olusturma timestamptz NOT NULL DEFAULT now()
   )`,
  `CREATE TABLE IF NOT EXISTS oturumlar (
     ozet text PRIMARY KEY,
     eposta text NOT NULL REFERENCES uyeler ON DELETE CASCADE,
     bitis timestamptz NOT NULL
   )`
];

let calistir = null;     /* (metin, parametreler) => satırlar */
let hazir = null;

/* Yerel sunucu ve testler kendi veritabanını buradan bağlar */
function baglan(fn) { calistir = fn; hazir = null; }

async function kur() {
  if (!calistir) {
    const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
    if (!url) throw new Error('DATABASE_URL tanımlı değil.');
    const sql = neon(url);
    calistir = (metin, prm) => sql.query(metin, prm);
  }
  /* Şemaya en son eklenen tabloya bakılır ki eski veritabanları da tamamlansın */
  const varMi = async () =>
    (await calistir("SELECT to_regclass('oturumlar') IS NOT NULL AS v", []))[0].v;
  if (await varMi()) return;
  try {
    for (const komut of SEMA) await calistir(komut, []);
  } catch (e) {
    /* İki sunucu kopyası aynı anda kurduysa tablo zaten vardır */
    if (!(await varMi())) throw e;
  }
}

async function sorgu(metin, prm = []) {
  if (!hazir) {
    hazir = kur();
    hazir.catch(() => { hazir = null; });      /* Sonraki istek yeniden denesin */
  }
  await hazir;
  return calistir(metin, prm);
}

module.exports = { baglan, sorgu };

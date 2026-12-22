/* Yerel sunucu (npm run dev): statik dosyalar + api/ uç noktaları.
   DATABASE_URL yoksa gömülü PostgreSQL (PGlite) kullanır; hesap gerekmez.
   Vercel bu dosyayı kullanmaz. */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { baglan } = require('./veritabani.js');

const KOK = path.join(__dirname, '..');
const TURLER = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp4': 'video/mp4' };
/* Yayındaki güvenlik başlıkları yerelde de geçerli olsun: sorun varsa burada görülür */
const GUVENLIK = require('../vercel.json').headers.find((h) => h.source === '/(.*)').headers;
const API = Object.fromEntries(fs.readdirSync(path.join(KOK, 'api'))
  .map((d) => ['/api/' + path.basename(d, '.js'), require(path.join(KOK, 'api', d))]));

async function gomuluVeritabani(klasor) {
  const { PGlite } = require('@electric-sql/pglite');
  const { btree_gist } = require('@electric-sql/pglite/contrib/btree_gist');
  const db = await PGlite.create({ dataDir: klasor, extensions: { btree_gist } });
  baglan(async (metin, prm) => (await db.query(metin, prm)).rows);
  return db;
}

async function apiIstegi(isle, req, res, url) {
  const parcalar = [];
  let boyut = 0;
  for await (const p of req) {
    if ((boyut += p.length) > 100000) { res.statusCode = 413; return res.end(); }
    parcalar.push(p);
  }
  /* Vercel'in eklediği yardımcıların karşılığı */
  const metin = Buffer.concat(parcalar).toString();
  req.query = Object.fromEntries(url.searchParams);
  Object.defineProperty(req, 'body', { get: () =>
    (req.headers['content-type'] || '').startsWith('application/json') ? JSON.parse(metin) : metin });
  res.status = (k) => { res.statusCode = k; return res; };
  res.json = (v) => { res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(JSON.stringify(v)); };
  return isle(req, res);
}

function dosya(req, res, yol) {
  const tam = path.join(KOK, yol === '/' ? 'index.html' : yol);
  const tur = TURLER[path.extname(tam)];
  const goreli = path.relative(KOK, tam);
  if (!tur || goreli.startsWith('..') || /^(node_modules|\.)/.test(goreli) || !fs.existsSync(tam)) {
    res.statusCode = 404;
    return res.end('Bulunamadi');
  }
  const boyut = fs.statSync(tam).size;
  const basliklar = { 'Content-Type': tur, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache' };
  /* Giriş videosu ileri sarabilmek için parça isteği (Range) kullanır */
  const m = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '');
  const bas = m ? +m[1] : 0;
  const son = m && m[2] ? Math.min(+m[2], boyut - 1) : boyut - 1;
  if (m && bas > son) { res.writeHead(416, { 'Content-Range': 'bytes */' + boyut }); return res.end(); }
  if (m) basliklar['Content-Range'] = 'bytes ' + bas + '-' + son + '/' + boyut;
  res.writeHead(m ? 206 : 200, { ...basliklar, 'Content-Length': son - bas + 1 });
  fs.createReadStream(tam, { start: bas, end: son }).pipe(res);
}

function sunucuKur() {
  return http.createServer((req, res) => {
    let url, yol;
    for (const { key, value } of GUVENLIK) res.setHeader(key, value);
    try {
      url = new URL(req.url, 'http://yerel');
      yol = decodeURIComponent(url.pathname);
    } catch (e) { res.statusCode = 400; return res.end(); }
    if (API[yol]) {
      apiIstegi(API[yol], req, res, url).catch((e) => { console.error(e); res.statusCode = 500; res.end(); });
    } else dosya(req, res, yol);
  });
}

if (require.main === module) {
  (async () => {
    if (!process.env.DATABASE_URL) await gomuluVeritabani(path.join(KOK, '.pglite'));
    /* Yalnızca bu bilgisayardan erişilir; yayındaki şifre Vercel'de tanımlanır */
    if (!process.env.YONETICI_SIFRESI) {
      process.env.YONETICI_SIFRESI = 'yerel-yonetici';
      console.log('Yönetim paneli: /yonetim.html (yerel şifre: yerel-yonetici)');
    }
    const port = +process.env.PORT || 3000;
    sunucuKur().listen(port, '127.0.0.1', () => console.log('AURUM çalışıyor: http://localhost:' + port));
  })();
}

module.exports = { gomuluVeritabani, sunucuKur };

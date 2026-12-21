/* Aynı adresten gelen istekleri saatlik sayar. Sayaç veritabanındadır; çünkü
   Vercel her isteği farklı bir sunucu kopyasında çalıştırabilir. */
const { createHmac } = require('node:crypto');
const { sorgu } = require('./veritabani.js');

/* IP adresi açık yazılmaz, yalnızca özeti saklanır */
function istemci(req) {
  /* x-real-ip değerini Vercel yazar; ziyaretçi değiştiremez */
  const ip = req.headers['x-real-ip'] || req.socket.remoteAddress || '';
  return createHmac('sha256', process.env.DATABASE_URL || 'yerel').update(String(ip)).digest('hex').slice(0, 32);
}

async function sinirAsildiMi(req, islem, sinir) {
  const saat = Math.floor(Date.now() / 3600000);
  const [{ adet }] = await sorgu(
    `INSERT INTO istek_sayaci (anahtar, saat, adet) VALUES ($1, $2, 1)
     ON CONFLICT (anahtar, saat) DO UPDATE SET adet = istek_sayaci.adet + 1 RETURNING adet`,
    [islem + ':' + istemci(req), saat]);
  if (adet === 1) await sorgu('DELETE FROM istek_sayaci WHERE saat < $1', [saat - 1]);
  return adet > sinir;
}

module.exports = { sinirAsildiMi };

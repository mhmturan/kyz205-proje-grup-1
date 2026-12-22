/* API uç noktalarının ortak kabuğu: yöntem denetimi, gövde okuma, hata → HTTP kodu */
const { OTEL, AURUM } = require('./siniflar.js');
const { sorgu } = require('./veritabani.js');
const { PostgresDepo } = require('./postgres-depo.js');
const { sinirAsildiMi } = require('./istek-siniri.js');
const { oturumDenetle } = require('./yonetici.js');

const servis = new OTEL.RezervasyonServisi(AURUM.SUITLER, new PostgresDepo(sorgu));

/* sinir: { islem, saatlik } verilirse aynı adresten gelen istekler sınırlanır
   yonetici: true ise yalnızca yönetim paneli oturumuyla çalışır */
function ucNokta(yontem, isle, { basariKodu = 200, sinir = null, yonetici = false } = {}) {
  return async function (req, res) {
    res.setHeader('Cache-Control', 'no-store');
    if (req.method !== yontem) {
      res.setHeader('Allow', yontem);
      return res.status(405).json({ hata: 'Bu yöntem desteklenmiyor.' });
    }
    try {
      if (yonetici) oturumDenetle(req);
      let girdi = req.query;
      if (yontem === 'POST') {
        try { girdi = req.body; } catch (e) { girdi = null; }      /* Bozuk JSON */
        if (!girdi || typeof girdi !== 'object' || Array.isArray(girdi)) {
          throw new OTEL.GecersizBilgiHatasi('Geçersiz istek.');
        }
      }
      if (sinir && await sinirAsildiMi(req, sinir.islem, sinir.saatlik)) {
        res.setHeader('Retry-After', '3600');
        return res.status(429).json({ hata: 'Çok fazla istek gönderdiniz. Lütfen daha sonra tekrar deneyin.' });
      }
      return res.status(basariKodu).json(await isle(girdi, servis, res, req));
    } catch (e) {
      if (e instanceof OTEL.RezervasyonHatasi) {
        const kod = e instanceof OTEL.GecersizBilgiHatasi ? 400
                  : e instanceof OTEL.BulunamadiHatasi ? 404
                  : e instanceof OTEL.YetkiHatasi ? 401 : 409;
        return res.status(kod).json({ hata: e.message, tur: e.name, alan: e.alan || undefined });
      }
      console.error(e);
      return res.status(500).json({ hata: 'Sunucuda bir sorun oluştu. Lütfen biraz sonra tekrar deneyin.' });
    }
  };
}

module.exports = { ucNokta };

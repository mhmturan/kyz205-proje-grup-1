const { ucNokta } = require('../sunucu/uc-nokta.js');
const { OTEL } = require('../sunucu/siniflar.js');
const { kayit, giris, cikis } = require('../sunucu/uyelik.js');

/* POST { islem: 'kayit' | 'giris' | 'cikis', ... }
   Tek dosyada: Vercel ücretsiz planı en fazla 12 uç noktaya izin verir */
module.exports = ucNokta('POST', async (g, servis, res, req) => {
  if (g.islem === 'kayit') return kayit(g, res);
  if (g.islem === 'giris') return giris(g, res);
  if (g.islem === 'cikis') return cikis(req, res);
  throw new OTEL.GecersizBilgiHatasi('Geçersiz istek.');
}, { sinir: { islem: 'uye', saatlik: 30 } });

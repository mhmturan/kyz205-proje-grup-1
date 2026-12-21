const { ucNokta } = require('../sunucu/uc-nokta.js');
const { OTEL } = require('../sunucu/siniflar.js');
const { sorgu } = require('../sunucu/veritabani.js');

/* Adres zaten kayıtlıysa da aynı yanıt döner */
module.exports = ucNokta('POST', async (g) => {
  const eposta = OTEL.Misafir.epostaDenetle(g.eposta);
  await sorgu('INSERT INTO bulten (eposta) VALUES ($1) ON CONFLICT DO NOTHING', [eposta]);
  return { tamam: true };
}, { sinir: { islem: 'bulten', saatlik: 10 } });

const { ucNokta } = require('../sunucu/uc-nokta.js');

/* POST: e-posta adresi URL'de ve sunucu günlüklerinde görünmesin */
module.exports = ucNokta('POST', (g, servis) => servis.sorgula(g.kod, g.eposta),
  { sinir: { islem: 'sorgula', saatlik: 200 } });

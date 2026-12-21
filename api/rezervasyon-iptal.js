const { ucNokta } = require('../sunucu/uc-nokta.js');

module.exports = ucNokta('POST', (g, servis) => servis.iptalEt(g.kod, g.eposta),
  { sinir: { islem: 'iptal', saatlik: 30 } });

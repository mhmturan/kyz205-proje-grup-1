const { ucNokta } = require('../sunucu/uc-nokta.js');

module.exports = ucNokta('POST', (g, servis) => servis.olustur(g),
  { basariKodu: 201, sinir: { islem: 'olustur', saatlik: 30 } });

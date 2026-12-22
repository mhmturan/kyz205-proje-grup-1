const { ucNokta } = require('../sunucu/uc-nokta.js');
const { girisYap } = require('../sunucu/yonetici.js');

module.exports = ucNokta('POST', async (g, servis, res) => { girisYap(res, g.sifre); return { tamam: true }; },
  { sinir: { islem: 'yonetim-giris', saatlik: 10 } });

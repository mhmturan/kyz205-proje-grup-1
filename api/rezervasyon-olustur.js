const { ucNokta } = require('../sunucu/uc-nokta.js');
const { uyeBul } = require('../sunucu/uyelik.js');

/* Rezervasyon hesaba e-postayla değil oturumla bağlanır: başkasının
   e-postasıyla üye olan biri onun kayıtlarını göremez */
module.exports = ucNokta('POST', async (g, servis, res, req) => {
  const uye = await uyeBul(req);
  return servis.olustur(g, uye && uye.eposta);
}, { basariKodu: 201, sinir: { islem: 'olustur', saatlik: 30 } });

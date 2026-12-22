const { ucNokta } = require('../sunucu/uc-nokta.js');
const { uyeBul } = require('../sunucu/uyelik.js');

/* GET: oturum açan üye ve hesabından yaptığı rezervasyonlar; oturum yoksa uye: null */
module.exports = ucNokta('GET', async (g, servis, res, req) => {
  const uye = await uyeBul(req);
  return { uye, rezervasyonlar: uye ? await servis.uyeninkiler(uye.eposta) : [] };
});

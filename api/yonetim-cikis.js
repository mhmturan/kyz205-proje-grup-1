const { ucNokta } = require('../sunucu/uc-nokta.js');
const { cikisYap } = require('../sunucu/yonetici.js');

module.exports = ucNokta('POST', async (g, servis, res) => { cikisYap(res); return { tamam: true }; });

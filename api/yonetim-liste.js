const { ucNokta } = require('../sunucu/uc-nokta.js');

module.exports = ucNokta('GET', async (g, servis) => ({ rezervasyonlar: await servis.tumu() }), { yonetici: true });

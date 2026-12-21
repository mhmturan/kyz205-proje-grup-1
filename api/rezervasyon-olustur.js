const { ucNokta } = require('../sunucu/uc-nokta.js');

module.exports = ucNokta('POST', (g, servis) => servis.olustur(g), 201);

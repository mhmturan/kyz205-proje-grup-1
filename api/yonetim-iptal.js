const { ucNokta } = require('../sunucu/uc-nokta.js');

/* Misafirden farkı: e-posta istenmez ve 7 gün kuralı uygulanmaz */
module.exports = ucNokta('POST', (g, servis) => servis.yoneticiIptalEt(g.kod), { yonetici: true });

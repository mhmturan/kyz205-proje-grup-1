const { ucNokta } = require('../sunucu/uc-nokta.js');

/* GET /api/musaitlik?giris=2027-01-10&cikis=2027-01-13 → { dolu: ['executive-suite'] } */
module.exports = ucNokta('GET', async (g, servis) => ({ dolu: await servis.doluIdler(g.giris, g.cikis) }));

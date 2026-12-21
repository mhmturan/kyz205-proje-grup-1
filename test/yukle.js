const { OTEL, AURUM } = require('../sunucu/siniflar.js');

const MISAFIR = { ad: 'Ali', soyad: 'Demir', eposta: 'ali@example.com', telefon: '0555 111 22 33' };
const ISTEK = { konaklamaId: 'executive-suite', giris: '2027-01-10', cikis: '2027-01-13',
                yetiskin: 2, cocukYaslari: [], misafir: MISAFIR };
module.exports = { OTEL, AURUM, MISAFIR, ISTEK };

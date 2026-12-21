/* Tarayıcıyla ortak sınıfları ve kataloğu sunucuya yükler (sıra önemli).
   require yolları sabit yazılır ki Vercel dosyaları pakete katsın. */
require('../js/siniflar/hatalar.js');
require('../js/siniflar/tarih-araligi.js');
require('../js/siniflar/konaklama.js');
require('../js/siniflar/misafir.js');
require('../js/siniflar/rezervasyon.js');
require('../js/siniflar/depolar.js');
require('../js/siniflar/rezervasyon-servisi.js');
require('../js/data.js');

module.exports = { OTEL: globalThis.OTEL, AURUM: globalThis.AURUM };

/* AURUM — yonetim.js : yönetim paneli (yonetim.html)
   Oturum HttpOnly çerezdedir; bu dosya şifreyi saklamaz. */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var fmtTL = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 });
  var fmtTarih = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  var kayitlar = [];

  function tl(n) { return fmtTL.format(n) + ' ₺'; }
  function tarih(iso) { return fmtTarih.format(new Date(iso + 'T00:00:00Z')); }
  function esc(str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function bildir(metin, basarili) {
    $('mesaj').textContent = metin || '';
    $('mesaj').classList.toggle('yon-mesaj--ok', !!basarili);
    $('mesaj').hidden = !metin;
  }
  function ekran(acik) {
    $('giris').hidden = acik;
    $('panel').hidden = $('cikis').hidden = !acik;
    if (!acik) {
      kayitlar = [];
      $('satirlar').innerHTML = $('ozet').innerHTML = '';
    }
  }

  async function istek(yol, govde) {
    var yanit, veri;
    try {
      yanit = await fetch('/api/yonetim-' + yol, {
        method: govde ? 'POST' : 'GET',
        headers: govde ? { 'Content-Type': 'application/json' } : {},
        body: govde ? JSON.stringify(govde) : undefined,
        signal: AbortSignal.timeout(20000)
      });
      veri = await yanit.json();
    } catch (e) { throw new Error('Sunucuya ulaşılamadı. Bağlantınızı kontrol edip tekrar deneyin.'); }
    if (yanit.ok) return veri;
    if (yanit.status === 401) ekran(false);
    var hata = new Error(veri.hata || 'Beklenmeyen bir hata oluştu.');
    hata.kod = yanit.status;
    throw hata;
  }

  function durumu(r, bugun) {
    if (!r.aktifMi) return 'iptal';
    return r.aralik.cikis <= bugun ? 'bitti' : 'aktif';
  }
  function etiket(r, bugun) {
    var d = durumu(r, bugun);
    if (d === 'iptal') return 'İptal edildi';
    if (d === 'bitti') return 'Tamamlandı';
    return r.aralik.giris <= bugun ? 'Konaklıyor' : 'Onaylı';
  }

  function ciz() {
    var bugun = OTEL.TarihAraligi.bugun();
    var aktif = kayitlar.filter(function (r) { return durumu(r, bugun) === 'aktif'; });
    var kalan = function (r) { return r.aralik.giriseKalanGun(bugun); };
    $('ozet').innerHTML = [
      ['Aktif rezervasyon', aktif.length],
      ['Şu an konaklayan', aktif.filter(function (r) { return kalan(r) <= 0; }).length],
      ['7 gün içinde giriş', aktif.filter(function (r) { return kalan(r) >= 0 && kalan(r) <= 7; }).length],
      ['Aktif rezervasyon tutarı', tl(aktif.reduce(function (t, r) { return t + r.toplam(); }, 0))]
    ].map(function (o) { return '<div><dt>' + o[0] + '</dt><dd>' + o[1] + '</dd></div>'; }).join('');

    var aranan = $('ara').value.trim().toLocaleLowerCase('tr');
    var secili = $('durum').value;
    var liste = kayitlar.filter(function (r) {
      var metin = [r.kod, r.misafir.tamAd(), r.misafir.eposta, r.konaklamaAdi].join(' ');
      /* Kod ve e-postadaki I/i harfleri Türkçe kurala takılmasın */
      return (!secili || durumu(r, bugun) === secili) &&
        (metin.toLocaleLowerCase('tr').includes(aranan) || metin.toLowerCase().includes(aranan));
    });
    $('bos').hidden = liste.length > 0;
    $('satirlar').innerHTML = liste.map(function (r) {
      var cocuk = r.cocukYaslari.length;
      return '<tr' + (r.aktifMi ? '' : ' class="iptal"') + '>' +
        '<td>' + esc(r.kod) + '</td>' +
        '<td>' + esc(r.misafir.tamAd()) + '<small>' + esc(r.misafir.eposta) + '</small><small>' + esc(r.misafir.telefon) + '</small></td>' +
        '<td>' + esc(r.konaklamaAdi) + '<small>' + r.yetiskin + ' yetişkin' + (cocuk ? ', ' + cocuk + ' çocuk' : '') + '</small></td>' +
        '<td>' + tarih(r.aralik.giris) + ' – ' + tarih(r.aralik.cikis) + '<small>' + r.aralik.gece + ' gece</small></td>' +
        '<td>' + tl(r.toplam()) + '</td>' +
        '<td>' + etiket(r, bugun) + '</td>' +
        '<td>' + (durumu(r, bugun) === 'aktif'
          ? '<button class="btn btn--outline btn--sm" type="button" data-iptal="' + esc(r.kod) + '" aria-label="' +
            esc(r.kod + ' kodlu rezervasyonu iptal et') + '">İptal Et</button>' : '') + '</td></tr>';
    }).join('');
  }

  async function yukle() {
    var veri = await istek('liste');
    kayitlar = veri.rezervasyonlar.map(function (k) { return OTEL.Rezervasyon.jsondan(k); });
    ekran(true);
    ciz();
  }

  $('giris').addEventListener('submit', async function (e) {
    e.preventDefault();
    var dugme = e.target.querySelector('button');
    dugme.disabled = true;
    try {
      await istek('giris', { sifre: $('sifre').value });
      await yukle();
      bildir('');
    } catch (hata) { bildir(hata.message); }
    $('sifre').value = '';
    dugme.disabled = false;
  });

  $('cikis').addEventListener('click', async function () {
    try { await istek('cikis', {}); ekran(false); bildir('Çıkış yapıldı.', true); }
    catch (hata) { bildir(hata.message); }
  });

  $('ara').addEventListener('input', ciz);
  $('durum').addEventListener('change', ciz);

  $('satirlar').addEventListener('click', async function (e) {
    var btn = e.target.closest('[data-iptal]');
    if (!btn) return;
    var kod = btn.getAttribute('data-iptal');
    if (!window.confirm(kod + ' kodlu rezervasyon iptal edilsin mi? Bu işlem geri alınamaz.')) return;
    btn.disabled = true;
    try {
      await istek('iptal', { kod: kod });
      await yukle();
      bildir(kod + ' kodlu rezervasyon iptal edildi.', true);
    } catch (hata) { btn.disabled = false; bildir(hata.message); }
  });

  /* Oturum açıksa doğrudan panel gelir; ilk 401 hata sayılmaz */
  yukle().catch(function (hata) { ekran(false); if (hata.kod !== 401) bildir(hata.message); });
})();

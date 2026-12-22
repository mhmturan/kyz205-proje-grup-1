/* AURUM — yonetim.js : yönetim paneli (yonetim.html)
   Oturum HttpOnly çerezdedir; bu dosya şifreyi saklamaz. */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var fmtTL = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 });
  var fmtTarih = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  var fmtGun = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  var fmtBugun = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long', timeZone: 'UTC' });
  var DOLULUK_GECE = 14;
  var kayitlar = [];
  var secili = 'aktif';

  function tl(n) { return fmtTL.format(n) + ' ₺'; }
  function tarih(iso) { return fmtTarih.format(new Date(iso + 'T00:00:00Z')); }
  function esc(str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  /* Giriş ekranı ve panelin ayrı mesaj kutusu var; yalnızca biri görünür */
  function bildir(metin, basarili) {
    document.querySelectorAll('[data-mesaj]').forEach(function (kutu) {
      kutu.textContent = metin || '';
      kutu.classList.toggle('mesaj--ok', !!basarili);
      kutu.hidden = !metin;
    });
  }
  function ekran(acik) {
    $('giris-ekrani').hidden = acik;
    $('panel').hidden = !acik;
    if (!acik) {
      kayitlar = [];
      $('satirlar').innerHTML = $('ozet').innerHTML = $('doluluk').innerHTML = '';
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
  function rozet(r, bugun) {
    var d = durumu(r, bugun);
    if (d === 'iptal') return '<span class="rozet rozet--iptal">İptal edildi</span>';
    if (d === 'bitti') return '<span class="rozet">Tamamlandı</span>';
    return r.aralik.giris <= bugun ? '<span class="rozet rozet--icerde">Konaklıyor</span>'
                                   : '<span class="rozet rozet--onayli">Onaylı</span>';
  }

  function ciz() {
    var bugun = OTEL.TarihAraligi.bugun();
    $('bugun').textContent = fmtBugun.format(new Date(bugun + 'T00:00:00Z'));
    ozetCiz(bugun);
    dolulukCiz(bugun);
    listeCiz(bugun);
  }

  function ozetCiz(bugun) {
    var aktif = kayitlar.filter(function (r) { return durumu(r, bugun) === 'aktif'; });
    var kalan = function (r) { return r.aralik.giriseKalanGun(bugun); };
    $('ozet').innerHTML = [
      ['Aktif rezervasyon', aktif.length],
      ['Şu an konaklayan', aktif.filter(function (r) { return kalan(r) <= 0; }).length],
      ['7 gün içinde giriş', aktif.filter(function (r) { return kalan(r) >= 0 && kalan(r) <= 7; }).length],
      ['Aktif rezervasyon tutarı', tl(aktif.reduce(function (t, r) { return t + r.toplam(); }, 0))]
    ].map(function (o) { return '<div><dt>' + o[0] + '</dt><dd>' + o[1] + '</dd></div>'; }).join('');
  }

  /* Her gece için dolu süit sayısı; çıkış gecesi dolu sayılmaz */
  function dolulukCiz(bugun) {
    var suit = AURUM.SUITLER.length, toplam = 0, html = '';
    for (var i = 0; i < DOLULUK_GECE; i++) {
      var gun = new Date(Date.parse(bugun + 'T00:00:00Z') + i * 86400000);
      var iso = gun.toISOString().slice(0, 10);
      var dolu = kayitlar.filter(function (r) {
        return r.aktifMi && r.aralik.giris <= iso && iso < r.aralik.cikis;
      }).length;
      toplam += dolu;
      html += '<li><b>' + dolu + '</b><i><u style="height:' + Math.round(dolu / suit * 100) + '%"></u></i>' +
              '<span>' + fmtGun.format(gun) + '</span></li>';
    }
    $('doluluk').innerHTML = html;
    $('doluluk-ozet').textContent = 'Ortalama %' + Math.round(toplam / (suit * DOLULUK_GECE) * 100) + ', toplam ' + suit + ' süit';
  }

  function listeCiz(bugun) {
    $('menu').querySelectorAll('button').forEach(function (b) {
      var d = b.getAttribute('data-durum');
      b.setAttribute('aria-pressed', String(d === secili));
      b.querySelector('span').textContent = kayitlar.filter(function (r) { return !d || durumu(r, bugun) === d; }).length;
      if (d === secili) $('liste-baslik').textContent = b.firstChild.textContent.trim();
    });

    var aranan = $('ara').value.trim();
    var liste = kayitlar.filter(function (r) {
      var metin = [r.kod, r.misafir.tamAd(), r.misafir.eposta, r.konaklamaAdi].join(' ');
      /* Kod ve e-postadaki I/i harfleri Türkçe kurala takılmasın */
      return (!secili || durumu(r, bugun) === secili) &&
        (metin.toLocaleLowerCase('tr').includes(aranan.toLocaleLowerCase('tr')) ||
         metin.toLowerCase().includes(aranan.toLowerCase()));
    });
    $('bos').textContent = aranan ? 'Aramanızla eşleşen rezervasyon yok.' : 'Bu listede rezervasyon yok.';
    $('bos').hidden = liste.length > 0;
    $('satirlar').innerHTML = liste.map(function (r) {
      var cocuk = r.cocukYaslari.length;
      return '<tr>' +
        '<td class="kod">' + esc(r.kod) + '</td>' +
        '<td>' + esc(r.misafir.tamAd()) + '<small>' + esc(r.misafir.eposta) + '</small><small>' + esc(r.misafir.telefon) + '</small></td>' +
        '<td>' + esc(r.konaklamaAdi) + '<small>' + r.yetiskin + ' yetişkin' + (cocuk ? ', ' + cocuk + ' çocuk' : '') + '</small></td>' +
        '<td class="tarih">' + (r.aralik.giris.slice(0, 4) === r.aralik.cikis.slice(0, 4)
          ? fmtGun.format(new Date(r.aralik.giris + 'T00:00:00Z')) : tarih(r.aralik.giris)) + ' – ' + tarih(r.aralik.cikis) + '<small>' + r.aralik.gece + ' gece</small></td>' +
        '<td class="sayi">' + tl(r.toplam()) + '</td>' +
        '<td>' + rozet(r, bugun) + '</td>' +
        '<td class="islem">' + (durumu(r, bugun) === 'aktif'
          ? '<button class="dugme dugme--iptal" type="button" data-iptal="' + esc(r.kod) + '" aria-label="' +
            esc(r.kod + ' kodlu rezervasyonu iptal et') + '">İptal et</button>' : '') + '</td></tr>';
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
  $('menu').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (b) { secili = b.getAttribute('data-durum'); ciz(); }
  });
  $('yenile').addEventListener('click', async function (e) {
    e.target.disabled = true;
    try { await yukle(); bildir(''); } catch (hata) { bildir(hata.message); }
    e.target.disabled = false;
  });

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

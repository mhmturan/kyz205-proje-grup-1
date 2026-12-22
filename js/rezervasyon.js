/* ==========================================================================
   AURUM — rezervasyon.js
   rezervasyon.html (bilgi formu) ve rezervasyonlarim.html (liste + iptal)
   Kurallar js/siniflar/ içindedir; bu dosya yalnızca arayüzü yönetir.
   ========================================================================== */
(function () {
  'use strict';

  var api = new OTEL.ApiIstemcisi();
  var p = new URLSearchParams(window.location.search);
  var fmtTL = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 });
  var fmtTarih = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

  function tl(n) { return fmtTL.format(n) + ' ₺'; }
  function tarih(iso) { return fmtTarih.format(new Date(iso + 'T00:00:00Z')); }
  function kisiler(yetiskin, cocuk) {
    return yetiskin + ' Yetişkin' + (cocuk ? ', ' + cocuk + ' Çocuk' : '');
  }
  function esc(str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* Beklenen hataların mesajı kullanıcıya gösterilir, gerisi konsola düşer */
  function hataMetni(e) {
    if (e instanceof OTEL.RezervasyonHatasi) return e.message;
    console.error(e);
    return 'Beklenmeyen bir hata oluştu. Lütfen tekrar deneyin.';
  }

  /* Bu tarayıcıda yapılan rezervasyonların [{kod, eposta}] listesi; asıl kayıt
     veritabanındadır. Depolama kapalıysa kayıtlar kod + e-posta ile bulunur. */
  var ANAHTAR = 'aurum.kodlar';
  function kodlariOku() {
    try {
      var liste = JSON.parse(localStorage.getItem(ANAHTAR));
      return Array.isArray(liste) ? liste.filter(function (k) { return k && k.kod; }) : [];
    } catch (e) { return []; }
  }
  function koduSakla(r) {
    var liste = kodlariOku().filter(function (k) { return k.kod !== r.kod; });
    liste.push({ kod: r.kod, eposta: r.misafir.eposta });
    try { localStorage.setItem(ANAHTAR, JSON.stringify(liste)); } catch (e) { /* zorunlu değil */ }
  }

  if (document.getElementById('rez-form')) formSayfasi();
  if (document.getElementById('rez-liste')) listeSayfasi();


  /* ---- 1. BİLGİ FORMU ---- */
  function formSayfasi() {
    var form = document.getElementById('rez-form');
    var uyari = document.getElementById('rez-hata');
    var yetiskin = Math.max(1, parseInt(p.get('yetiskin'), 10) || 2);
    var cocuk = Math.min(6, Math.max(0, parseInt(p.get('cocuk'), 10) || 0));
    var konaklama, aralik;

    try {
      var kayit = AURUM.suitBul(p.get('suit'));
      if (!kayit) throw new OTEL.BulunamadiHatasi('Seçilen süit bulunamadı.');
      konaklama = OTEL.Konaklama.olustur(kayit);
      aralik = new OTEL.TarihAraligi(p.get('giris'), p.get('cikis'));
      var engel = aralik.rezervasyonEngeli(OTEL.TarihAraligi.bugun());
      if (engel) throw new OTEL.GecersizBilgiHatasi(engel, 'tarih');
      if (!konaklama.kapasiteUygunMu(yetiskin + cocuk)) {
        throw new OTEL.GecersizBilgiHatasi(konaklama.ad + ' en fazla ' + konaklama.kapasite + ' kişi ağırlar.');
      }
    } catch (e) {
      document.getElementById('notfound').hidden = false;
      document.getElementById('notfound-metin').textContent = hataMetni(e);
      return;
    }
    document.getElementById('rez-root').hidden = false;

    var gecelik = konaklama.gecelikFiyat();
    document.getElementById('rez-ozet').innerHTML =
      '<h2 class="rez-ozet__ad">' + esc(konaklama.ad) + '</h2>' +
      '<p class="rez-ozet__tur">' + esc(konaklama.tanitim()) + '</p>' +
      '<div class="book-card__rows">' +
        '<div class="book-row"><span>Giriş</span><b>' + tarih(aralik.giris) + '</b></div>' +
        '<div class="book-row"><span>Çıkış</span><b>' + tarih(aralik.cikis) + '</b></div>' +
        '<div class="book-row"><span>Misafir</span><b>' + kisiler(yetiskin, cocuk) + '</b></div>' +
      '</div>' +
      '<div class="book-card__totals">' +
        '<div class="total-row"><span>' + tl(gecelik) + ' × ' + aralik.gece + ' gece</span></div>' +
        '<div class="total-row total-row--sum"><span>Toplam</span><b>' + tl(gecelik * aralik.gece) + '</b></div>' +
      '</div>' +
      '<p class="book-card__note">Ödeme girişte alınır.<br>' +
        '<a class="book-card__change" href="index.html?' + esc(p.toString()) + '#booking-form">Tarih veya misafir değiştir</a></p>';

    /* Çocuk yaşları aramadan gelir; eksikse burada tamamlanır */
    var yaslar = (p.get('yaslar') || '').split(',');
    var html = '';
    for (var i = 0; i < cocuk; i++) {
      var secenek = '<option value="">Yaş seçin</option>';
      for (var y = 0; y <= 17; y++) {
        secenek += '<option value="' + y + '"' + (yaslar[i] === String(y) ? ' selected' : '') + '>' + y + '</option>';
      }
      html += '<div><label class="field-label" for="yas-' + i + '">' + (i + 1) + '. çocuğun yaşı</label>' +
              '<select class="field" id="yas-' + i + '" data-yas>' + secenek + '</select></div>';
    }
    document.getElementById('rez-yaslar').innerHTML = html;

    /* Üye girişi varsa boş alanlar hesaptan dolar; hata olursa form elle doldurulur */
    api.hesabim().then(function (h) {
      Object.keys(h.uye || {}).forEach(function (ad) {
        if (!form.elements[ad].value) form.elements[ad].value = h.uye[ad];
      });
    }).catch(function (hata) { console.error(hata); });

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      uyari.hidden = true;
      form.querySelectorAll('[aria-invalid]').forEach(function (el) { el.removeAttribute('aria-invalid'); });
      var secimler = Array.from(form.querySelectorAll('[data-yas]'));

      var dugme = form.querySelector('[type="submit"]');
      dugme.disabled = true;                 /* Çift tıklama iki istek göndermesin */
      try {
        var bilgi = { ad: form.elements.ad.value, soyad: form.elements.soyad.value,
                      eposta: form.elements.eposta.value, telefon: form.elements.telefon.value };
        new OTEL.Misafir(bilgi);             /* Hatalı alan sunucuya gitmeden bildirilir */
        var r = await api.olustur({
          konaklamaId: konaklama.id, giris: aralik.giris, cikis: aralik.cikis,
          yetiskin: yetiskin,
          cocukYaslari: secimler.map(function (s) { return parseInt(s.value, 10); }),
          misafir: bilgi
        });
        koduSakla(r);
        /* replace: geri tuşu gönderilmiş forma dönmesin */
        window.location.replace('rezervasyonlarim.html?yeni=' + encodeURIComponent(r.kod));
      } catch (hata) {
        dugme.disabled = false;
        uyari.textContent = hataMetni(hata);
        uyari.hidden = false;
        var alan = hata.alan === 'yaslar'
          ? secimler.find(function (s) { return s.value === ''; })
          : hata.alan && form.elements[hata.alan];
        if (alan) { alan.setAttribute('aria-invalid', 'true'); alan.focus(); }
        else uyari.scrollIntoView({ block: 'center' });
      }
    });
  }


  /* ---- 2. REZERVASYONLARIM ---- */
  function listeSayfasi() {
    var liste = document.getElementById('rez-liste');
    var mesaj = document.getElementById('rez-mesaj');
    var sorgu = document.getElementById('rez-sorgu');
    var kayitlar = [];

    function bildir(metin, basarili) {
      mesaj.textContent = metin;
      mesaj.classList.toggle('rez-alert--ok', !!basarili);
      mesaj.hidden = false;
    }

    function kart(r) {
      var yan = '<p class="rez-kart__tutar">' + tl(r.toplam()) + '</p>';
      if (!r.aktifMi) yan += '<p class="rez-kart__not">İptal edildi</p>';
      else if (r.iptalEdilebilirMi(OTEL.TarihAraligi.bugun())) {
        yan += '<button class="btn btn--outline btn--sm" type="button" data-iptal="' + esc(r.kod) + '" ' +
               'aria-label="' + esc(r.konaklamaAdi + ' rezervasyonunu iptal et') + '">İptal Et</button>';
      } else yan += '<p class="rez-kart__not">Çevrimiçi iptal süresi doldu.</p>';

      return '<article class="rez-kart' + (r.aktifMi ? '' : ' rez-kart--iptal') + '"><div>' +
        '<p class="rez-kart__kod">' + esc(r.kod) + '</p>' +
        '<h2 class="rez-kart__ad">' + esc(r.konaklamaAdi) + '</h2>' +
        '<p class="rez-kart__bilgi">' + tarih(r.aralik.giris) + ' – ' + tarih(r.aralik.cikis) +
          ' · ' + r.aralik.gece + ' gece · ' + kisiler(r.yetiskin, r.cocukYaslari.length) + '</p>' +
        '<p class="rez-kart__bilgi">' + esc(r.misafir.tamAd()) + ' · ' + esc(r.misafir.eposta) +
          ' · ' + esc(r.misafir.telefon) + '</p>' +
        '</div><div class="rez-kart__yan">' + yan + '</div></article>';
    }

    /* Yakın girişten uzağa sıralı */
    function ekle(r) {
      kayitlar = kayitlar.filter(function (k) { return k.kod !== r.kod; });
      kayitlar.push(r);
      kayitlar.sort(function (a, b) { return a.aralik.giris.localeCompare(b.aralik.giris); });
      liste.innerHTML = kayitlar.map(kart).join('');
    }

    liste.addEventListener('click', async function (e) {
      var btn = e.target.closest('[data-iptal]');
      if (!btn) return;
      var kod = btn.getAttribute('data-iptal');
      if (!window.confirm(kod + ' kodlu rezervasyon iptal edilsin mi?')) return;
      var r = kayitlar.find(function (k) { return k.kod === kod; });
      btn.disabled = true;
      try {
        ekle(await api.iptalEt(kod, r.misafir.eposta));
        bildir(kod + ' kodlu rezervasyon iptal edildi.', true);
      } catch (hata) {
        btn.disabled = false;
        bildir(hataMetni(hata));
      }
    });

    sorgu.addEventListener('submit', async function (e) {
      e.preventDefault();
      var dugme = sorgu.querySelector('[type="submit"]');
      dugme.disabled = true;
      try {
        var r = await api.sorgula(sorgu.elements.kod.value, sorgu.elements.eposta.value);
        koduSakla(r);
        ekle(r);
        document.getElementById('rez-bos').hidden = true;
        mesaj.hidden = true;
        sorgu.reset();
      } catch (hata) { bildir(hataMetni(hata)); }
      dugme.disabled = false;
    });

    var yeni = p.get('yeni');
    if (/^AUR-[A-Z2-9]{8}$/.test(yeni || '')) {
      bildir('Rezervasyonunuz oluşturuldu. Rezervasyon kodunuz: ' + yeni + ' — kodu not edin.', true);
      /* Yenilemede aynı mesaj tekrar çıkmasın */
      history.replaceState(null, '', window.location.pathname);
    }

    var sakli = kodlariOku();
    var bos = document.getElementById('rez-bos');
    api.hesabim().then(function (h) {
      h.rezervasyonlar.forEach(ekle);
      bos.hidden = kayitlar.length > 0 || sakli.length > 0;
    }).catch(function (hata) {
      bos.hidden = sakli.length > 0;
      bildir(hataMetni(hata));
    });
    Promise.allSettled(sakli.map(function (k) { return api.sorgula(k.kod, k.eposta); }))
      .then(function (sonuclar) {
        var hata = null;
        sonuclar.forEach(function (s) { if (s.value) ekle(s.value); else hata = s.reason; });
        if (hata) bildir(hataMetni(hata));
      });
  }
})();

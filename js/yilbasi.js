/* ==========================================================================
   AURUM — yilbasi.js
   Yılbaşı teması: kar yağışı · ışık zinciri · çam dalları · geri sayım
   --------------------------------------------------------------------------
   Bağımsız çalışır; diğer dosyalar bu dosyayı bilmez. Kaldırmak için HTML
   sayfalarındaki yilbasi.css ve yilbasi.js satırlarını silmek yeterlidir.
   ========================================================================== */
(function () {
  'use strict';

  var kok = document.documentElement;
  var azHareket = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function ekle(ebeveyn, etiket, sinif, basa) {
    var el = document.createElement(etiket);
    el.className = sinif;
    if (basa) ebeveyn.insertBefore(el, ebeveyn.firstChild);
    else ebeveyn.appendChild(el);
    return el;
  }


  /* ---- 1. SÜSLER ---- */
  var header = document.getElementById('site-header');
  if (header) {
    var isik = ekle(header, 'div', 'yb-isik', true);
    isik.setAttribute('aria-hidden', 'true');
    isik.innerHTML = '<i></i><i></i><i></i>';
  }

  var hero = document.getElementById('hero');
  if (hero) {
    ['sol', 'sag'].forEach(function (yon) {
      ekle(hero, 'div', 'yb-dal yb-dal--' + yon).setAttribute('aria-hidden', 'true');
    });
  }


  /* ---- 2. GERİ SAYIM — aralıkta sayar, ocakta kutlar, diğer aylarda görünmez ---- */
  function sayaciKur() {
    var simdi = new Date();
    var ay = simdi.getMonth();
    if (ay !== 11 && ay !== 0) return;

    var kap = document.querySelector('.hero-ui__content') ||
              (document.getElementById('cards') && document.querySelector('.page-head .container'));
    if (!kap) return;

    var yil = simdi.getFullYear() + (ay === 11 ? 1 : 0);
    var hedef = new Date(yil, 0, 1).getTime();
    var kutu = document.createElement('div');
    kutu.className = 'yb-sayac';
    kutu.innerHTML = '<span></span>' +
      (hero ? '<a href="suitler.html?kategori=eylul-firsatlari">Yılbaşı Fırsatları</a>' : '');
    /* Liste sayfasında arama çubuğunun üstünde durur */
    kap.insertBefore(kutu, kap.querySelector('#booking-form'));

    var metin = kutu.firstChild;
    var zaman = null;
    function iki(n) { return (n < 10 ? '0' : '') + n; }
    function yaz() {
      var kalan = Math.floor((hedef - Date.now()) / 1000);
      if (kalan <= 0) {
        metin.innerHTML = '<b>Mutlu yıllar!</b> ' + yil + ' yılına hoş geldiniz.';
        clearInterval(zaman);
        return;
      }
      metin.innerHTML = yil + ' yılına <b>' + Math.floor(kalan / 86400) + '</b> gün <b>' +
        iki(Math.floor(kalan / 3600) % 24) + ':' + iki(Math.floor(kalan / 60) % 60) + ':' +
        iki(kalan % 60) + '</b> kaldı';
    }
    zaman = setInterval(yaz, 1000);
    yaz();
  }
  sayaciKur();


  /* ---- 3. KAR ---- */
  if (azHareket) return;             /* Hareket azaltma açıksa kar hiç kurulmaz */

  var tuval = ekle(document.body, 'canvas', 'yb-kar');
  tuval.setAttribute('aria-hidden', 'true');
  var c = tuval.getContext('2d');
  if (!c) { tuval.remove(); return; }

  var en = 0, boy = 0, taneler = [], kare = 0, onceki = 0, sonKaydirma = 0;

  /* Tane bir kez çizilir, sonra kopyalanır: her karede gradyan hesaplanmaz */
  var tane = document.createElement('canvas');
  tane.width = tane.height = 32;
  var t = tane.getContext('2d');
  var g = t.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.85)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  t.fillStyle = g;
  t.fillRect(0, 0, 32, 32);

  function yeniTane() {
    var derinlik = Math.random();    /* 0 = uzak, 1 = yakın */
    return {
      x: Math.random() * en, y: Math.random() * boy, derinlik: derinlik,
      cap: 3 + derinlik * derinlik * 8,
      hiz: 22 + derinlik * 48,
      salinim: 8 + Math.random() * 18,
      faz: Math.random() * 6.28,
      opaklik: 0.3 + derinlik * 0.5
    };
  }

  function boyutla() {
    var oran = Math.min(window.devicePixelRatio || 1, 1.5);
    en = window.innerWidth;
    boy = window.innerHeight;
    tuval.width = en * oran;
    tuval.height = boy * oran;
    c.setTransform(oran, 0, 0, oran, 0, 0);
    /* Ekran büyüdükçe artar; ana sayfada biraz daha yoğun */
    var adet = Math.min(hero ? 150 : 90, Math.round(en * boy / (hero ? 8500 : 14000)));
    while (taneler.length < adet) taneler.push(yeniTane());
    taneler.length = adet;
  }

  function ciz(an) {
    kare = requestAnimationFrame(ciz);
    var dt = Math.min((an - onceki) / 1000, 0.05);
    onceki = an;
    var kaydirma = window.scrollY - sonKaydirma;
    sonKaydirma = window.scrollY;

    c.clearRect(0, 0, en, boy);
    for (var i = 0; i < taneler.length; i++) {
      var k = taneler[i];
      /* Yakın taneler kaydırmayla daha çok oynar: derinlik hissi */
      k.y += k.hiz * dt - kaydirma * k.derinlik * 0.25;
      k.faz += dt * 0.8;
      if (k.y > boy + 12) { k.y = -12; k.x = Math.random() * en; }
      else if (k.y < -12) k.y = boy + 12;
      c.globalAlpha = k.opaklik;
      c.drawImage(tane, k.x + Math.sin(k.faz) * k.salinim, k.y, k.cap, k.cap);
    }
  }

  var acik = true;
  try { acik = localStorage.getItem('aurum-kar') !== 'kapali'; } catch (e) { /* Depolama kapalı */ }

  function uygula() {
    cancelAnimationFrame(kare);
    kok.classList.toggle('yb-duraklat', !acik);
    dugme.setAttribute('aria-pressed', String(acik));
    dugme.title = acik ? 'Kar efektini kapat' : 'Kar efektini aç';
    if (acik && !document.hidden) {
      onceki = performance.now();
      sonKaydirma = window.scrollY;
      kare = requestAnimationFrame(ciz);
    } else if (!acik) c.clearRect(0, 0, en, boy);
  }

  var dugme = ekle(document.body, 'button', 'yb-dugme');
  dugme.type = 'button';
  dugme.setAttribute('aria-label', 'Kar efekti');
  dugme.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 3.5l3 3 3-3M9 20.5l3-3 3 3M3 11l4-1-1-4M21 13l-4 1 1 4M3 13l4 1-1 4M21 11l-4-1 1-4"/></svg>';
  dugme.addEventListener('click', function () {
    acik = !acik;
    try { localStorage.setItem('aurum-kar', acik ? 'acik' : 'kapali'); } catch (e) { /* Depolama kapalı */ }
    uygula();
  });

  window.addEventListener('resize', boyutla);
  document.addEventListener('visibilitychange', uygula);   /* Arka planda çalışmasın */
  boyutla();
  uygula();
})();

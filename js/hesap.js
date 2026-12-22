/* AURUM — hesap.js : üst menüdeki hesap bağlantısı ve giris.html
   Oturum HttpOnly çerezdedir. Tarayıcıda yalnızca "oturum açık" işareti durur;
   menü yazısını değiştirmeye yarar, yetki vermez. */
(function () {
  'use strict';

  var ISARET = 'aurum.uye';
  function isaretle(acik) {
    try { if (acik) localStorage.setItem(ISARET, '1'); else localStorage.removeItem(ISARET); } catch (e) { /* zorunlu değil */ }
    menuyuYaz(acik);
  }
  function menuyuYaz(acik) {
    document.querySelectorAll('[data-hesap]').forEach(function (a) { a.textContent = acik ? 'Hesabım' : 'Giriş Yap'; });
  }
  var acikMi = false;
  try { acikMi = localStorage.getItem(ISARET) === '1'; } catch (e) { /* depolama kapalı */ }
  menuyuYaz(acikMi);

  if (!document.getElementById('hesap')) return;

  var api = new OTEL.ApiIstemcisi();
  var $ = function (id) { return document.getElementById(id); };
  var formlar = { giris: $('giris-formu'), kayit: $('kayit-formu') };

  function bildir(metin, basarili) {
    $('hesap-mesaj').textContent = metin || '';
    $('hesap-mesaj').classList.toggle('rez-alert--ok', !!basarili);
    $('hesap-mesaj').hidden = !metin;
  }
  function hataMetni(e) {
    if (e instanceof OTEL.RezervasyonHatasi) return e.message;
    console.error(e);
    return 'Beklenmeyen bir hata oluştu. Lütfen tekrar deneyin.';
  }

  function sekme(ad) {
    Object.keys(formlar).forEach(function (k) { formlar[k].hidden = k !== ad; });
    document.querySelectorAll('[data-sekme]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-sekme') === ad));
    });
  }

  function goster(uye) {
    isaretle(!!uye);
    $('hesap-disari').hidden = !!uye;
    $('hesap-iceri').hidden = !uye;
    $('hesap-baslik').textContent = uye ? 'Hesabım' : 'Giriş yap veya üye ol';
    if (!uye) return;
    $('hesap-ad').textContent = uye.ad + ' ' + uye.soyad;
    $('hesap-bilgi').textContent = uye.eposta + ' · ' + uye.telefon;
  }

  document.querySelectorAll('[data-sekme]').forEach(function (b) {
    b.addEventListener('click', function () { bildir(''); sekme(b.getAttribute('data-sekme')); });
  });

  Object.keys(formlar).forEach(function (islem) {
    var form = formlar[islem];
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      form.querySelectorAll('[aria-invalid]').forEach(function (el) { el.removeAttribute('aria-invalid'); });
      var dugme = form.querySelector('[type="submit"]');
      dugme.disabled = true;
      try {
        var uye = await api.uye(islem, Object.fromEntries(new FormData(form)));
        form.reset();
        goster(uye);
        bildir(islem === 'kayit' ? 'Hesabınız oluşturuldu.' : 'Giriş yapıldı.', true);
        window.scrollTo(0, 0);
      } catch (hata) {
        bildir(hataMetni(hata));
        var alan = hata.alan && form.elements[hata.alan];
        if (alan) { alan.setAttribute('aria-invalid', 'true'); alan.focus(); }
      }
      dugme.disabled = false;
    });
  });

  $('hesap-cikis').addEventListener('click', async function (e) {
    e.target.disabled = true;
    try {
      /* Ortak bilgisayarda hesabın rezervasyonları tarayıcıda kalmasın */
      var kodlar = (await api.hesabim()).rezervasyonlar.map(function (r) { return r.kod; });
      await api.uye('cikis');
      try {
        var sakli = JSON.parse(localStorage.getItem('aurum.kodlar')) || [];
        localStorage.setItem('aurum.kodlar', JSON.stringify(sakli.filter(function (k) { return !kodlar.includes(k.kod); })));
      } catch (yok) { /* depolama kapalı */ }
      goster(null);
      sekme('giris');
      bildir('Çıkış yapıldı.', true);
    } catch (hata) { bildir(hataMetni(hata)); }
    e.target.disabled = false;
  });

  sekme('giris');
  api.hesabim().then(function (h) { goster(h.uye); }, function (hata) { goster(null); bildir(hataMetni(hata)); });
})();

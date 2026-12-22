# AURUM — Değişiklik Günlüğü ve Dokümantasyon Kontrol Listesi

Bu belge, Başkent Üniversitesi **KYZ205 (Grup 1)** projesi kapsamında yapılan
dokümantasyon, erişilebilirlik ve bakım düzenlemelerini kayıt altında tutmak
için oluşturulmuştur.

## Değişiklik Günlüğü (Changelog)

### 2026-12-22 — Üyelik

- `giris.html`: üye olma, giriş, çıkış; üst menüde hesap bağlantısı.
- Oturum açıkken yapılan rezervasyonlar hesapta görünür, form bilgileri hazır gelir.
- 1 yeni test eklendi (toplam 34).

### 2026-12-22 — Yönetim Paneli

- `yonetim.html`: şifreyle giriş, rezervasyon özeti, arama, durum filtresi ve iptal.
- Yönetim uç noktaları (`api/yonetim-*.js`) ve oturum denetimi (`sunucu/yonetici.js`) eklendi.
- 3 yeni test eklendi (toplam 33).

### 2026-12-22 — Güvenlik ve Hata Düzeltmeleri

- Liste ve detay sayfalarında adres satırındaki tarih üzerinden kod çalıştırılabilmesi (XSS) engellendi.
- Güvenlik başlıkları ve saatlik istek sınırı eklendi; rezervasyon en fazla 1 yıl sonrasına yapılabiliyor.
- Bozuk girdilerin sunucu hatasına (500) yol açması düzeltildi.
- Geçmiş tarih, kapasite ve 30 gece sınırı form açılmadan bildiriliyor.
- Orta genişlikteki ekranlarda süit kartlarının daralması düzeltildi.

### 2026-12-21 — Dokümantasyon ve Erişilebilirlik Düzenlemeleri

- **`README.md`**
  - Yerel geliştirme (`.pglite/` geçici veri klasörü) ve manuel akış kontrol notları eklendi.
  - Arama parametreleri ve 7 günlük iptal kuralı için gözden geçirme notu düşüldü.
- **`index.html`**
  - Destinasyon seçicisindeki Türkçe yazım hatası (`Nerde` → `Nerede`) düzeltildi.
  - Mobil menü, takvim paneli, misafir paneli ve bülten formuna açıklayıcı mimari yorumlar eklendi.
  - Alt bilgi (footer) sosyal medya bağlantılarına ekran okuyucu uyumlu `aria-label` nitelikleri eklendi.
- **`css/style.css`**
  - Klavye odağı (`:focus-visible`) çizgi kalınlığı `1px` → `2px` olarak güncellendi (daha belirgin odak halkası).
  - Form alanlarına (`.field:focus`) koyu temada seçilebilirliği artıran altın dış halka (`box-shadow`) eklendi.
  - `prefers-reduced-motion` bloğuna `will-change: auto;` eklenerek gereksiz GPU katmanı kullanımı önlendi.

## Manuel Test ve Kontrol Listesi

Teslim ve sunum öncesinde aşağıdaki adımların tarayıcıda doğrulanması önerilir:

- [ ] `index.html`: Giriş videosu, üst menü ve mobil menü açılıp kapanma kontrolü
- [ ] `index.html`: Destinasyon, tarih aralığı (iki ay / tek ay) ve misafir/çocuk yaşı seçimi
- [ ] `suitler.html`: Kategori, fiyat, kapasite, manzara ve özellik filtreleme ile sıralama
- [ ] `suit-detay.html`: Fotoğraf galerisi, tam ekran görünüm ve indirimli fiyat özeti
- [ ] `rezervasyon.html`: Eksik/hatalı bilgi doğrulaması ve yeni rezervasyon kodu üretimi
- [ ] `rezervasyonlarim.html`: Kod + e-posta ile sorgulama ve 7 gün kuralına göre iptal
- [ ] `yonetim.html`: Hatalı ve doğru şifreyle giriş, arama, iptal ve çıkış
- [ ] `npm test`: 34 otomatik testin gömülü PGlite üzerinde hatasız geçtiğinin doğrulanması

## Rapor (Word) İçin Toplanacak Ekran Görüntüleri

- [ ] Ana sayfa ve arama çubuğu (`index.html`)
- [ ] Süit listesi ve filtreleme sonucu (`suitler.html`)
- [ ] Süit detay ve fiyat özeti (`suit-detay.html`)
- [ ] Rezervasyon formu ve onay ekranı (`rezervasyon.html`)
- [ ] Rezervasyonlarım sorgulama ekranı (`rezervasyonlarim.html`)
- [ ] Terminal `npm test` çıktısı (34/34 test)
- [ ] GitHub commit geçmişi ve UML sınıf diyagramı

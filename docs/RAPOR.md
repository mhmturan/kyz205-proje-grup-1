# AURUM — Proje Görsel Raporu ve Değişiklik Özeti

Başkent Üniversitesi **KYZ205 (Grup 1)** projesi kapsamında uygulamanın temel ekran görüntüleri ve dokümantasyon/erişilebilirlik iyileştirmeleri bu belgede toplanmıştır.

## Ekip

| Üye | Roller |
|-----|--------|
| Serhat Duran | Tasarım Sorumlusu, GitHub Sorumlusu |
| Muhammet Turan Tolu | Test/Kalite Sorumlusu, GitHub Sorumlusu |
| Mustafa Culfa | Dokümantasyon Sorumlusu, GitHub Sorumlusu |

## 1. Arayüz Ekran Görüntüleri

### 1.1 Ana Sayfa ve Arama Çubuğu (`index.html`)
Giriş videosu, üst menü ve destinasyon / tarih / misafir seçim paneli.

![Ana Sayfa](ekran-goruntuleri/01-anasayfa.png)

### 1.2 Süit Listesi ve Filtreleme (`suitler.html`)
Kategori, fiyat, kapasite ve özellik filtreleme ile sıralama görünümü.

![Süit Listesi](ekran-goruntuleri/02-suitler.png)

![Süit Listesi - Devam](ekran-goruntuleri/02-suitler2.png)

### 1.3 Rezervasyon Formu (`rezervasyon.html`)
Misafir bilgileri girişi ve doğrulama ekranı.

![Rezervasyon Formu](ekran-goruntuleri/04-rezervasyon.png)

![Rezervasyon Formu - Devam](ekran-goruntuleri/04-rezervasyon2.png)

### 1.4 Rezervasyonlarım ve İptal (`rezervasyonlarim.html`)
Rezervasyon kodu ve e-posta ile sorgulama ve 7 gün kuralına göre iptal ekranı.

![Rezervasyonlarım](ekran-goruntuleri/05-rezervasyonlarim.png)

## 2. Yapılan Güncellemeler

- **`README.md`:** Yerel geliştirme (`.pglite/`), manuel akış kontrolü ve dokümantasyon gözden geçirme notları eklendi.
- **`index.html`:** `Nerde` → `Nerede` yazım hatası düzeltildi; mobil menü, takvim, misafir paneli ve bülten formuna açıklayıcı yorumlar ile sosyal medya linklerine `aria-label` eklendi.
- **`css/style.css`:** Klavye odağı (`:focus-visible`) `2px` yapıldı, form odaklarına (`.field:focus`) altın dış halka eklendi ve `prefers-reduced-motion` bloğunda `will-change: auto;` tanımlandı.
- **`docs/DEGISIKLIK_GUNLUGU.md`:** Değişiklik günlüğü ve manuel test/kontrol listesi oluşturuldu.

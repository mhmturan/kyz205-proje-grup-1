# AURUM — Otel Rezervasyon Sistemi

Başkent Üniversitesi KYZ205 dersi grup projesi (Grup 1).
Kullanıcının tarih ve misafir sayısına göre süit aradığı, sonuçları filtreleyip
sıraladığı ve seçtiği süitin toplam fiyatını gördüğü, HTML, CSS ve JavaScript ile
yazılmış bir otel rezervasyon arayüzü.

## Ekip

| Üye | Roller |
|-----|--------|
| Serhat Duran | Tasarım Sorumlusu, GitHub Sorumlusu |
| Muhammet Turan Tolu | Test/Kalite Sorumlusu, GitHub Sorumlusu |
| Mustafa Culfa | Dokümantasyon Sorumlusu, GitHub Sorumlusu |

## Özellikler

- Kategori, giriş–çıkış tarihi ve misafir sayısı ile süit arama
- Aralık seçimli takvim: geniş ekranda iki ay, dar ekranda tek ay
- Misafir seçimi: 1–8 yetişkin, 0–6 çocuk; her çocuk için yaş seçimi zorunlu
- 5 kategoride 10 süit ve villa
- Kategori, gecelik fiyat, kapasite, manzara ve oda özelliğine göre filtreleme
- Önerilen, fiyat, misafir puanı ve indirim oranına göre sıralama
- Erken rezervasyon indirimi, gece sayısına göre toplam tutar ve kazanç hesaplama
- Süit detay sayfası: fotoğraf galerisi, tam ekran görüntüleme, koşullar ve benzer süitler
- Filtre ve arama bilgilerinin adres satırında tutulması: sonuç bağlantısı paylaşılabilir, geri/ileri tuşları çalışır
- Eksik tarih, eksik çocuk yaşı ve bulunamayan süit için anlamlı uyarı mesajları
- Kaydırmayla ilerleyen giriş videosu ve bölüm animasyonları
- Mobil menü, klavyeyle kullanım ve azaltılmış hareket (`prefers-reduced-motion`) desteği

## Kullanılan Teknolojiler

| Teknoloji | Nerede |
|-----------|--------|
| **HTML5** | `index.html`, `suitler.html`, `suit-detay.html` |
| **CSS3** | `css/` altında ortak stiller ve bölüm modülleri; renk ve ölçüler `style.css` içindeki CSS değişkenlerinde |
| **JavaScript** | `js/` altında, framework kullanılmadan |
| **GSAP 3.12.5 + ScrollTrigger** | Giriş ve kaydırma animasyonları (CDN üzerinden) |
| **Google Fonts** | Playfair Display (başlıklar), Inter (metinler) |
| **React + Tailwind CSS** | Yalnızca `react-header/` içindeki bağımsız örnek; site bu klasörü kullanmaz |

## Sistem Yapısı

```mermaid
flowchart TD
    subgraph Sayfalar
        A["index.html<br/>Ana sayfa"]
        B["suitler.html<br/>Süit listesi"]
        C["suit-detay.html<br/>Süit detayı"]
    end

    subgraph Betikler
        M["main.js<br/>Arama çubuğu, menü, animasyonlar"]
        L["listing.js<br/>Filtreleme ve sıralama"]
        D["detail.js<br/>Fiyat özeti ve galeri"]
        V[("data.js<br/>Süit kataloğu")]
    end

    A -->|"arama bilgileri"| B
    A -->|"öne çıkan süit"| C
    B -->|"süit, tarih, misafir"| C
    C -->|"seçilen süit ve tarih"| A

    A -.-> M
    B -.-> M
    B -.-> L
    C -.-> M
    C -.-> D
    L --> V
    D --> V
```

Düz oklar sayfalar arası geçişi ve veri okumayı, kesikli oklar sayfanın yüklediği
betikleri gösterir. Bilgiler sayfalar arasında URL parametreleriyle taşınır.

## Proje Yapısı

```
kyz205-proje-grup-1/
├── index.html                    Ana sayfa ve arama çubuğu
├── suitler.html                  Süit listesi, filtreler ve sıralama
├── suit-detay.html               Süit detayı ve fiyat özeti
├── README.md
├── LICENSE                       Apache License 2.0
├── css/
│   ├── style.css                 Ortak değişkenler, tipografi, temel bileşenler
│   ├── header.css                Üst menü ve mobil menü
│   ├── hero.css                  Giriş videosu bölümü
│   ├── datepicker.css            Arama çubuğu, takvim ve misafir paneli
│   ├── heritage.css              Hakkımızda bölümü
│   ├── suites.css                Ana sayfadaki süit kartları
│   ├── gallery.css               Galeri bölümü
│   ├── experiences.css           Deneyimler bölümü
│   ├── listing.css               Süit listesi sayfası
│   ├── detail.css                Süit detay sayfası
│   └── footer.css                Alt bilgi ve bülten formu
├── js/
│   ├── data.js                   Süit kataloğu ve ortak yardımcı fonksiyonlar
│   ├── main.js                   Arama çubuğu, menü ve animasyonlar
│   ├── listing.js                Filtreleme, sıralama ve URL eşitleme
│   └── detail.js                 Detay sayfası, fiyat hesabı ve galeri
├── assets/
│   ├── img/                      Görseller, logo ve favicon
│   └── video/hero.mp4            Giriş videosu
└── react-header/                 Üst menünün bağımsız React/Tailwind sürümü
```

## Kurulum ve Çalıştırma

### Gereksinimler

- Güncel bir web tarayıcısı
- İnternet bağlantısı (animasyon kütüphanesi, yazı tipleri ve deneyim videoları için)

Derleme veya paket kurulumu **gerekmez**.

### Çalıştırma

```bash
git clone https://github.com/mhmturan/kyz205-proje-grup-1.git
```

Klasördeki `index.html` dosyasına çift tıklayın.

Geliştirme sırasında VS Code **Live Server** eklentisi de kullanılabilir.
`python -m http.server` önerilmez: videoda ileri sarmayı desteklemediği için
giriş videosu kaydırmayla ilerlemez.

## Kullanım Kılavuzu

Ana sayfa açılırken kaydırma hareketi önce giriş videosunu ilerletir; video
tamamlanınca sayfa normal şekilde kayar.

### Örnek akış

1. Ana sayfadaki arama çubuğundan **Boğaz Manzaralı Süitler** kategorisini seçin.
2. Üç gecelik bir tarih aralığı ve 2 yetişkin seçip aramayı başlatın.
3. Liste sayfasında sıralamayı **Fiyat (Önce en düşük)** yapın:

| Süit | Gecelik | 3 gece toplam |
|------|--------:|--------------:|
| Executive Suite | 11.250 ₺ | 33.750 ₺ |
| Honeymoon Gold Suite | 16.700 ₺ | 50.100 ₺ |
| Deluxe Suite | 20.000 ₺ | 60.000 ₺ |

4. Executive Suite kartında **İncele** düğmesine basın. Detay sayfasındaki fiyat özeti:

```
%25 Erken Rezervasyon
Liste fiyatı                  14.999 ₺
İndirimli gecelik fiyat       11.250 ₺
11.250 ₺ × 3 gece             33.750 ₺
Erken rezervasyon kazancınız −11.247 ₺
Toplam                        33.750 ₺
```

5. **Rezervasyonu Tamamla** düğmesi, seçilen süit ve tarihlerle ana sayfadaki arama çubuğuna döner.

### Fiyat hesaplama kuralları

| Kural | Değer |
|-------|-------|
| İndirimli gecelik fiyat | liste fiyatı × (100 − indirim) / 100, en yakın 50 ₺'ye yuvarlanır |
| Toplam | indirimli gecelik fiyat × gece sayısı |
| Kazanç | (liste fiyatı − indirimli fiyat) × gece sayısı |

Misafir sayısı ve çocuk yaşları şu an fiyatı etkilemez.

### Filtreleme kuralları

| Filtre | Davranış |
|--------|----------|
| Kategori, kapasite, manzara | Aynı grupta seçilenlerden **herhangi birine** uyan süitler listelenir |
| Oda özellikleri | Seçilen özelliklerin **tümüne** sahip süitler listelenir |
| Gecelik fiyat | İndirimli fiyata göre üst sınır uygulanır; 30.000 ₺ sınırsız anlamına gelir |

### URL parametreleri

| Parametre | Açıklama | Örnek |
|-----------|----------|-------|
| `kategori` | Virgülle ayrılmış kategoriler | `balayi,ozel-havuzlu` |
| `maxfiyat` | Gecelik üst fiyat sınırı | `20000` |
| `sirala` | `fiyat-artan`, `fiyat-azalan`, `puan`, `indirim` | `puan` |
| `giris`, `cikis` | YYYY-AA-GG biçiminde tarihler | `2027-01-10` |
| `yetiskin`, `cocuk` | Misafir sayıları | `2` |
| `suit` | Detay sayfasında açılacak süit | `executive-suite` |

Örnek: `suitler.html?kategori=balayi&sirala=fiyat-artan`

## Mevcut Sınırlamalar

- Proje yalnızca ön yüzden oluşur; sunucu ve veritabanı yoktur.
- Rezervasyon kaydı, ödeme ve gerçek müsaitlik kontrolü yapılmaz.
- Süitler, fiyatlar ve değerlendirme puanları `js/data.js` içindeki örnek verilerdir.
- Bülten formu yalnızca e-posta biçimini denetler, adresi kaydetmez.
- Otomatik test bulunmaz.

## Lisans

[Apache License 2.0](LICENSE)

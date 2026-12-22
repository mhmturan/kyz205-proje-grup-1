# AURUM — Otel Rezervasyon Sistemi

Başkent Üniversitesi KYZ205 dersi grup projesi (Grup 1).
Kullanıcının tarih ve misafir sayısına göre süit aradığı, sonuçları filtreleyip
sıraladığı ve seçtiği süitin toplam fiyatını gördüğü, HTML, CSS ve JavaScript ile
yazılmış bir otel rezervasyon sitesi. Rezervasyon mantığı sınıflarla kurulmuştur;
kayıtlar PostgreSQL veritabanında saklanır. Site Vercel üzerinde çalışacak şekilde hazırlanmıştır.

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
- 5 kategoride 11 süit ve villa (biri Belgrad, Sırbistan'da)
- Kategori, gecelik fiyat, kapasite, manzara ve oda özelliğine göre filtreleme
- Önerilen, fiyat, misafir puanı ve indirim oranına göre sıralama
- Erken rezervasyon indirimi, gece sayısına göre toplam tutar ve kazanç hesaplama
- Misafir bilgileriyle rezervasyon oluşturma ve rezervasyon kodu
- Müsaitlik kontrolü: aynı süit çakışan tarihlerde ikinci kez rezerve edilemez
- Kapasite, geçmiş tarih ve iletişim bilgisi doğrulaması
- Rezervasyonlarım sayfası: kod ve e-posta ile her cihazdan görüntüleme, girişten 7 gün öncesine kadar iptal
- Seçilen tarihlerde dolu olan süitlerin listede işaretlenmesi
- Bülten kaydı
- İsteğe bağlı üyelik: kayıt, giriş, form bilgilerinin hazır gelmesi ve rezervasyonların hesapta toplanması
- Şifreli yönetim paneli: rezervasyonları listeleme, arama, özet bilgiler ve iptal
- Süit detay sayfası: fotoğraf galerisi, tam ekran görüntüleme, koşullar ve benzer süitler
- Filtre ve arama bilgilerinin adres satırında tutulması: sonuç bağlantısı paylaşılabilir, geri/ileri tuşları çalışır
- Eksik tarih, eksik çocuk yaşı ve bulunamayan süit için anlamlı uyarı mesajları
- Kaydırmayla ilerleyen giriş videosu ve bölüm animasyonları
- Yılbaşı teması: kapatılabilir kar efekti, ışık zinciri, çam dalları ve yeni yıl geri sayımı
- Mobil menü, klavyeyle kullanım ve azaltılmış hareket (`prefers-reduced-motion`) desteği

## Kullanılan OOP İlkeleri

| İlke | Nerede |
|------|--------|
| **Soyut sınıf ve kalıtım** | `Konaklama` → `Suit`, `Villa`; `RezervasyonDeposu` → `BellekDeposu`, `PostgresDepo` |
| **Çok biçimlilik** | `tanitim()` süit ve villada farklı çalışır; servis, depo türünü bilmeden `ekle()` ve `bul()` çağırır |
| **Kapsülleme** | Özel (`#`) alanlar; rezervasyonun durumu yalnızca iptal metotlarıyla değişir |
| **Koleksiyonlar** | `RezervasyonServisi` kataloğu, `BellekDeposu` kayıtları `Map` ile tutar |
| **Özel istisnalar** | `RezervasyonHatasi` → `GecersizBilgiHatasi`, `MusaitDegilHatasi`, `BulunamadiHatasi`, `YetkiHatasi` |
| **Kalıcı veri** | `PostgresDepo` kayıtları PostgreSQL veritabanına yazar |

JavaScript'te `abstract` anahtar sözcüğü yoktur; soyut sınıflar doğrudan
üretilmeye çalışıldığında hata verir.

## UML Sınıf Diyagramı

```mermaid
classDiagram
    class Konaklama {
        <<abstract>>
        -id: string
        -ad: string
        -m2: number
        -kapasite: number
        -fiyat: number
        -indirim: number
        +gecelikFiyat() number
        +kapasiteUygunMu(kisi) boolean
        +tanitim()* string
        +olustur(kayit)$ Konaklama
    }
    class Suit {
        +tanitim() string
    }
    class Villa {
        +tanitim() string
    }
    class TarihAraligi {
        -giris: string
        -cikis: string
        +gece: number
        +cakisiyorMu(diger) boolean
        +giriseKalanGun(bugun) number
        +bugun()$ string
    }
    class Misafir {
        -ad: string
        -soyad: string
        -eposta: string
        -telefon: string
        +tamAd() string
        +epostaDenetle(eposta)$ string
    }
    class Rezervasyon {
        +kod: string
        +konaklamaId: string
        +gecelikFiyat: number
        +yetiskin: number
        +cocukYaslari: number[]
        -durum: string
        +toplam() number
        +kazanc() number
        +iptalEdilebilirMi(bugun) boolean
        +iptalEt(bugun) void
        +yoneticiIptalEt(bugun) void
    }
    class RezervasyonDeposu {
        <<abstract>>
        +ekle(rezervasyon)* void
        +bul(kod)* Rezervasyon
        +uyeninkiler(eposta)* Rezervasyon[]
        +tumu()* Rezervasyon[]
        +iptalKaydet(kod)* void
        +doluIdler(aralik)* string[]
    }
    class BellekDeposu {
        -kayitlar: Map
    }
    class PostgresDepo {
        -sorgu: function
    }
    class RezervasyonServisi {
        -katalog: Map
        -depo: RezervasyonDeposu
        +doluIdler(giris, cikis) string[]
        +olustur(istek) Rezervasyon
        +sorgula(kod, eposta) Rezervasyon
        +iptalEt(kod, eposta) Rezervasyon
        +uyeninkiler(eposta) Rezervasyon[]
        +tumu() Rezervasyon[]
        +yoneticiIptalEt(kod) Rezervasyon
    }
    class ApiIstemcisi {
        +doluIdler(giris, cikis) string[]
        +olustur(istek) Rezervasyon
        +sorgula(kod, eposta) Rezervasyon
        +iptalEt(kod, eposta) Rezervasyon
    }
    class RezervasyonHatasi
    class GecersizBilgiHatasi {
        +alan: string
    }
    class MusaitDegilHatasi
    class BulunamadiHatasi
    class YetkiHatasi

    Konaklama <|-- Suit
    Konaklama <|-- Villa
    RezervasyonDeposu <|-- BellekDeposu
    RezervasyonDeposu <|-- PostgresDepo
    Error <|-- RezervasyonHatasi
    RezervasyonHatasi <|-- GecersizBilgiHatasi
    RezervasyonHatasi <|-- MusaitDegilHatasi
    RezervasyonHatasi <|-- BulunamadiHatasi
    RezervasyonHatasi <|-- YetkiHatasi
    Rezervasyon *-- Misafir
    Rezervasyon *-- TarihAraligi
    RezervasyonServisi o-- "*" Konaklama
    RezervasyonServisi --> RezervasyonDeposu : kullanır
    RezervasyonServisi ..> Rezervasyon : oluşturur
    RezervasyonServisi ..> RezervasyonHatasi : fırlatır
    ApiIstemcisi ..> RezervasyonServisi : HTTP
```

## Kullanılan Teknolojiler

| Teknoloji | Nerede |
|-----------|--------|
| **HTML5** | `index.html`, `suitler.html`, `suit-detay.html`, `rezervasyon.html`, `rezervasyonlarim.html`, `giris.html`, `yonetim.html` |
| **CSS3** | `css/` altında ortak stiller ve bölüm modülleri; renk ve ölçüler `style.css` içindeki CSS değişkenlerinde |
| **JavaScript** | `js/` altında, framework kullanılmadan |
| **Vercel Functions (Node.js)** | `api/` altındaki sunucu uç noktaları |
| **PostgreSQL** | Yayında Neon, yerelde ve testlerde gömülü PGlite |
| **Node.js test aracı** | `test/` altındaki birim testleri (`node:test`) |
| **GSAP 3.12.5 + ScrollTrigger** | Giriş ve kaydırma animasyonları (`js/kutuphane/`) |
| **Google Fonts** | Playfair Display (başlıklar), Inter (metinler), IBM Plex Sans (yönetim paneli) |
| **React + Tailwind CSS** | Yalnızca `react-header/` içindeki bağımsız örnek; site bu klasörü kullanmaz |

## Sistem Yapısı

```mermaid
flowchart TD
    A["index.html<br/>Ana sayfa"] -->|"arama bilgileri"| B["suitler.html<br/>Süit listesi"]
    B -->|"süit, tarih, misafir"| C["suit-detay.html<br/>Süit detayı"]
    C -->|"tarih seçilmediyse"| A
    C -->|"tarih seçildiyse"| D["rezervasyon.html<br/>Misafir bilgileri"]
    D -->|"rezervasyon kodu"| E["rezervasyonlarim.html<br/>Kayıtlar ve iptal"]
    B -.->|"müsaitlik"| P["api/<br/>Vercel Functions"]
    C -.->|"müsaitlik"| P
    D -.->|"kayıt"| P
    E -.->|"sorgulama, iptal"| P
    Y["yonetim.html<br/>Yönetim paneli"] -.->|"şifreli oturum"| P
    P --> S["RezervasyonServisi"]
    S --> L[("PostgreSQL")]
```

Arama bilgileri sayfalar arasında URL parametreleriyle taşınır.

## Proje Yapısı

```
kyz205-proje-grup-1/
├── index.html                    Ana sayfa ve arama çubuğu
├── suitler.html                  Süit listesi, filtreler ve sıralama
├── suit-detay.html               Süit detayı ve fiyat özeti
├── rezervasyon.html              Misafir bilgi formu
├── rezervasyonlarim.html         Rezervasyon listesi ve iptal
├── giris.html                    Üye girişi, kayıt ve hesap
├── yonetim.html                  Yönetim paneli
├── package.json                  Bağımlılıklar ve komutlar
├── vercel.json                   Vercel ayarları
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
│   ├── rezervasyon.css           Rezervasyon sayfaları
│   ├── yonetim.css               Yönetim paneli
│   ├── yilbasi.css               Yılbaşı teması (kaldırılabilir)
│   └── footer.css                Alt bilgi ve bülten formu
├── js/
│   ├── data.js                   Süit kataloğu ve ortak yardımcı fonksiyonlar
│   ├── main.js                   Arama çubuğu, menü ve animasyonlar
│   ├── listing.js                Filtreleme, sıralama ve URL eşitleme
│   ├── detail.js                 Detay sayfası, fiyat özeti ve galeri
│   ├── rezervasyon.js            Rezervasyon sayfalarının arayüzü
│   ├── hesap.js                  Üyelik sayfası ve menüdeki hesap bağlantısı
│   ├── yonetim.js                Yönetim panelinin arayüzü
│   ├── yilbasi.js                Kar efekti, süsler ve geri sayım
│   ├── kutuphane/                GSAP kütüphanesi
│   └── siniflar/
│       ├── hatalar.js            Özel hata sınıfları
│       ├── tarih-araligi.js      TarihAraligi
│       ├── konaklama.js          Konaklama, Suit, Villa
│       ├── misafir.js            Misafir
│       ├── rezervasyon.js        Rezervasyon
│       ├── depolar.js            RezervasyonDeposu, BellekDeposu
│       ├── rezervasyon-servisi.js RezervasyonServisi (sunucuda çalışır)
│       └── api-istemcisi.js      ApiIstemcisi (tarayıcıda çalışır)
├── api/
│   ├── musaitlik.js              GET: tarihlerdeki dolu süitler
│   ├── rezervasyon-olustur.js    POST: yeni rezervasyon
│   ├── rezervasyon-sorgula.js    POST: kod ve e-posta ile sorgulama
│   ├── rezervasyon-iptal.js      POST: iptal
│   ├── uye.js                    POST: kayıt, giriş, çıkış
│   ├── hesabim.js                GET: üyenin bilgileri ve rezervasyonları
│   ├── yonetim-giris.js, yonetim-cikis.js  POST: panel oturumu
│   ├── yonetim-liste.js          GET: tüm rezervasyonlar (oturum gerekir)
│   ├── yonetim-iptal.js          POST: otel tarafından iptal (oturum gerekir)
│   └── bulten.js                 POST: bülten kaydı
├── sunucu/
│   ├── veritabani.js             Bağlantı ve tablo kurulumu
│   ├── postgres-depo.js          PostgresDepo
│   ├── uyelik.js                 Üye kaydı ve oturumu
│   ├── yonetici.js               Yönetim paneli oturumu
│   ├── istek-siniri.js          Saatlik istek sınırı
│   ├── uc-nokta.js               İstek denetimi ve hata kodları
│   ├── siniflar.js               Ortak sınıfları sunucuya yükler
│   └── gelistirme.js             Yerel sunucu
├── test/
│   ├── yukle.js                  Sınıfları ve kataloğu testlere yükler
│   ├── model.test.js             Tarih, konaklama ve misafir testleri
│   ├── servis.test.js            Rezervasyon, iptal ve depo testleri
│   └── api.test.js               Uç nokta testleri
├── assets/
│   ├── img/                      Görseller (iki boyutta WebP ve orijinal PNG), logo, favicon
│   └── video/                    Giriş videosu, mobil sürümü ve ilk karesi
└── react-header/                 Üst menünün bağımsız React/Tailwind sürümü
```

## Kurulum ve Çalıştırma

### Yerelde çalıştırma

Node.js 20 veya üzeri ve internet bağlantısı gerekir.

```bash
git clone https://github.com/mhmturan/kyz205-proje-grup-1.git
cd kyz205-proje-grup-1
npm install
npm run dev
```

Tarayıcıda `http://localhost:3000` adresini açın. Veritabanı kurmak gerekmez:
yerel kayıtlar `.pglite/` klasöründeki gömülü PostgreSQL'de tutulur.

`index.html` dosyasına çift tıklamak yeterli değildir; sayfa açılır ama
rezervasyon için sunucu gerekir.

### Vercel'de yayınlama

1. Vercel'de **Add New → Project** ile bu GitHub reposunu içe aktarın ve **Deploy** deyin. Ayarları değiştirmek gerekmez.
2. Projenin **Storage** sekmesinden **Neon (Postgres)** veritabanı oluşturup projeye bağlayın; bölge olarak **Frankfurt** seçin. `DATABASE_URL` değişkeni kendiliğinden eklenir.
3. **Deployments** sekmesinden son sürümü **Redeploy** edin.

Tablolar ilk istekte kendiliğinden oluşturulur.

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

5. **Rezervasyonu Tamamla** düğmesine basın; ad, soyad, e-posta ve telefon girip onaylayın.
6. **Rezervasyonlarım** sayfasında rezervasyon kodunuz görünür; kodu not edin. Başka bir cihazda kod ve e-posta ile kaydı bulabilirsiniz.
7. Girişe en az 7 gün varsa **İptal Et** ile iptal edebilirsiniz.

### Yönetim paneli

`/yonetim.html` adresinden şifreyle açılır; sitede bağlantısı yoktur. Varsayılan şifre `admin123`tür.

Bu şifre herkese açık depoda göründüğü için yalnızca tanıtım amaçlıdır. Gerçek misafir bilgisi girilecekse
Vercel'de **Settings → Environment Variables** bölümünde en az 8 karakterlik `YONETICI_SIFRESI` tanımlayıp
yeniden yayınlayın; tanımlanınca varsayılan şifre geçersiz olur.

- Aktif rezervasyon, şu an konaklayan, 7 gün içinde giriş ve aktif rezervasyon tutarı özeti
- Önümüzdeki 14 gecenin doluluk grafiği
- Kod, misafir, e-posta veya süite göre arama; duruma göre filtreleme
- İptal: 7 gün kuralı uygulanmaz, ancak tamamlanmış konaklama iptal edilemez

### Rezervasyon kuralları

| Kural | Davranış |
|-------|----------|
| Müsaitlik | Aynı süitte tarihler kesişemez; bir rezervasyonun çıkış günü yeni giriş yapılabilir |
| Eşzamanlı istek | Aynı süite aynı anda gelen isteklerden yalnızca biri kabul edilir; bunu veritabanı kısıtı sağlar |
| Süre | Çevrimiçi en fazla 30 gece |
| Görüntüleme | Kod ve e-posta birlikte doğru olmalıdır |
| Kapasite | Yetişkin ve çocukların toplamı süit kapasitesini aşamaz |
| Tarih | Giriş bugünden önce ve 1 yıldan sonra olamaz |
| İptal | Girişe en az 7 gün kala yapılabilir; iptal edilen tarihler yeniden açılır |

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

## Güvenlik

- Adres satırından gelen tarihler doğrulanmadan sayfaya yazılmaz (XSS koruması).
- Güvenlik başlıkları `vercel.json` içindedir (CSP, `X-Frame-Options` vb.); yerel sunucu da aynılarını gönderir. Sayfalara satır içi betik veya dış kaynak eklenirse CSP güncellenmelidir.
- Aynı adresten saatte en fazla 30 rezervasyon, 30 iptal, 200 sorgulama, 10 bülten, 30 üyelik ve 10 yönetim girişi isteği kabul edilir. IP adresi açık olarak saklanmaz.
- Üye şifreleri tuzlanmış `scrypt` özetiyle saklanır. Oturum 30 gün süren `HttpOnly` çerezdedir; veritabanında yalnızca anahtarın özeti durur.
- Rezervasyon hesaba e-postayla değil oturumla bağlanır: başkasının e-postasıyla üye olan onun kayıtlarını göremez.
- Yönetim paneli oturumu imzalı, `HttpOnly` ve `SameSite=Strict` çerezdedir; 8 saat sonra veya şifre değişince sona erer.
- Veritabanı sorguları parametrelidir; rezervasyona yalnızca kod ve e-posta birlikte doğruysa ulaşılır.

## Testler

34 test, gerçek PostgreSQL davranışıyla (PGlite) çalışır; dış veritabanı gerekmez:

```bash
npm test
```

| Test dosyası | Test | Kapsam |
|--------------|-----:|--------|
| `model.test.js` | 9 | Gece sayısı, rezervasyon sınırları, tarih çakışması, soyut sınıf, fiyat yuvarlama, misafir doğrulaması |
| `servis.test.js` | 16 | Bellek ve PostgreSQL depolarında tutar, çift ve eşzamanlı rezervasyon, sorgulama, iptal, yönetici işlemleri, geçersiz istekler |
| `api.test.js` | 9 | Uç noktaların tam akışı, hata kodları, bozuk girdiler, istek sınırı, güvenlik başlıkları, yönetim oturumu, üyelik, bülten, yerel sunucu |

## Mevcut Sınırlamalar

- Çevrimiçi ödeme ve onay e-postası yoktur.
- Üyelikte e-posta doğrulaması ve şifre sıfırlama yoktur (e-posta gönderilmediği için).
- Yönetim paneli tek şifreyle çalışır; süit ve fiyat düzenleme yoktur.
- Süitler, fiyatlar ve değerlendirme puanları `js/data.js` içindeki örnek verilerdir.
- Bülten adresleri kaydedilir, ancak bülten gönderimi yoktur.
- Testler rezervasyon sınıflarını ve API'yi kapsar; arayüz için otomatik test yoktur.

## Notlar ve Bakım

- Yerel geliştirmede `.pglite/` klasörü varsayılan olarak geçici veri tutar; test sonrası temiz başlangıç için silinebilir.
- Yeni bir özellik veya stil düzenlemesi yapılmadan önce `suitler.html` ve `rezervasyon.html` akışlarının manuel kontrol edilmesi önerilir.
- Son dokümantasyon gözden geçirmesi: arama parametreleri ve iptal kuralı doğrulandı.
## Lisans

[Apache License 2.0](LICENSE)

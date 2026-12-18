# WMPersonal — Proje ve Çalışma Prensipleri Raporu

**Warframe piyasasını anlamak, karşılaştırmak ve izlemek için kişisel analiz paneli**

Belge tarihi: 28 Ekim 2026 · Proje sürümü: kök paket tanımında 1.0.0 · Dil: Türkçe

Bu rapor, depodaki uygulama kodu ve mevcut testler esas alınarak hazırlanmıştır. Projeyi devralacak geliştiriciler, teknik değerlendirme yapacak kişiler ve projenin işlevlerini öğrenmek isteyen kullanıcılar için README’den daha kapsamlı bir başvuru belgesidir. Örnek fiyatlar açıklama amacıyla üretilmiştir; canlı piyasa verisi değildir. Geliştirme önerileri, uygulanmış özelliklerden ayrı belirtilmiştir.

## İçindekiler

1. [Projeye genel bakış](#1-projeye-genel-bakış)
2. [Çözülen problem ve kullanım senaryoları](#2-çözülen-problem-ve-kullanım-senaryoları)
3. [Teknik mimari ve veri akışı](#3-teknik-mimari-ve-veri-akışı)
4. [Uygulama modülleri ve özellikler](#4-uygulama-modülleri-ve-özellikler)
5. [Piyasa değerleme motoru](#5-piyasa-değerleme-motoru)
6. [Emir defteri senkronizasyonu ve veri güncelliği](#6-emir-defteri-senkronizasyonu-ve-veri-güncelliği)
7. [İstek kuyruğu ve zamanlayıcılar](#7-istek-kuyruğu-ve-zamanlayıcılar)
8. [Relic değerleme modeli](#8-relic-değerleme-modeli)
9. [Kâr ve zaman analizi hesaplamaları](#9-kâr-ve-zaman-analizi-hesaplamaları)
10. [Veritabanı tasarımı](#10-veritabanı-tasarımı)
11. [Fonksiyon ve dosya rehberi](#11-fonksiyon-ve-dosya-rehberi)
12. [HTTP API başvuru tablosu](#12-http-api-başvuru-tablosu)
13. [Kurulum ve yapılandırma](#13-kurulum-ve-yapılandırma)
14. [Örnek kullanım akışı](#14-örnek-kullanım-akışı)
15. [Testler ve doğrulama durumu](#15-testler-ve-doğrulama-durumu)
16. [Mevcut sınırlar ve teknik geliştirme alanları](#16-mevcut-sınırlar-ve-teknik-geliştirme-alanları)
17. [İnternette paylaşım ve yayın yaklaşımı](#17-internette-paylaşım-ve-yayın-yaklaşımı)
18. [Geliştirme yol haritası ve kaynaklar](#18-geliştirme-yol-haritası-ve-kaynaklar)

## 1. Projeye genel bakış

WMPersonal, Warframe oyunundaki takas edilebilir eşyaların piyasa durumunu incelemek için geliştirilmiş, yerelde çalışan bir web uygulamasıdır. Warframe.market verilerini yerel SQLite veritabanıyla birleştirir; eşya fiyatları, alış ve satış ilanları, geçmiş işlem istatistikleri, kullanıcı emirleri ve Void Relic ödülleri için ortak bir çalışma alanı sunar.

Projenin temel yaklaşımı, bir eşyayı tek bir fiyatla temsil etmek yerine farklı ihtiyaçlar için farklı değerler üretmektir. Bir eşyayı hemen satın alma maliyeti, rekabetçi satış fiyatı ve mevcut alıcıya hızlı satış değeri birbirinden ayrılır. Verinin hangi kaynaktan geldiği ve ne kadar güncel olduğu da sonuçla birlikte gösterilir.

Arayüzde Market, User Orders, View User, Favs, Scanner, Profit, Relics, Time Analysis, Alecaframe ve Group Manager olmak üzere on sekme bulunur. Uygulama mevcut haliyle kişisel analiz ve takip kullanımına odaklanır. Oyun içinde otomatik takas yürütme veya Warframe.market üzerinde emir oluşturma işlevi bulunmaz; ticaret mesajı hazırlama ve panoya kopyalama desteği vardır.

| Proje niteliği | Mevcut karşılığı |
|---|---|
| Uygulama tipi | Tarayıcı arayüzü ve Node.js API sunucusu |
| Ana kullanım | Kişisel piyasa takibi, karşılaştırma ve değerleme |
| Kalıcı veri | Yerel SQLite dosyası |
| Veri kaynakları | Warframe.market v2 emir/katalog uçları, v1 istatistikleri, WFCD relic verisi, isteğe bağlı Alecaframe |
| Sonuç yaklaşımı | Hesaplama, veri kaynağı, güncellik ve gerekçe birlikte sunulur |
| Çalışma modeli | İstek üzerine veri toplama, yerel kayıt okuma, iki ayrı arka plan zamanlayıcısı |

## 2. Çözülen problem ve kullanım senaryoları

Piyasadaki en düşük ilan her zaman genel fiyat seviyesini temsil etmez. Tek bir ucuz satıcı, çevrimdışı kullanıcılar, farklı rank seviyeleri veya eski kayıtlar fiyatı yorumlamayı zorlaştırabilir. WMPersonal bu farklılıkları görünür hale getirerek kullanıcının fiyatın anlamını değerlendirmesini kolaylaştırır.

Başlıca kullanım senaryoları şunlardır:

- **Satın alma öncesi kontrol:** En düşük aktif satış ilanını, rekabetçi fiyat kümesini ve geçmiş istatistikleri karşılaştırmak.
- **Satış fiyatı belirleme:** Tek bir ilanın etkisini azaltan Fair Market tahminini ve bu tahminin güven gerekçelerini incelemek.
- **Toplu inceleme:** Arcane, mod, set, parça, NPC/vendor veya özel gruplardaki eşyaları taramak.
- **Kullanıcı karşılaştırması:** Belirli kullanıcıların alış ve satış emirlerini referans kullanıcı emirleriyle karşılaştırmak.
- **Kaynak verimliliği:** Standing maliyeti tanımlı eşyalar için 1.000 standing başına platinum değerini görmek.
- **Relic seçimi:** Eldeki relic’in refinement seviyelerine göre beklenen takas değerini ve Void Trace verimliliğini hesaplamak.
- **İşlem zamanlaması:** Kayıtlı istatistiklerde hangi UTC saatlerinde daha fazla hacim oluştuğunu incelemek.

Bu senaryoların çıktıları karar desteğidir. Gösterilen bir ilan, satıcının anında yanıt vereceği veya işlemin aynı fiyatla tamamlanacağı anlamına gelmez. Benzer biçimde, değerleme puanları gelecekteki getirinin olasılıksal tahmini olarak kalibre edilmiş değildir.

## 3. Teknik mimari ve veri akışı

### 3.1. Teknoloji bileşenleri

| Katman | Teknoloji | Görevi |
|---                    |---                             |---                                                                 |
| Arayüz                | React 19, React DOM            | Sekmeler, tablolar, filtreler, seçimler ve kullanıcı etkileşimleri |
| Geliştirme ve derleme | Vite 8                         | Geliştirme sunucusu ve üretim arayüz çıktısı                       |
| HTTP istemcileri      | Axios, EventSource, Fetch      | JSON istekleri ve akış halinde ilerleme takibi                     |
| Grafikler             | Recharts 3                     | Fiyat ve hacim verilerinin görselleştirilmesi                      |
| API sunucusu          | Express 5, Node.js ES modules  | Yönlendirme, hesaplama ve entegrasyonlar                           |
| Dış veri erişimi      | Undici                         | Warframe.market, WFCD ve Alecaframe HTTP çağrıları                 |
| Veri katmanı          | better-sqlite3 12, SQLite      | Katalog, snapshot, istatistik ve takip kayıtları                   |
| Ortam yapılandırması  | dotenv                         | Başlangıçta ortam değişkenlerinin yüklenmesi                       |
| Testler               | Node.js test runner            | Analiz ve senkronizasyon davranışlarının doğrulanması              |

Sürüm numaraları paket dosyalarındaki ana sürüm ailelerini anlatır. Kurulmuş paketlerin tam sürümleri kilit dosyalarına bağlıdır. 28 Ekim 2026 doğrulamasında Node.js 24.15.0 kullanılmıştır.

### 3.2. Mantıksal akış

```text
Kullanıcı
   |
   v
React arayüzü (frontend/src/App.jsx)
   |
   +-- JSON istekleri --------------------+
   +-- SSE ilerleme bağlantıları ---------+
                                         v
                              Express API (backend/index.js)
                                         |
                  +----------------------+--------------------+
                  v                      v                    v
          Yerel SQLite            Analiz fonksiyonları    Dış veri erişimi
          katalog / emir          piyasa / relic /       Warframe.market
          snapshot / istatistik   kâr / zaman            WFCD / Alecaframe
                  |                      |                    |
                  +----------------------+--------------------+
                                         |
                                         v
                            Kaynağı belirtilen analiz sonucu
```

Arayüz API adresini `frontend/src/api.js` üzerinden alır. Varsayılan adres `http://localhost:3001/api` olup `VITE_API_BASE` ile derleme sırasında değiştirilebilir. Backend’in mevcut portu `backend/index.js` içinde sabit olarak `3001` tanımlıdır.

### 3.3. Başlangıç sırası

Backend başlatıldığında ortam değişkenleri yüklenir; Express ara katmanları ve API router’ları hazırlanır. Ardından `initDb()` tabloları ve başlangıç gruplarını oluşturur; `syncItems()` katalog senkronizasyonunu başlatır. Favori kullanıcı zamanlayıcısı ve yapılandırmaya bağlı piyasa emir zamanlayıcısı hazırlanır, sunucu dinlemeye geçer.

Katalog senkronizasyonu başlangıçta `await` edilmediği için sunucu katalog indirilmesi tamamlanmadan yanıt vermeye başlayabilir. Özellikle ilk kurulumda boş liste görülmesi, katalog senkronizasyonunun henüz bitmemiş olmasından kaynaklanabilir. `/api/health` yalnızca sunucunun yanıt verdiğini gösterir; dış veri kaynaklarının veya kataloğun hazır olduğunu doğrulamaz.

### 3.4. İlerleme akışları

Scanner ve Profit, GET isteği üzerinden SSE kullanır. Time Analysis toplu işlemi ise POST yanıtının akış halinde okunmasıyla izlenir. Backend işlemin başında `start`, işlem sırasında `progress`, sonunda `done` veya iptalde `cancelled` mesajları gönderir. Böylece kullanıcı tüm tarama tamamlanmadan ilerlemeyi görebilir.

## 4. Uygulama modülleri ve özellikler

### 4.1. Market

Market sekmesi eşya arama ve tekil piyasa incelemesinin merkezidir. Kullanıcı bir eşya seçtiğinde legacy fiyat snapshot’ı istenir, kayıtlı fiyat geçmişi okunur ve yerel tam emir defteri analizi alınır. Aynı zamanda `market_view` talep kaydı oluşturulur.

Bu işlem, seçilen eşyanın tam emir defterini her defasında otomatik indirmez. Tam emir defteri için manuel yenileme yapılabilir; otomatik emir zamanlayıcısı açıksa talep daha sonra işlenebilir. Arayüz Buy Now, Fair Market, Recent Sales, Best Bid, güven seviyesi, konfigürasyonlar ve veri yaşı gibi bilgileri sunar. Rank bilgisi olan eşyalar için rank bağlamı ve uygun durumlarda rank 0 / maksimum rank snapshot’ları da kullanılabilir.

### 4.2. User Orders

Girilen Warframe.market kullanıcısının alış ve satış emirleri alınır. Emirler yerel katalogdaki eşya adları ve rank bilgileriyle zenginleştirilir. Kullanıcı emirlerinden eşya analizine geçebilir, sıralama ve filtreleme yapabilir, seçili emirlerden WTS/WTB biçiminde ticaret mesajı hazırlayıp panoya kopyalayabilir.

Mesaj oluşturucu varsayılan 500 karakter sınırını kullanır. Mevcut hesap, sonradan eklenen virgülleri karakter sayımına katmadığı için sınır mutlak bir uzunluk garantisi değildir. Mesaj oyuna veya başka bir kullanıcıya otomatik gönderilmez.

### 4.3. View User

Farklı kullanıcıların emirlerini kartlar halinde incelemeyi ve referans emirlerle karşılaştırmayı sağlar. `evaluateMatch()` aynı eşyanın karşı yöndeki ilk emrini bulur; fiyat ilişkisine göre Good, Acceptable veya Negotiable etiketi üretir. Böylece iki kullanıcının fiyatlarının birbirine göre durumu görünür olur.

Bu karşılaştırma mevcut kodda eşya slug’ı/adı üzerinden yapılır; rank, subtype veya star alanlarını eşleştirme koşuluna katmaz. Farklı konfigürasyonlar için etiketler ayrıca değerlendirilmelidir.

### 4.4. Favs

Favori kullanıcılar SQLite içinde tutulur. Kullanıcı ekleme, silme, manuel yenileme ve referans kullanıcı seçme işlevleri vardır. Favori emirlerinin ayrıntısında aynı rank için canlı legacy snapshot ve son kayıtlar kullanılabilir.

Arka plan görevi favori kullanıcıların emirlerindeki eşyaları çıkarır, `favourite_user_marketplace_items` tablosunu yeniler ve ilgili eşyaların snapshot’larını alır. Bu eşyalardan ortak tarayıcıda kullanılabilen **Fav User Marketplace** grubu oluşur.

### 4.5. Scanner

Seçilen grubu eşya eşya tarayarak legacy `/top` satış fiyatlarından minimum, ortalama, maksimum ve ilan sayısını toplar. Daha önce taranmamış eşyalar önce, ardından snapshot’ı en eski olanlar işlenir. İşlem ilerlemesi ve eşya bazındaki hatalar SSE üzerinden iletilir.

Fair / Buy Now / Confidence ek sütunları yalnızca **fresh** durumundaki kayıtlı tam emir defterinden doldurulur. Bu sütunları doldurmak için her eşyanın tam emir defteri ayrıca indirilmez. Tamamlanan taramada minimum fiyatı en düşük en fazla 25 eşya `scanner` talebi olarak kaydedilir. Standing maliyeti bulunan ürünlerde platinum/1.000 standing karşılaştırması yapılabilir.

### 4.6. Profit

Bir gruptaki eşyalar için tam alış/satış emirlerini ve istatistikleri toplar. Backend limit varsayılanı 50, üst sınırı 200’dür; mevcut arayüz 50 eşya ile çağrı yapar. Başarılı tam emir yanıtı yerel emir deposuna da yazılır. Her rank için edinim değeri, beklenen yeniden satış değeri, hızlı satış değeri, ilan farkı, hacim ve sıralama skoru üretilir.

Profit, Scanner’dan farklı olarak açıkça başlatıldığında seçili gruptaki eşyaların tam emir defterlerini indirir. Bu işlev, otomatik piyasa zamanlayıcısı kapalıyken de çalışır. Mevcut profil hesaplaması rank bazındadır; diğer konfigürasyon alanlarının ayrımı için 16. bölümdeki sınırlar geçerlidir.

### 4.7. Relics

Relic kataloğunu era ve isimle aramayı; ödülleri, refinement olasılıklarını, ödül fiyat kaynaklarını, beklenen platinum değerlerini ve trace verimliliğini incelemeyi sağlar. Veri `POST /api/relics/sync` ile içeri alınır. Relic seçimi, eşleşen ödül eşyaları için `relic_view` talebi oluşturur; tek başına toplu tam emir indirme başlatmaz.

### 4.8. Time Analysis

48h veri ailesindeki kapanmış işlem istatistiklerini UTC saatine ve haftanın gününe göre gruplar. Her zaman dilimi için hacim toplamı, kayıt sayısı, ortalama hacim ve medyanların ortalaması hesaplanır. Toplu analizde minimum hacim ve maksimum snapshot fiyatı filtreleri vardır. En yüksek ortalama hacme sahip saat ve gün öne çıkarılır.

### 4.9. Alecaframe

İsteğe bağlı hesap entegrasyonudur. Yapılandırılmış token veya kullanıcı hash’iyle hesap özeti, platinum/credit/endo değişimleri, işlem kayıtları ve relic envanteri alınabilir. Binary relic envanteri okunabilir kayıtlara dönüştürülür. Entegrasyon kendi kuyruğunu kullanır; istek tamamlandıktan sonra sonraki isteğe yaklaşık 1.050 ms ara verilir.

Bu envanter görünümü ile WFCD temelli Relics değerleme modülü ayrı akışlardır. Alecaframe envanterindeki bütün relic adetlerini EV ile çarparak toplam portföy değeri üretme özelliği mevcut kodda bulunmaz.

### 4.10. Group Manager

Özel grup oluşturma, yeniden adlandırma, silme, tekil veya listelenen eşyaları ekleme ve çıkarma işlevlerini sağlar. Yerleşik gruplar özel gruba kopyalanarak kişiselleştirilebilir. `groups.js` içindeki ortak grup çözümleyicisi sınıflandırılmış eşya gruplarını, NPC/vendor listelerini, özel grupları ve favori kullanıcı pazarını Scanner ve Profit’e sunar.

NPC ve standing eşlemeleri kaynak koddaki sabit listelerdir. Bunlar canlı oyun satıcı kataloğu olarak yorumlanmamalıdır. `customgroups.js` ayrıca kendi syndicate kategori listelerini barındırdığından bütün grup ekranlarının tek bir veri listesinden beslendiği varsayılmamalıdır.

## 5. Piyasa değerleme motoru

### 5.1. Aynı eşyanın farklı piyasaları

Bir eşyanın rank 0 ve rank 5 sürümleri ekonomik olarak farklı olabilir. Benzer ayrım subtype, charges, amberStars ve cyanStars için de geçerlidir. `marketKeyForOrder()` bu alanları eşya slug’ıyla birleştirir; `marketKeyId()` sürüm alanı da içeren kararlı bir JSON anahtarı üretir.

```text
market key = url_name + rank + subtype + charges + amberStars + cyanStars
```

Yerel emir analizi `groupOrdersByMarketKey()` ve `analyzeOrdersByMarketKey()` ile bu anahtarlara göre bölünür. Böylece farklı konfigürasyonların alış ve satış fiyatlarından yapay bir spread üretilmesi önlenir. Genel özet ucunda birden fazla konfigürasyon varsa üst seviye spread boş döndürülür.

### 5.2. Temel değerler

Merkezi motorda `online` ve `ingame` durumundaki ilanlar aktif fiyatlama grubundadır. Çevrimdışı veya bilinmeyen durumdaki kullanıcıların ilanları ayrı sayılır. Buradaki satıcı/alıcı sayıları benzersiz kişi sayısı değil, ilgili ilanların sayısıdır; miktar alanı fiyatları ağırlıklandırmaz.

| Ekran kavramı | Kod alanı | Hesaplama ve anlam |
|---|---|---|
| Buy Now | `executableAsk` | En düşük aktif satış ilanı; o anda görülen edinim fiyatı |
| Fair Market | `competitiveEstimate` | Şüpheli tek düşük ilan ayrıldıktan sonra en ucuz en fazla 5 aktif satış fiyatının medyanı |
| Rekabetçi aralık | `competitiveRange` | Fair Market hesabına giren kümenin en düşük ve en yüksek fiyatı |
| Satıcı medyanı | `sellerMedian` | Bütün aktif satış ilanlarının medyanı |
| Best Bid | `highestActiveBid` | En yüksek aktif alış ilanı |
| Spread | `spread` | `executableAsk - highestActiveBid` |
| Recent Sales | `historical` | Uygun konfigürasyondaki kayıtlı kapanmış işlem istatistiklerinden türetilen özet |

### 5.3. Şüpheli düşük ilan kontrolü

En az üç aktif satış fiyatı varsa ilk fiyat ikinci fiyat ve sonraki fiyat kümesiyle karşılaştırılır. İlk fiyatla ikinci fiyat arasındaki farkın en az `max(5p, ilk fiyatın %50’si)` olması ve ilk fiyatın referans medyanın %70’inden düşük kalması halinde ilk ilan şüpheli kabul edilir.

Bu ilan Buy Now değerinde kalır; Fair Market hesabına katılmaz. Yakın fiyatlı iki ucuz ilan bir küme oluşturduğunda tekil düşük ilan yaklaşımı bunları otomatik olarak dışlamaz.

**Örnek:** Aktif satış fiyatları `10, 30, 31, 32, 33, 34p`, en yüksek alış `24p` olsun. `10p` tekil ve belirgin düşük ilan olarak işaretlenir. Buy Now `10p`, Fair Market `32p`, rekabetçi aralık `30–34p`, spread ise `-14p` olur. Bu değerler aynı soruya cevap vermez: `10p` görünen edinim fiyatıdır, `32p` rekabetçi kümenin merkezidir.

IQR ile uç değer temizleme, dağılım çeyrekleri, ortalama ve medyan gibi yardımcı ölçüler de hesaplanır. Ana Fair Market seçimi IQR sonucu üzerinden yapılmaz; en ucuz rekabetçi küme medyanını kullanır.

### 5.4. Amaca göre fiyat seçimi

`getMarketValue(valuation, purpose, options)` farklı ekranların aynı fiyat dilini kullanmasını sağlar. Sonuç yalnızca sayı içermez; `source`, `confidence`, `freshness`, `ageSeconds` ve gerektiğinde `reason` alanları da döner.

| Amaç | İlk tercih | Alternatif sıra |
|---|---|---|
| `acquire` | Kullanılabilir güncel `executableAsk` | Legacy minimum satış → kullanılamıyor |
| `fair` / `resale` | Kullanılabilir güncel `competitiveEstimate` | Tarihsel medyan → legacy ortalama → kullanılamıyor |
| `liquidate` | Kullanılabilir güncel `highestActiveBid` | Alternatif fiyat üretilmez |
| `historical` | Eşleşen tarihsel medyan | Kullanılamıyor |

Varsayılan seçimde `fresh` ve `aging` tam emir verisi kullanılabilir; `stale` veri ancak açık `allowStale` seçeneğiyle kabul edilir. Scanner’ın ek değerleme sütunları bu ortak kuraldan daha dar davranır ve yalnızca `fresh` veri gösterir. Legacy snapshot ve tarihsel alternatifler için bu seçicide ayrıca bir yaş reddi uygulanmaz; kaynağın alternatif olması güncellik garantisi vermez.

### 5.5. Açıklanabilir güven seviyesi

Güven seviyesi HIGH, MEDIUM, LOW veya VERY_LOW olabilir. Sınıflandırma bir makine öğrenmesi modeli değildir; aşağıdaki kurallarla üst sınırları düşürülen açıklanabilir bir değerlendirmedir:

- Sıfır veya tek aktif satıcı VERY_LOW; iki satıcı en fazla LOW; üç/dört satıcı en fazla MEDIUM üretir.
- Eski tam emir verisi güveni en fazla LOW seviyesinde tutar. `aging` ve diğer fresh dışı durumlar mevcut uygulamada en fazla MEDIUM’a düşer.
- Rekabetçi aralığın tahmine göre genişliği arttıkça güven düşer; tekil düşük ilan da güveni en fazla MEDIUM yapar.
- Geçmiş veri yoksa seviye en fazla MEDIUM olur. Rekabetçi tahminle geçmiş medyan arasındaki büyük fark en fazla LOW’a indirir.
- Aktif alıcı sayısı açıklama gerekçelerine eklenir. Mevcut sınıflandırıcıda spread büyüklüğü veya alıcı bulunmaması tek başına ayrı bir seviye düşürme kuralı değildir.

Bu ayrıntı, “güven” alanının likiditeyi bütünüyle ölçtüğü varsayımını önler. İlanın görünürlük alanı saklanır; merkezi aktif fiyat seçimi ayrıca `visible` filtresi uygulamaz.

## 6. Emir defteri senkronizasyonu ve veri güncelliği

### 6.1. Kayıt yaşam döngüsü

`syncItemOrderBook()` bir eşyanın tam emir listesini alır; `syncItemOrderBookFromOrders()` gelen listeyi doğrular ve transaction içinde kaydeder. Emir kimliği, emir türü, platinum ve sayısal konfigürasyon alanları kontrol edilir; aynı yanıttaki tekrarlanan emir kimlikleri reddedilir.

1. Yeni emirler aktif olarak eklenir ve ilk/son görülme zamanları yazılır.
2. Mevcut emirlerin fiyat, miktar, kullanıcı durumu ve konfigürasyon alanları güncellenir; ilk görülme zamanı korunur.
3. Başarılı yeni yanıtta artık bulunmayan eski emirler pasif yapılır ve `disappeared_at` yazılır.
4. Daha sonra geri dönen emir yeniden aktifleştirilir; ilk görülme bilgisi korunur.
5. Son başarılı senkronizasyon, emir sayısı ve konfigürasyon sayısı kaydedilir.

API hatası kayıtların kaybolduğu biçiminde yorumlanmaz. Başarılı ama boş bir liste ise eski emirlerin tamamını pasif hale getirir. Transaction başarısız olursa o senkronizasyondaki değişiklikler geri alınır. Aynı eşya için eşzamanlı istekler bellekteki ortak promise üzerinden tek dış çağrıyı paylaşır.

Bir emrin kaybolması satışın gerçekleştiğini kanıtlamaz; emir silinmiş veya farklı nedenle listeden çıkmış olabilir. `market_orders_current`, bütün fiyat değişimlerinin geçmişini tutan bir olay günlüğü değildir; güncel durum ve görülme zamanları deposudur.

### 6.2. Güncellik sınıfları

| Durum | Varsayılan kural | Kullanıcı açısından anlamı |
|---|---|---|
| `never_synced` | Başarılı senkronizasyon yok veya zaman geçersiz | Tam emir değerlemesi henüz oluşmamış |
| `fresh` | Veri yaşı 300 saniyeden az | Yakın zamanda alınmış emir defteri |
| `aging` | Veri yaşı 300–1.800 saniye; sınırlar dahil | Kullanılabilir fakat yaşlanmış veri |
| `stale` | Veri yaşı 1.800 saniyeden fazla | Güncel amaçlı seçimde varsayılan olarak kullanılmıyor |

Eşikler ortam değişkenleriyle ayarlanabilir. Yaş, eşyanın son başarılı tam emir senkronizasyonundan hesaplanır; kullanıcının çevrimiçi durumu bu zamanın gözlemidir, kesintisiz canlı durum takibi değildir. `/coverage` ucu katalogda kaç eşyanın senkronize edildiğini ve güncellik dağılımını incelemeyi sağlar.

## 7. İstek kuyruğu ve zamanlayıcılar

### 7.1. Warframe.market kuyruğu

`queueFetch()` kullanan çağrılar tek kuyrukta sıraya alınır. Tamamlanan istekten sonra normalde 340 ms ara verilir; bu nedenle gerçek hız yanıt süresine de bağlıdır. `high`, `normal`, `low` öncelikleri bulunur. Düşük öncelikli bir istek 30 saniye beklediyse sürekli ertelenmesini önlemek için öne alınabilir.

Varsayılan zaman aşımı 15 saniyedir; mevcut uygulamada bu sayaç fetch yanıtı gelene kadarki aşamayı kapsar, gövde okumasının tamamı için ayrı bir son süre oluşturmaz. HTTP 429 ve 5xx yanıtlarında en fazla beş yeniden deneme tanımlıdır. Kod Retry-After, üstel bekleme ve rastgele ek gecikme hesaplar; mevcut zamanlama akışı bu gecikmenin her yeniden denemede kesin uygulanmasını garanti etmez. Bu davranış geliştirme alanı olarak değerlendirilmelidir.

**Kapsam ayrıntısı:** Bütün dış çağrılar bu kuyruğu kullanmaz. `stats.js` içindeki v1 istatistik çağrıları ve istatistik özetinin ek emir isteği doğrudan Undici üzerinden gider. WFCD çağrıları da doğrudandır; Alecaframe ayrı kuyruk kullanır. Dolayısıyla kuyruk aralığı, uygulamanın bütün HTTP trafiğine uygulanmış genel bir hız sınırı değildir.

### 7.2. Favori kullanıcı zamanlayıcısı

`startScheduler()` başlangıçtan yaklaşık 5 saniye sonra favorileri yeniler, ardından 5 dakikada bir tekrarlar. İşlem sürüyorsa yeni tur atlanır. Her favori için kullanıcı emirleri alınır; ilgili eşya listesi güncellenir ve bu eşyaların legacy snapshot’ları toplanır. Favori ekleme/silme veya manuel yenileme de bu akışı çağırabilir.

### 7.3. Talep odaklı tam emir zamanlayıcısı

`startMarketOrderScheduler()` varsayılan olarak kapalıdır; `WMP_MARKET_SCHEDULER_ENABLED=true` olduğunda devreye girer. Amacı bütün kataloğu taramak yerine kullanıcı ilgisi bulunan eşyaları küçük partiler halinde yenilemektir.

| Ayar | Varsayılan davranış |
|---|---|
| Tur aralığı | 15 saniye |
| Tur başına yenileme | 1 eşya |
| Aday değerlendirme sınırı | 10 kayıt |
| Aynı eşya/kaynak talep yazma aralığı | 60 saniye |
| Market/manual kaynağı için en kısa yenileme | 3 dakika |
| Scanner/Profit kaynağı için en kısa yenileme | 15 dakika |
| Diğer kaynaklar için en kısa yenileme | 60 dakika |
| Talep ağırlığının yarılanma süresi | 1 saat |
| Talebin geçerli kalma süresi | 24 saat |
| Başarısızlık sonrası tekrar bekleme | 5 dakikadan başlar, üstel artar, en fazla 1 saat |

Kaynak ağırlıkları manual_refresh için 10, market_view için 8, scanner/profit için 5, favourite için 3’tür. Özel ağırlık verilmemiş `relic_view` gibi diğer kaynaklar 1 kullanır.

```text
öncelik skoru = kaynak ağırlığı × talep yakınlığı × yenileme ihtiyacı × hata cezası
talep yakınlığı = 0,5 ^ (talep yaşı / yarılanma süresi)
hata cezası = 1 / (1 + hata sayısı)
```

Talebi eskimiş, yeniden deneme zamanı gelmemiş veya minimum yenileme aralığı dolmamış adaylar elenir. Durum ve debug uçları hangi eşyanın neden seçildiğini veya elendiğini incelemeyi sağlar. Favori eşyalar da adaydır; burada talep zamanı olarak eklenme tarihi kullanıldığından, favori kaydı süresiz yenileme talebi anlamına gelmez.

## 8. Relic değerleme modeli

### 8.1. Kaynak ve eşleştirme

İçe aktarıcı WFCD’nin `relics.json` ve `info.json` verilerini kullanır. Kaynak adı ve güncelleme zamanı relic kaydında saklanır. Aynı relic’in farklı refinement satırları bir araya getirilir; ödül adı normalize edilerek yerel Warframe.market kataloğundaki ad veya slug ile eşleştirilir.

Eşleştirme `matched`, `unmatched`, `ambiguous`, `non_tradable` durumlarından birini üretir. Benzer görünen bir ödül tahminle başka eşyaya bağlanmaz. Forma / Forma Blueprint takas edilemez olarak işaretlenir. Olasılık yapıları standard, custom veya unsupported olarak sınıflandırılır; kaynakta eksik refinement olasılığı varsa unsupported sayılır.

### 8.2. Standart olasılık ve trace maliyetleri

| Ödül türü | Intact | Exceptional | Flawless | Radiant |
|---|---:|---:|---:|---:|
| Common, her bir ödül | %25,33 | %23,33 | %20 | %16,67 |
| Uncommon, her bir ödül | %11 | %13 | %17 | %20 |
| Rare | %2 | %4 | %6 | %10 |
| Void Trace maliyeti | 0 | 25 | 50 | 100 |

Standart yapı üç common, iki uncommon ve bir rare ödülden oluşur. Yuvarlama nedeniyle toplamın %99,99 veya %100,01 olması toleransla kabul edilir. Hesaplama ödüllerin tablo sırasını varsaymaz; her ödülün kaynak olasılığını kullanır.

### 8.3. Beklenen değer

```text
EV(refinement) = Σ [ödül olasılığı × ödülün takas değeri]
Trace verimliliği = [EV(refinement) - EV(Intact)] / trace maliyeti
```

Ödül fiyatında `resale` amacı kullanılır: güncel rekabetçi tahmin, tarihsel değer, legacy ortalama sırası izlenir. Her ödülün olasılığı, değeri, katkısı ve fiyat kaynağı sonuçta bulunur. Katkılar iki ondalığa yuvarlanır, ardından toplanır; bu nedenle yuvarlamasız bir formülle küçük farklar görülebilir.

**Örnek:** Üç common ödülün her biri `10p`, iki uncommon ödülün her biri `20p`, rare ödül `100p` olsun. Standart olasılıklarla ve mevcut katkı yuvarlamasıyla Intact `13,99p`, Radiant `23,01p` üretir. Radiant artışı `9,02p`, 100 trace başına yuvarlanmış verim `0,09p/trace` olur. Bu, tek açılışın vereceği ödül değildir; aynı koşullar altındaki açılışların beklenen ortalama takas değeridir.

Her durumda Radiant en iyi sonuç değildir. Common ödüller daha değerliyse refinement artırmak beklenen değeri azaltabilir. Uygulama bu nedenle en yüksek EV ile en iyi trace verimliliğini ayrı seçer. Trace verimliliği, trace’in doğrudan alınıp satılabilir bir platinum fiyatı değildir.

### 8.4. Kapsam ve veri boşlukları

Model elde bulunan tek bir relic’in solo açılış değerini hesaplar. Relic edinme görevi, farming süresi, relic satın alma maliyeti, squad ödül seçimi, Radshare/Intshare ve Ducat optimizasyonu hesaplanmaz. Vaulted/current durumu mevcut importer’da `unknown` saklanır.

Fiyatı bulunamayan ödüller EV hesabına sıfır katkı verir; bu durumda sonuç eksik fiyat kapsamıyla birlikte okunmalıdır. Ayrıca mevcut kodda slug’ı boş olan ödülün fiyat seçimi doğrudan `nonTradable` ve `0p` döndürür. İçe aktarıcıda `unmatched` veya `ambiguous` olan takas edilebilir ödüller de bu yola girebildiğinden fiyat kapsamı ve relic güveni olduğundan iyi görünebilir. Gerçekten takas edilemeyen ödül ile eşleşemeyen ödülün ayrılması, yayın öncesi doğruluk iyileştirmeleri arasında yer almalıdır.

## 9. Kâr ve zaman analizi hesaplamaları

### 9.1. Profit metriklerinin anlamı

`buildProfitProfile()` aktif alış ve satış emirlerinden merkezi değerlemeyi kurar; istatistiklerden hacim ve geçmiş fiyat özeti çıkarır.

```text
acquisitionValue = aktif en düşük satış fiyatı
expectedResaleValue = rekabetçi satış tahmini veya uygun alternatif
liquidationValue = aktif en yüksek alış fiyatı
margin = acquisitionValue - liquidationValue
ortalama günlük hacim = kullanılan istatistik hacmi / kayıt sayısı
score = round(margin × yuvarlanmış ortalama günlük hacim)
platinum / 1.000 standing = fiyat × 1.000 / standing maliyeti
```

Buradaki `margin`, mevcut alış ve satış ilanları arasındaki farktır. **En düşük satıştan alıp en yüksek alışa hemen satmanın sonucu bunun ters işaretlisidir.** Örneğin en düşük satış `50p`, en yüksek alış `40p` ise margin `10p`, anlık al-sat farkı `-10p` olur. Uygulamanın pozitif margin veya yüksek score göstermesi, tamamlanmış ya da garantili bir kâr anlamına gelmez.

Mevcut score yeniden satış tahmininden edinim değerini çıkarmaz; spread ile hacmi birleştiren sıralama ölçüsüdür. Bekleme süresi, işlem maliyetleri ve oyuncunun emirlerinin gerçekleşmesi ayrıca modellenmez.

Profit sorgusu `period='90d'` ailesinden **son en fazla 30 kaydı** kullanır. `vol90d`, `avgDaily90d`, `avgMedian90d` alan adları bu nedenle gerçek tam 90 günlük ölçüm garantisi vermez. Geçmiş fiyat, seçilen kayıtların medyanlarının aritmetik ortalamasıdır; ham işlemlerin hacim ağırlıklı medyanı değildir.

### 9.2. Time Analysis metriklerinin anlamı

Zaman analizi her istatistik satırını `getUTCHours()` ve `getUTCDay()` ile sınıflandırır. Bir saat veya gün için `volume` hacim toplamını, `avgVolume` hacmin kayıt sayısına bölümünü, `avgMedian` satır medyanlarının ortalamasını gösterir. “En iyi saat/gün”, en yüksek ortalama hacim ölçüsüne dayanır; en yüksek fiyat veya kâr saatini seçmez.

Yerel veritabanında 48h etiketli kayıtlar yeni veri alındıkça saklanır; sorguda ayrıca bugünden geriye 48 saat filtresi veya eski kayıt temizliği uygulanmaz. Bu nedenle görünümün kapsadığı gerçek zaman aralığı kayıt birikimine bağlı olabilir. Rank seçilmemiş sorgular farklı rank kayıtlarını birlikte alabilir. Toplu istek gövdesindeki `minMargin` alanı mevcut kodda sonuç filtresi olarak kullanılmaz.

## 10. Veritabanı tasarımı

Varsayılan veritabanı proje kökündeki `data.db` dosyasıdır. Yol `WMP_DB_PATH` ile değiştirilebilir. Şema uygulama başlangıcında `CREATE TABLE IF NOT EXISTS` komutları ve sınırlı kolon ekleme geçişleriyle hazırlanır.

| Tablo | İçerik | İlişki veya anahtar |
|---|---|---|
| `items` | Eşya kimliği, slug, ad, görsel, maksimum rank | `id` birincil anahtar |
| `price_snapshots` | Rank bağlamlı min/ortalama/maksimum, ilan sayısı, alınma zamanı | Eşya slug’ı üzerinden geçmiş |
| `item_statistics` | 48h/90d istatistik kayıtları, fiyatlar, hacim | Eşya, rank, dönem, datetime birleşik benzersizlik tanımı |
| `groups`, `group_items` | Başlangıç grup şeması ve üyelikler | Grup kimliği |
| `custom_groups`, `custom_group_items` | Kullanıcının oluşturduğu gruplar | Grup + eşya birleşik anahtar |
| `favourite_users` | Favori kullanıcı slug’ı ve ekleme zamanı | Kullanıcı slug’ı |
| `favourite_user_marketplace_items` | Favori kullanıcıların pazarındaki eşyalar | Kullanıcı + eşya birleşik anahtar |
| `market_orders_current` | Son gözlenen tam emir durumu, konfigürasyon ve görülme zamanları | Emir kimliği; eşya/konfigürasyon ve aktiflik indeksleri |
| `market_order_sync_state` | Son başarılı senkronizasyon ve kapsam sayıları | Eşya slug’ı |
| `market_order_demand` | Eşya/kaynak bazında talep ve ağırlık | Eşya + kaynak birleşik anahtar |
| `market_order_scheduler_state` | Hata sayısı, son hata/başarı ve tekrar zamanı | Eşya slug’ı |
| `relics` | Era, kod, olasılık modeli, kaynak ve destek durumu | Relic kimliği; benzersiz ad |
| `relic_rewards` | Ödül eşleştirmesi ve refinement olasılıkları | Relic + ödül adı birleşik anahtar |

Ana analiz ilişkisi `items.url_name → emir/snapshot/istatistik` biçimindedir. Relic ödülleri `market_url_name` üzerinden bu eşyalara bağlanır. Gruplar ve favori kullanıcı eşyaları aynı slug sistemini kullanır. Bu mantıksal ilişkilerin tamamı veritabanı düzeyinde foreign key olarak tanımlanmış değildir.

`groups` tabloları bulunmasına rağmen Scanner ve Profit için grup çözümleme esas olarak `groups.js`, katalog sınıflandırması ve özel grup tablolarından yapılır. SQLite’daki rank değeri NULL olan istatistiklerde birleşik UNIQUE tanımı tekrar kayıtları her durumda engellemez; tekrar içeri aktarma ve hacim birikimi bakımından bu durum dikkate alınmalıdır.

## 11. Fonksiyon ve dosya rehberi

Aşağıdaki rehber, projenin davranışını taşıyan fonksiyon ailelerini açıklar. Basit biçimlendirme, sıralama ve JSX çizim yardımcıları ilgili dosyaların sorumluluğu altında toplanmıştır.

| Dosya | Başlıca fonksiyonlar | Sorumluluk |
|---|---|---|
| [backend/index.js](../backend/index.js) | Başlangıç ve router bağlama | Sunucu, CORS/JSON katmanları, sağlık ucu ve görevlerin başlatılması |
| [backend/db.js](../backend/db.js) | `initDb`, `getDb`, `seedGroups` | Bağlantı, tablolar, geçişler ve başlangıç grup kayıtları |
| [backend/sync.js](../backend/sync.js) | `syncItems`, `ensureMaxRank`, `fetchPriceSnapshot` | Katalog indirme, rank önbelleği ve legacy snapshot hesaplama |
| [backend/queue.js](../backend/queue.js) | `queueFetch`, `selectNextQueuedRequest`, `queueLength`; retry yardımcıları | Kuyruk, öncelik, zaman aşımı ve yeniden deneme akışı |
| [backend/userFetch.js](../backend/userFetch.js) | `fetchUserOrders` | Kullanıcı adının farklı normalize biçimleriyle emir sorgulama |
| [backend/classify.js](../backend/classify.js) | `classifyItem`; set/parça/mod yardımcıları | Ad/slug anahtar sözcükleriyle ortak sınıflandırma |
| [backend/groups.js](../backend/groups.js) | `listGroupCounts`, `getItemsForGroup`, `getNpcGroupSlugs`, `customGroupLabel`, `getStandingCost`, `getStandingSource` | Grup birleştirme, NPC/vendor ve standing bilgileri |
| [backend/marketAnalysis.js](../backend/marketAnalysis.js) | `mean`, `median`, `removeIqrOutliers`, `priceDistribution`, `bestNMedian`, `detectSuspiciousLowListing` | Sayısal analiz ve düşük ilan denetimi |
| [backend/marketAnalysis.js](../backend/marketAnalysis.js) | `buildMarketValuation`, `getMarketValue`, `classifyMarketConfidence`, `analyzeOrders` | Ana piyasa tahmini, amaca göre seçim ve güven |
| [backend/marketAnalysis.js](../backend/marketAnalysis.js) | `marketKeyForOrder`, `marketKeyId`, `groupOrdersByMarketKey`, `analyzeOrdersByMarketKey` | Ekonomik konfigürasyonların ayrılması |
| [backend/marketAnalysis.js](../backend/marketAnalysis.js) | `platPerKStanding`, `buildProfitProfile` | Standing verimliliği ve Profit profili |
| [backend/marketFreshness.js](../backend/marketFreshness.js) | `marketFreshnessThresholds`, `classifyMarketFreshness` | Eşik okuma ve güncellik sınıflandırması |
| [backend/orderBookSync.js](../backend/orderBookSync.js) | `syncItemOrderBook`, `syncItemOrderBookFromOrders`; normalize yardımcıları | Dış yanıt doğrulama ve transaction ile emir güncelleme |
| [backend/orderBookSync.js](../backend/orderBookSync.js) | `getStoredActiveOrders`, `buildStoredSummary`, `buildStoredAnalysis`, `getStoredMarketCoverage`, `getOrderBookStatus`, `inFlightOrderBookSyncCount` | Kayıtlı veri okuma, değerleme, kapsam ve işlem durumu |
| [backend/scheduler.js](../backend/scheduler.js) | `refreshFavourites`, `startScheduler` | Favorilerin periyodik takibi |
| [backend/marketScheduler.js](../backend/marketScheduler.js) | `calculateSchedulerPriority`, `recordMarketDemand`, `recordMarketDemands`, `getSchedulerCandidates` | Talep yazma ve aday seçme |
| [backend/marketScheduler.js](../backend/marketScheduler.js) | `runMarketSchedulerTick`, `startMarketOrderScheduler`, `stopMarketOrderScheduler`, `cleanupOldMarketDemand`, `getMarketSchedulerStatus`, `getSchedulerDebugRows` | Küçük partili yenileme, tekrar deneme ve gözlemleme |
| [backend/relicSync.js](../backend/relicSync.js) | `buildRewardMarketMap`, `mapRewardToMarketItem`, `groupRelicSourceRows`, `syncRelics` | Relic verisi içe aktarma ve deterministik eşleştirme |
| [backend/relicAnalysis.js](../backend/relicAnalysis.js) | `chanceToProbability`, `probabilitySums`, `inferRarityFromChances`, `classifyRelicProbabilityModel` | Olasılık normalleştirme ve model sınıflandırması |
| [backend/relicAnalysis.js](../backend/relicAnalysis.js) | `calculateRelicExpectedValues`, `calculateTraceEfficiency`, `selectBestRefinements`, `selectRewardMarketValue`, `classifyRelicConfidence` | EV, trace, fiyat seçimi ve relic güveni |
| [backend/routes/stats.js](../backend/routes/stats.js) | `fetchAndStoreStats`, `hasFreshStats` | 30 dakika varsayılan önbellek süresiyle kapanmış işlem istatistikleri |
| [backend/routes/scanner.js](../backend/routes/scanner.js) | `storedFreshScannerValuation`; `/run` akışı | Legacy toplu tarama ve kayıtlı taze değer ekleme |
| [backend/routes/profit.js](../backend/routes/profit.js) | `getFullOrders`; `/scan` akışı | Grup bazında canlı emir/istatistik toplama ve profil sıralama |
| [backend/routes/timeanalysis.js](../backend/routes/timeanalysis.js) | `aggregateByTime`; `/batch` akışı | Saat/gün gruplama ve toplu zaman analizi |
| [backend/routes/relics.js](../backend/routes/relics.js) | `rewardRow`, `getRelicValuation` | Ödül verisi, EV, fiyat kapsamı ve API yanıtının birleştirilmesi |
| [backend/routes/alecaframe.js](../backend/routes/alecaframe.js) | `alecaFetch`, `getStatsPath`, `getStatsData`, `summarize`, `decodeRelics` | Hesap verisine erişim, özetleme ve binary envanter çözme |
| [frontend/src/api.js](../frontend/src/api.js) | Eşya, piyasa, kullanıcı, grup, relic ve entegrasyon API yardımcıları | API adresini ve HTTP çağrılarını merkezileştirme |
| [frontend/src/App.jsx](../frontend/src/App.jsx) | `App`, `OrderTable`, `StatsPanel`, `GroupSelector`, `InfoPopup`, `ConfirmPopup` | Ekran yapısı, emir tablosu, grafikler, seçimler ve onay pencereleri |
| [frontend/src/App.jsx](../frontend/src/App.jsx) | `handleSelect`, `handleRefreshStoredOrders`, kullanıcı/favori işleyicileri | Eşya seçimi, yenileme ve kullanıcı takibi |
| [frontend/src/App.jsx](../frontend/src/App.jsx) | `startScan`, `startProfit`, `startTimeAnalysis`; durdurma işleyicileri | Uzun işlemler ve akış bağlantılarının yönetimi |
| [frontend/src/App.jsx](../frontend/src/App.jsx) | `handleSyncRelics`, `handleSelectRelic`, `loadAlecaFrame`; grup işleyicileri | Relic, entegrasyon ve grup ekranı etkileşimleri |
| [frontend/src/App.jsx](../frontend/src/App.jsx) | `evaluateMatch`, `generateTradeChat`, `copyTradeChat`; biçimlendirme yardımcıları | Kullanıcı karşılaştırması ve ticaret metni hazırlama |

## 12. HTTP API başvuru tablosu

Bütün yollar mevcut backend için `http://localhost:3001` tabanına eklenir. `:url_name` eşya slug’ını, `:slug` kullanıcı adını, `:id` ilgili yerel kayıt kimliğini belirtir. Parametreler URL’ye uygun kodlanmalıdır. Bu tablo router tanımlarını esas alır; dosya içindeki eski açıklama yorumları farklı yollar anlatabilir.

### 12.1. Katalog, fiyat ve istatistik

| Yöntem | Yol | İşlev / önemli girdiler |
|---|---|---|
| GET | `/api/health` | `{ status: "ok" }` yanıtı |
| GET | `/api/items` | `search`, `limit`, `offset`, `category`; parametrelere göre dizi veya `{items, more}` |
| POST | `/api/items/sync` | Eşya kataloğunu yeniden senkronize etme |
| POST | `/api/prices/fetch` | JSON: `url_name`, isteğe bağlı `rank`; legacy snapshot |
| GET | `/api/prices/:url_name` | En yeni en fazla 50 snapshot |
| GET | `/api/stats/:url_name` | `period`, `rank`, `force`; kayıtlı veya yenilenmiş istatistik |
| GET | `/api/stats/:url_name/summary` | Rank bazında eski özet hesabı ve canlı emirler |

### 12.2. Tam emir ve zamanlayıcı

| Yöntem | Yol | İşlev |
|---|---|---|
| GET | `/api/market-orders/:url_name/summary` | Canlı tam emir özet analizi; isteğe bağlı `rank` |
| POST | `/api/market-orders/:url_name/refresh` | Yüksek öncelikli tam emir indirme ve yerel kayıt |
| POST | `/api/market-orders/:url_name/demand` | JSON: `source`; yenileme talebi yazma |
| GET | `/api/market-orders/:url_name/status` | Son başarı, güncellik ve kapsam |
| GET | `/api/market-orders/:url_name/stored-summary` | Yerel emirlerden özet |
| GET | `/api/market-orders/:url_name/analysis` | Yerel konfigürasyonlar ve amaca göre fiyatlar |
| GET | `/api/market-orders/coverage` | Genel yerel piyasa veri kapsamı |
| GET | `/api/market-orders/scheduler/status` | Otomatik emir zamanlayıcısının durumu |
| GET | `/api/market-orders/scheduler/debug` | Talep adayları ve seçilememe gerekçeleri |

### 12.3. Tarama ve analiz

| Yöntem | Yol | İşlev / önemli girdiler |
|---|---|---|
| GET | `/api/scanner/groups` | Ortak grup adları ve eşya sayıları |
| GET | `/api/scanner/items` | `group`; grubun eşyaları |
| GET | `/api/scanner/run` | `group`; SSE ile legacy toplu tarama |
| POST | `/api/scanner/cancel` | Scanner iptal bayrağı |
| GET | `/api/profit/scan` | `group`, `limit`; SSE ile kâr profilleri |
| POST | `/api/profit/cancel` | Profit iptal bayrağı |
| GET | `/api/timeanalysis/:url_name` | İsteğe bağlı `rank`; saat/gün analizi |
| POST | `/api/timeanalysis/batch` | `url_names`, `minVolume`, `maxPrice`; akışlı toplu analiz |
| POST | `/api/timeanalysis/cancel` | Zaman analizi iptal bayrağı |

### 12.4. Kullanıcı ve gruplar

| Yöntem | Yol | İşlev |
|---|---|---|
| GET | `/api/users/:slug/orders` | Kullanıcı emirleri ve yerel eşya bilgileri |
| GET / POST | `/api/favourites` | Favori listesi / JSON `slug` ile ekleme |
| DELETE | `/api/favourites/:slug` | Favori ve kullanıcı-eşya eşleşmelerini silme |
| GET | `/api/favourites/:slug/orders` | Snapshot ve geçmişle zenginleştirilmiş emirler |
| POST | `/api/favourites/refresh` | Favorileri manuel yenileme |
| GET / POST | `/api/customgroups` | Özel grupları listeleme / JSON `name` ile oluşturma |
| POST | `/api/customgroups/from-default` | `name`, `sourceGroup` ile yerleşik gruptan kopyalama |
| PATCH / DELETE | `/api/customgroups/:id` | JSON `name` ile yeniden adlandırma / silme |
| POST | `/api/customgroups/:id/items` | JSON `url_name` ile eşya ekleme |
| DELETE | `/api/customgroups/:id/items/:url_name` | Üyelikten çıkarma |
| GET | `/api/customgroups/npc` | Katalogda eşleşen syndicate kategori içerikleri |
| GET | `/api/customgroups/npc/list` | Syndicate adları ve kategori sayıları |
| GET | `/api/customgroups/npc/:syndicate` | `category` ile tek syndicate içeriği |

### 12.5. Relics ve Alecaframe

| Yöntem | Yol | İşlev |
|---|---|---|
| GET | `/api/relics` | `search`, `era`; en fazla 500 relic ve era sayıları |
| GET | `/api/relics/:id` | Ödül, EV, trace, güven ve kapsam |
| POST | `/api/relics/:id/demand` | Ödül eşyalarına yenileme talebi |
| POST | `/api/relics/sync` | Kaynaktan içeri aktarma ve eşleştirme özeti |
| GET | `/api/alecaframe/status` | Entegrasyon yapılandırma durumu |
| GET | `/api/alecaframe/stats` | Ham hesap istatistikleri |
| GET | `/api/alecaframe/summary` | Hesap ve işlem özeti |
| GET | `/api/alecaframe/trades` | Tarihe göre sıralı işlem geçmişi |
| GET | `/api/alecaframe/relics` | Binary kaynaktan çözümlenmiş relic envanteri |

### 12.6. Yanıt örnekleri

```json
{
  "value": 32,
  "source": "competitiveEstimate",
  "confidence": "MEDIUM",
  "freshness": "fresh",
  "ageSeconds": 45,
  "reason": null
}
```

Bu örnek, amaca göre fiyat seçiminin yapısını gösterir. Kaynak ve gerekçe alanları istemcinin “veri yok” ile “değer sıfır” durumlarını ayırabilmesi için anlamlıdır.

```text
data: {"type":"start","total":2,"group":"Arcanes"}

data: {"type":"progress","done":1,"total":2,"item":"Örnek eşya"}

data: {"type":"done","done":2,"total":2}
```

Bu akış Scanner mesajlarının sadeleştirilmiş örneğidir. Profit’in son mesajında `profiles`, Time Analysis’in son mesajında `results` alanı bulunur.

## 13. Kurulum ve yapılandırma

### 13.1. Yerel çalıştırma

Aşağıdaki komutlar proje kökünden başlatılır. Bu raporun doğrulandığı ortam Node.js 24.15.0 ve npm 11.12.1’dir. Eski README’deki Node.js 18+ ifadesi, mevcut Vite ve Undici sürümleri için bu incelemede doğrulanmış bir uyumluluk taahhüdü olarak alınmamalıdır.

```powershell
npm install
npm --prefix frontend install
```

İlk terminalde backend:

```powershell
node backend/index.js
```

İkinci terminalde arayüz:

```powershell
npm --prefix frontend run dev
```

Vite’ın terminalde gösterdiği adres açılır; varsayılan adres `http://localhost:5173` olur. SQLite dosyası ilk başlangıçta oluşturulur. `better-sqlite3` yerel bir modül olduğundan ortamla uyumlu binary yoksa kurulum derleme araçları gerektirebilir.

### 13.2. Temel değişkenler

`dotenv/config`, özel yol verilmediği için `.env` dosyasını **çalıştırma dizininden** yükler. Yukarıdaki backend komutunda bu yer proje köküdür. Bazı entegrasyon hata metinlerinde `backend/.env` yazması otomatik olarak o dosyanın yüklendiği anlamına gelmez.

| Değişken | Varsayılan / görev |
|---|---|
| `WMP_DB_PATH` | Proje kökündeki `data.db`; alternatif veritabanı yolu |
| `WMP_MARKET_FRESH_SECONDS` | `300`; fresh üst eşiği |
| `WMP_MARKET_AGING_SECONDS` | `1800`; aging üst eşiği |
| `WMP_MARKET_SCHEDULER_ENABLED` | Yalnızca `true` değeri otomatik tam emir zamanlayıcısını açar |
| `VITE_API_BASE` | Arayüz için `http://localhost:3001/api`; frontend derleme ortamına aittir |

### 13.3. Otomatik emir zamanlayıcısı değişkenleri

| Değişken | Varsayılan |
|---|---:|
| `WMP_MARKET_SCHEDULER_INTERVAL_MS` | 15000 |
| `WMP_MARKET_SCHEDULER_BATCH_SIZE` | 1 |
| `WMP_MARKET_SCHEDULER_MAX_CANDIDATES` | 10 |
| `WMP_MARKET_DEMAND_THROTTLE_MS` | 60000 |
| `WMP_MARKET_ACTIVE_MIN_REFRESH_MS` | 180000 |
| `WMP_MARKET_RECENT_MIN_REFRESH_MS` | 900000 |
| `WMP_MARKET_BACKGROUND_MIN_REFRESH_MS` | 3600000 |
| `WMP_MARKET_DEMAND_HALF_LIFE_MS` | 3600000 |
| `WMP_MARKET_DEMAND_MAX_AGE_MS` | 86400000 |
| `WMP_MARKET_DEMAND_CLEANUP_LIMIT` | 200 |

### 13.4. Alecaframe değişkenleri

| Değişken | Görev / öncelik |
|---|---|
| `ALECA_PUBLIC_TOKEN` | Hesap istatistiklerine public token ile erişim |
| `ALECA_TOKEN` | Public token için geriye dönük alternatif |
| `ALECA_USER_HASH` | Public token yoksa kullanıcı hash’i ile erişim |
| `ALECA_SECRET_TOKEN` | Hash erişiminde isteğe bağlı secret token |
| `ALECA_RELIC_TOKEN` | Relic envanteri için ilk tercih; yoksa public/alternatif token kullanılır |

Önceki README’de geçen `WFM_JWT` ve `ALECA_NICK`, incelenen uygulama çalışma yolunda tüketilmiyor. Bu değişkenleri eklemek tek başına Warframe.market kimlik doğrulamasını veya kullanıcı seçimini etkinleştirmez.

## 14. Örnek kullanım akışı

1. Backend ve arayüz başlatılır; ilk katalog senkronizasyonunun tamamlanması beklenir.
2. Market’te bir eşya aranır. Legacy snapshot ile kayıtlı tam emir analizinin ayrı veri kaynakları olduğu dikkate alınır.
3. Tam emir verisi yoksa manuel yenileme yapılır. Uygun rank/konfigürasyon seçilerek Buy Now, Fair Market ve Best Bid karşılaştırılır.
4. Güven gerekçeleri ve veri yaşı okunur. Eski veya alternatif kaynaklı fiyatlar güncel tam emir fiyatıyla aynı kesinlikte yorumlanmaz.
5. Group Manager’da ilgi duyulan eşyalar için özel grup hazırlanır; Scanner ile genel fiyat görünümü çıkarılır.
6. Daha ayrıntılı karşılaştırma için Profit başlatılır; margin ve score’un anlamı 9. bölümdeki formüllerle değerlendirilir.
7. Relics kullanılacaksa önce katalog içeri aktarılır; bir relic seçilerek ödül eşleşmeleri, fiyat kapsamı, EV ve trace verimliliği birlikte incelenir.
8. Düzenli takip edilen kullanıcılar favorilere eklenir. İstenirse Time Analysis ile gözlenen UTC hacim dağılımı incelenir.

Projeyi devralan kişi için okuma sırası: `index.js` ve `db.js` → `marketAnalysis.js` → `orderBookSync.js` ve `marketFreshness.js` → `marketScheduler.js` → ilgili router’lar → `frontend/src/api.js` ve `App.jsx` → testler. Bu sıra önce veri sözlüğünü ve hesapları, ardından ekran davranışlarını anlamayı kolaylaştırır.

## 15. Testler ve doğrulama durumu

28 Ekim 2026 tarihinde mevcut testler ve üretim arayüz derlemesi çalıştırılmıştır. Bu rapor için uygulama davranışını değiştiren kod düzenlemesi yapılmamıştır.

| Kontrol | Sonuç | Kapsam / yorum |
|---|---|---|
| `node --test test/*.test.js` | **74 test geçti, 0 başarısız** | Mevcut yedi test dosyası |
| `npm --prefix frontend run build` | **Başarılı** | Vite üretim arayüz çıktısı |
| Derleme boyutu | Yaklaşık 671,70 kB ana JS; gzip 198,60 kB | 500 kB üzeri parça uyarısı mevcut |
| Canlı dış servis akışları | Bu rapor çalışmasında doğrulanmadı | Gerçek hesap, API ve token erişimi için ayrı entegrasyon doğrulaması gerekir |

İlk kısıtlı ortam koşusunda yerel HTTP zaman aşımı testi beklenen timeout yerine `fetch failed` aldığı için başarısız olmuş; yerel bağlantıya izin verilen koşuda tekil test ve ardından bütün test takımı başarıyla geçmiştir. Bu sonuç dış servislerin sürekli erişilebilir olduğunu göstermez.

| Test dosyası | Doğrulanan davranışlar |
|---|---|
| `test/classify.test.js` | Sınıflandırma, NPC/vendor grupları, standing maliyetleri, favori pazar grubu |
| `test/marketAnalysis.test.js` | Boş ve tek taraflı piyasa, aktif durumlar, uç fiyatlar, güven, semantik seçim, konfigürasyon ayrımı, Profit |
| `test/marketScheduler.test.js` | Talep önceliği, süre sınırları, backoff, parti boyutu ve debug |
| `test/orderBookSync.test.js` | Ekleme/güncelleme, kaybolma/geri dönme, hata halinde koruma, ortak in-flight istek, rollback ve güncellik |
| `test/queue.test.js` | Öncelik, düşük öncelikli isteğin aç kalmaması, yanıt vermeyen isteğin zaman aşımı |
| `test/relicAnalysis.test.js` | Olasılık, EV, trace, eşleştirme ve özel dağılımlar |
| `test/scannerValuation.test.js` | Taze yerel veri yokken değer üretmeme, mevcutken semantik kaynakları gösterme |

## 16. Mevcut sınırlar ve teknik geliştirme alanları

Bu bölüm uygulanmış işlevlerle ilgili önemli sınırları toplar; aşağıdaki maddeler tamamlanmış geliştirmeler değildir.

| Alan | Mevcut durum ve etkisi |
|---|---|
| Fiyatların anlamı | Snapshot’taki volume satış adedi değil, dönen satış ilanı sayısıdır. İlan fiyatı tamamlanmış işlem fiyatı değildir. |
| Konfigürasyon kapsamı | Yerel tam emir analizi bütün market key alanlarını ayırır. Profit yalnızca rank’a göre böler; kullanıcı eşleştirmesi rank’ı da dikkate almaz. |
| Tarihsel eşleştirme | Subtype/charges/star konfigürasyonları için kayıtlı analiz tarihsel karşılaştırmayı desteklenmiyor sayar. Rank’sız bazı sorgular farklı rank kayıtlarını kapsayabilir. |
| Kaynak birliği | Eski `/stats/:url_name/summary` yalnızca ingame ilanlarını esas alır; merkezi motor online + ingame kullanır. Sonuçlar aynı tanıma sahip değildir. |
| Tarihsel özet yöntemi | Yerel piyasa analizi 48h ailesindeki son 24 kaydın medyanlarının medyanını; relic alternatif özeti medyanların ortalamasını kullanır. |
| Zaman aralığı | 48h/90d etiketleri sorgunun gerçek kayan zaman penceresini garanti etmez; eski kayıtların birikimi ve son kayıt sınırları etkilidir. |
| Veri kapsamı | Tam emir verisi başlangıçta sınırlı olabilir. Bir ekranın açılması tüm ilgili eşyaların anında güncellendiği anlamına gelmez. |
| İstek denetimi | Bütün dış istekler ortak kuyrukta değildir; retry gecikmesi ve yanıt gövdesi timeout kapsamı güçlendirilebilir. |
| Uzun işlemler | İptal bayrakları router modülü düzeyindedir; iş veya kullanıcı kimliği yoktur. Bir istemcinin iptali aynı türdeki başka işlemi etkileyebilir. |
| İptal davranışı | İptal çoğunlukla eşya döngüsünün sonraki kontrolünde etkili olur; başlamış dış isteği ve kuyruktaki çağrıları anında sonlandırmaz. |
| Relic veri boşlukları | Eşleşmeyen ödülün nonTradable/0p yolu, custom/unsupported modeller ve unknown vaulted durumu ayrıca değerlendirilmelidir. |
| Eşya sınıflandırması | Anahtar sözcük kuralları kullanılır; bütün oyun kategorilerinin doğruluğu garanti edilmez. Bazı başlangıç grup adları için özel sınıflandırma dalı yoktur. |
| Katalog senkronizasyonu | Item upsert’i `max_rank` kolonunu taşımaz; yenilenen satırlarda rank önbelleği tekrar doldurulabilir. |
| Grup bakım kolaylığı | Ortak gruplarla customgroups router’ının syndicate listeleri ayrıdır; zamanla farklılaşabilir. |
| Kalıcı geçmiş | Tam emir fiyat değişimleri ayrı olay geçmişi olarak saklanmaz; uzun dönem emir davranışı analizi yapılamaz. |
| Arayüz yapısı | Sekmelerin ve pek çok state’in tek büyük `App.jsx` içinde olması bakım ve test maliyetini artırır. |
| Çok kullanıcılı hizmet | Kimlik doğrulama, kullanıcı bazında veri ayrımı ve iş izolasyonu mevcut uygulamada bulunmaz. |

## 17. İnternette paylaşım ve yayın yaklaşımı

### 17.1. Proje raporunun paylaşılması

Bu belgenin Markdown sürümü depo içinde okunabilir ve sürüm kontrolüyle güncellenebilir. Aynı içerikten üretilen `proje-raporu.html`, stil dosyası veya dış JavaScript kütüphanesi gerektirmeyen bağımsız okuma sürümüdür. Tarayıcıda açılıp yazdırılabilir veya tarayıcının PDF’ye kaydet işleviyle rapor olarak dışarı aktarılabilir.

Markdown içeriği değiştirildiğinde HTML sürümü proje kökünden `node docs/render-report.mjs` komutuyla yeniden üretilir. Bu yardımcı betik yalnız bu raporda kullanılan Markdown biçimlerini işler ve ek paket gerektirmez.

HTML rapor statik barındırmaya konabilir. Rapor içinde canlı API çağrısı veya hesap token’ı bulunmaz. Teknik kaynak dosyası bağlantıları depo düzenine göredir; yalnız HTML paylaşılırsa bu kaynak bağlantıları için depo dosyalarının da aynı göreli konumlarda bulunması gerekir. Bu çalışma kapsamında harici bir ortama yayın yapılmamıştır.

### 17.2. Uygulamanın yayınlanması

Çalışan WMPersonal uygulaması statik rapordan farklı bileşenlere ihtiyaç duyar. Arayüz `npm --prefix frontend run build` ile `frontend/dist` içine derlenir; backend ayrı Node.js süreci olarak ve SQLite için kalıcı depolamayla çalışmalıdır. Mevcut Express giriş dosyası frontend üretim dosyalarını kendiliğinden sunmaz.

Uzak arayüzün `localhost:3001` kullanması ziyaretçinin kendi bilgisayarına bağlanacağı için uygun API adresiyle yeniden derlenmesi gerekir. `VITE_API_BASE` arayüz paketine gömülür; server token’ları buraya yazılmamalıdır. İnternet ortamındaki SSE akışlarının çalışması için barındırma veya reverse proxy katmanının uzun yanıtları gereksiz tamponlamaması gerekir.

Mevcut backend CORS’u genel olarak açar ve kullanıcı oturumu denetlemez. Yerel favoriler, gruplar ve isteğe bağlı hesap entegrasyonu ortak API üzerinden erişilebilir durumdadır. Çok kullanıcılı yayın için erişim kontrolü, kullanıcı verilerinin ayrılması, işlem başlatma sınırları ve iş bazında iptal gerekir. Bu, yayın önerisidir; mevcut bir yetkilendirme altyapısı olarak sunulmamalıdır.

### 17.3. Paylaşılacak depo içeriği

İncelenen Git durumunda kökteki `data.db`, `backend.out.log`, `backend.err.log` ve `bundle.js` takip edilen dosyalar arasındadır. `.gitignore`, `backend/data.db` için kurallar içerirken varsayılan kök `data.db` yolunu kapsamamaktadır. Depoyu herkese açmadan önce bu dosyaların içerik ve dağıtım gerekliliği değerlendirilmeli; kişisel veritabanı, hesap çıktıları ve günlükler paylaşım paketinden çıkarılmalıdır.

Bu rapor hazırlanırken söz konusu veri dosyalarının içeriği rapora taşınmamış ve dosyalar silinmemiştir. Daha önce yayımlanmış hassas içerik varsa yalnız ignore kuralı eklemek Git geçmişinden kaldırmaz. Kök `package.json` lisans alanında ISC bulunur; bağımsız lisans metni, proje aidiyeti ve üçüncü taraf veri/görsel kullanım koşulları ayrıca düzenlenebilir.

## 18. Geliştirme yol haritası ve kaynaklar

### 18.1. Önceliklendirilmiş öneriler

Aşağıdaki yol haritası bu rapor kapsamında önerilmiştir; geliştirme taahhüdü veya tamamlanmış özellik listesi değildir.

| Öncelik | Önerilen çalışma | Beklenen kazanım / kabul ölçütü |
|---|---|---|
| 1 — Doğru veri anlamı | Profit metrik adları, gerçek dönem pencereleri, relic eşleşmeyen ödül durumu | Ekran etiketleri hesapla uyumlu; eksik veri sıfır fiyatla karışmıyor |
| 1 — Ortak konfigürasyon | Profit ve kullanıcı karşılaştırmasını tam market key ile yürütme | Farklı rank/subtype/star ilanları aynı sonuçta karışmıyor |
| 1 — İstek güvenilirliği | Doğrudan WFM çağrılarını ortak denetime alma, retry ve gövde timeout düzeltmeleri | 429, 5xx ve asılı gövde durumları kontrollü testlerle doğrulanıyor |
| 1 — Paylaşım hazırlığı | Gerçek veritabanı yoluna uygun ignore ve dağıtım politikası | Yayın paketinde kişisel veri ve günlük bulunmuyor |
| 2 — Çok kullanıcılı temel | Oturum/yetki, kullanıcıya ait veri ve iş kimliği | Bir kullanıcının iptali veya kaydı diğer kullanıcıyı etkilemiyor |
| 2 — Veri bakım katmanı | Şema geçişleri, NULL-rank tekilleştirme, saklama süresi, yedekleme | Yeniden içeri aktarmada hacim şişmiyor; geçmiş yönetilebilir |
| 2 — Arayüzün bölünmesi | Sekme bileşenleri, ortak hook’lar ve kod bölme | Bakım kolaylaşıyor; ana JS parçası küçülüyor |
| 3 — Relic kapsamı | Squad/Radshare EV, satın alma maliyeti ve envanter portföy değeri | Varsayımları açık, ayrı testli ek analizler sunuluyor |
| 3 — Kullanıcı deneyimi | Saat dilimi seçimi, dışa aktarım ve daha geniş entegrasyon testleri | Kullanıcı sonuçları kendi saatinde inceleyip paylaşabiliyor |

### 18.2. Teknik kaynaklar ve belge bakımı

Bu rapordaki uygulama davranışlarının birincil kaynağı depodaki kod ve testlerdir. Dış kaynakların güncel API sözleşmeleri bu dokümantasyon çalışmasında ayrıca internetten doğrulanmamıştır. Aşağıdaki bağlantılar kodda kullanılan veri uçlarını ve proje içi belgeleri gösterir:

- [Kısa kurulum ve genel bakış: README](../README.md)
- [Relic modelinin mevcut teknik notları](relic-valuation.md)
- [Backend paket tanımı](../package.json)
- [Frontend paket tanımı](../frontend/package.json)
- [Warframe.market v2 eşya kataloğu](https://api.warframe.market/v2/items)
- [Kodda kullanılan WFCD relic veri ucu](https://drops.warframestat.us/data/relics.json)
- [Kodda kullanılan WFCD kaynak bilgi ucu](https://drops.warframestat.us/data/info.json)

Rapor güncellenirken önce router yolları, ortam değişkenleri, merkezi fiyat seçimi ve test sonuçları tekrar kontrol edilmelidir. Uygulanmış özellikler bölümleri gerçek davranışı anlatmalı; yol haritasındaki bir madde ancak kod ve doğrulaması tamamlandığında mevcut özelliklere taşınmalıdır.

# Sanal RFID Okuyucu ve Gizli Şehir Çözücü

Herhangi bir fiziksel devre elemanı kullanmadan **RFID kart okutma**, **şifreli UID çözümleme** ve **şehir adını ortaya çıkarma** sürecini herkese canlı olarak gösterebileceğiniz eksiksiz sanal simülasyon projesidir.

Proje üç ortamda **birebir aynı bayt protokolü** ile çalışır:
- **Görsel Web Simülatörü** (`index.html`) — İnternet veya kurulum gerektirmeden çift tıklayarak açılır.
- **Arduino / Wokwi Sanal Devre** (`arduino/`) — 16×2 I2C LCD, yeşil/kırmızı LED ve buzzer ile sanal simülasyon.
- **Python 3 Terminal Simülatörü** (`python/rfid_sehir_simulator.py`) — Sıfır bağımlılıklı konsol uygulaması.

## Hızlı Başlangıç (Web Simülatörü)

1. `rfid-sehir-simulasyonu/index.html` dosyasına çift tıklayarak tarayıcınızda açın. (Three.js yerel olarak `vendor/three.min.js` içinde paketlidir; internet gerektirmez.)
2. Her açılışta senaryo **otomatik olarak hazır** gelir: genişletilmiş yumuşak kenarlı 3D platformdaki **7 küpten 5'i gizli şehir**, **2'si boş RFID çipi** içerir ve 5 şehir istasyonu hazırdır. (**`🎲 Yeni Senaryo (7 Küp / 5 Şehir)`** ile istediğiniz zaman yeni bir senaryo oluşturabilirsiniz.)
3. **RTS Kamera (`WASD` / Ok tuşları)** ile sahnede gezinin (**`Shift`**: hızlı), **`Q` / `E`** veya sol tık sürükleyerek döndürün, tekerlekle veya **`+` / `−`** ile yakınlaştırıp uzaklaştırın (**OLED Yakın** ile robotun yükseltilmiş ekranını yakından görün).
4. **3D sahnede bir veya birden fazla küpe ardışık tıklayın** (veya alt listedeki **Okut** butonuna basın):
   - **Sadece Belirli Yollardan Gitme (19 Düğümlü Yol Ağı)**: Robot tüm hareketlerinde (küp alma, şehir dağıtımı, bekleme ve başlangıca dönüş) BFS tabanlı dik açılı yol grafiğini kullanır; yol dışına çıkmaz, küplerin veya istasyonların üstünden geçmez ve kestirme yapmaz.
   - **Dış Kollu Baca Mekanizması (`External Boom UGV`)**: Sağlam 4 tekerlekli zırhlı İKA gövdesi yol üzerinde sabit kalırken ön taraftaki teleskopik kol dışarı uzanır (`2.05 m`) ve gövdeden bağımsız **dış bacayı** doğrudan küpün veya şehir çipinin üstüne indirir.
   - **İkiz Platform (`2 × 46×34`) & Eş Zamanlı Otonom Yarış**:
     - **Platform 1 (`X = 0`) · Asansörlü İKA**: Koyu antrasit gövde, kırmızı üst DC motor başlığı, üst şase terminaline **dinamik bağlı tek parça kesintisiz kablo**, **kutu kenarlarına tam temas eden (`±0.280 m`) 6 çift kauçuk makara** ve en alt kat ön duvar `MFRC522` RFID okuyucu ile 5 küpü LIFO istifler.
     - **Platform 2 (`X = +52`) · Robotik Kollu İKA**: Turuncu/kehribar vurgulu 4 tekerlekli İKA, **3 serbestlik dereceli analitik IK mekanik kol**, paralel kıskaç ve bilekte `MFRC522` RFID okuyucu taşır; seçilen küpü **tek tek** alır, okur ve eşleşen şehre bırakır (boş küpü almadan reddeder).
     - **`🏁 İkisini Aynı Anda Başlat`** butonu her iki platforma aynı 7 küp / 5 şehri kurup iki robotu aynı anda otonom çalıştırır; üstteki **`⏱️ Süre Farkı (Δt)`** sayacı iki robotun süresini ve aradaki farkı canlı ölçer.
     - Üst çubuktan her iki robot için ayrı ayrı **Otonom** veya **Manuel Kumanda** (`↑↓←→`, `Boşluk`: fren, `Enter`: al/oku, `B`: bırak, `G`: baca/kol, `R`: başlangıç) seçilebilir. **`İki Platform`** kamera açısı iki sahayı yan yana gösterir.
   - **Ön Duvar RFID Okuyucu (`KAT 1`) & LIFO İstifleme (5 Kutu Üst Üste)**: İki yan DC motor makaraları kutuya sıkıştırıp karşıt yönde dönerek küpü yukarı iter ve **5 küpü tepeye kadar yüz yüze** üst üste sıralar (1. alınan `KAT 5` en üstte, son alınan `KAT 1` en altta). Tek **`MFRC522` RFID okuyucu en alt katın (`KAT 1`) ön duvarındadır**; boş küp reddinde ve şehir tesliminde motorlar ters dönerek alt küpü `g = 9.8 m/s²` yerçekimiyle yere / altın çip pedine indirir.
   - **Baca İçi Canlı Kesit Ekranı**: 3D sahnenin hemen yanındaki ekran sol/sağ DC motor LED'lerini, sıkıştırma yüzdesini (`%0–%100`), dönen 6 çift kauçuk makarayı, canlı yön oklarını (`↑/↓`), üst üste dizilen 5 kutuyu ve en alt kattaki **`ÖN DUVAR RFID · KAT 1`** modülünü gerçek zamanlı simüle eder.
   - **Boş küp okunursa**: Okuyucu, **yol hariç platform zemini ve robotun alt LED'leri kırmızı yanar**; iki DC motor ters dönerek boş küpü kendi padine geri indirir ve dış kol toplanır.
   - **Geçerli dağıtım & QR yol**: Dağıtım sırasında en alttaki (`KAT 1`) küp hedef istasyonun **aynı RFID çipiyle ~1 sn'lik parlak yeşil 3D ışınla eşleşir**, **üst asfalt yol saydamlaşır** ve yolun altına döşenmiş **tüm QR şeritleri görünürken yalnızca doğru yol ağı rotası neon yeşil** akar.
   - **İki modüllü yer dönüşü**: Robotun üst modülü (dış kollu baca, yükseltilmiş arka OLED ekran) ile alt modülü (4 tekerlekli sağlam İKA şasisi) birbirinden bağımsız döner; her dönüşte önce **üst modül** hedef yöne döner, ardından **alt 4 tekerlekli modül** robot hiç havaya kalkmadan tekerlekleriyle hizalanıp yola devam eder. Araç durduğunda tekerlekler kesinlikle dönmez.
   - **Gerçek Dünya Yerçekimi (`g = 9.8 m/s²`) ve Süspansiyon Fiziği**:
     - Her senaryo başlangıcında robot (`28.0 kg`) ve 7 RFID küp (`1.8 kg`/küp) havadan `g = 9.8 m/s²` ivmeyle düşüp gerçekçi sekme ve sönümlemeyle platforma oturur.
     - Robotun üst şasisi `yay-sönümleyici` 4 tekerlek süspansiyonuyla taşınır: yüklenen her küple şasi hafifçe çöker, dış kol uzandığında öne tork eğimi oluşur, hızlanma/frenlemede yunuslama ve virajlarda yanal yatış görünür.
     - Platform kenarından dışarı sürülürse robot veya küp gerçek serbest düşüşe geçer ve güvenli şekilde başlangıca bırakılır.
   - **Çift Sürüş Modu — `🤖 Otonom` / `🎮 Manuel Kumanda`**:
     - Üst çubuktaki seçiciden istediğiniz zaman **Otonom Sürüş** ve **Manuel Kumanda** arasında geçiş yapabilirsiniz (**Otomatik Demo** başlatıldığında otomatik olarak Otonom moda geçer).
     - **Manuel Kumanda Kontrolleri**: **`↑ ↓ ← →`** yön tuşları veya ekrandaki dokunmatik D-Pad ile sürün (`Boşluk`: el freni, `Enter` / **Al / Oku**: yakındaki küpü dış bacayla al ve okut, `B` / **Bırak**: eşleşen istasyonda teslim et veya zemine bırak, `G` / **Baca Kol**: dış bacayı aç/kapat, `R` / **Başlangıç**: robotu başlangıca bırak). Manuel modda **`WASD`** yine RTS kamerayı yönetir.
5. Hız seçici ile **`1x / 2x / 3x / 4x`** hızlarında çalıştırabilir, sağ üstteki **Otomatik Demo** ile sunumu tek tuşla başlatabilir ve **Kart Üretici** sekmesinden kendi şehirlerinizi ekleyip **`+2 Boş Kutu Ekle`** / **`Küpleri Karıştır`** ile özel senaryonuzu oluşturabilirsiniz.

## Şehir Adı ID İçine Nasıl Gizlenir?

### Mod A · 4-Byte Kısa UID (81 İl Plaka Kodu: 01–81)
Standart RFID UID boyutuna (4 bayt) uygundur: `[B0, B1, B2, B3]`
- `B0`: Rastgele `salt` (aynı şehir her kartta farklı ID üretir)
- `B1`: `(plaka ^ salt ^ 0x5A) & 0xFF`
- `B2`: `(plaka * 7 + salt * 3 + 0xA3) & 0xFF` (bütünlük baytı)
- `B3`: `(B0 ^ B1 ^ B2 ^ 0xC5) & 0xFF` (BCC checksum)

### Mod B · Genişletilmiş Blok (Tam UTF-8 Şehir Adı)
`Eskişehir`, `Şanlıurfa`, `Tokyo` gibi herhangi bir şehir adını Türkçe karakterlerle şifreler: `[0xE2, S, L_enc, P0..P(L-1), CHK]`
- `0xE2`: Mod B başlık baytı
- `S`: Rastgele `salt`
- `L_enc`: `(uzunluk ^ S ^ 0x3C) & 0xFF` (UTF-8 bayt uzunluğu, 1–32 bayt)
- `P_i`: `utf8[i] ^ ((S + i * 17 + 0x5A) & 0xFF)`
- `CHK`: Yuvarlanan doğrulama toplamı (başlangıç `0xA5`, `chk = (((chk ^ b) * 33) + 7) & 0xFF`)

### Örnek Doğrulanmış Test ID'leri
| Mod | Şehir | Salt | Hex ID |
| --- | --- | --- | --- |
| Mod A | 34 — İstanbul | `0x4E` | `4E-36-7B-C6` |
| Mod A | 06 — Ankara | `0xA1` | `A1-FD-B0-29` |
| Mod A | 81 — Düzce | `0xFF` | `FF-F4-D7-19` |
| Mod B | İstanbul | `0x2A` | `E2-2A-1F-40-25-D5-C3-A9-B7-88-8E-60-29` |
| Mod B | Şanlıurfa | `0x77` | `E2-77-40-14-7C-92-6A-79-E2-86-3D-2B-0C-1A-21` |
| Mod B | Tokyo | `0x05` | `E2-05-3C-0B-1F-EA-EB-CC-D3` |

## Wokwi (Arduino) Simülasyonu

1. https://wokwi.com adresinde yeni bir **Arduino Uno** projesi açın.
2. `arduino/rfid_sehir_okuyucu.ino`, `arduino/rfid_codec.h`, `arduino/wokwi/diagram.json` ve `arduino/wokwi/libraries.txt` dosyalarını projeye aktarın.
3. Simülasyonu başlatıp Serial Monitor (`9600 baud`) üzerinden `4E-36-7B-C6`, `ENCODE A 35` veya `ENCODE B Van` yazın.

## Python Simülatörü

```bash
python rfid-sehir-simulasyonu/python/rfid_sehir_simulator.py
python rfid-sehir-simulasyonu/python/rfid_sehir_simulator.py --test
```

## Doğrulama Testleri

```bash
node rfid-sehir-simulasyonu/tests/test_codec.js
node --check rfid-sehir-simulasyonu/rfid-codec.js
node --check rfid-sehir-simulasyonu/app.js
g++ -std=c++17 -Wall -Wextra rfid-sehir-simulasyonu/tests/test_cpp_codec.cpp -o rfid-sehir-simulasyonu/tests/test_cpp_codec.exe
./rfid-sehir-simulasyonu/tests/test_cpp_codec.exe
```

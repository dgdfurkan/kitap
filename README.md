# Esnaf Rehberi

Esnafın Yapay Zeka Rehberi, sayfaları sağa ve sola çevrilen etkileşimli bir e-kitap. Sayfa çevirmek için parmağını yana sürükle, alttaki oklara dokun veya klavyedeki yön tuşlarını kullan. Alttaki numaraya dokunarak bir sayı yazabilir ya da ayraçlarını açabilirsin.

## Canlı demo

[Kapağı aç](https://dgdfurkan.github.io/kitap/oku/#/kapak) · [Kitaplığa git](https://dgdfurkan.github.io/kitap/oku/#/kitaplik) · [Tanıtım sayfası](https://dgdfurkan.github.io/kitap/)

Kapaktan sonra içindekiler, ön söz, [40 saniyelik sesli kullanım videosu](https://dgdfurkan.github.io/kitap/oku/#/bolum/baslarken/film), resimli kullanım örnekleri, uygulamalı bölümler ve son söz gelir. Yazı boyutu veya ekran değiştiğinde metin yeniden sayfalara ayrılır. Okuma konumu ve ayraçlar metin parçalarına bağlıdır. 39 işi anlatımın hemen yanında ve bölüm sonundaki defterde işaretleyebilirsin. Defterdeki sayfa numarası ilgili konuya götürür. [Kaldığın yeri aç](https://dgdfurkan.github.io/kitap/oku/#/devam).

Kitaplıkta **Ana ekrana ekle** düğmesine dokun. Telefonun destekliyorsa kurulum penceresi açılır. Diğer durumlarda cihazına uygun adımları görürsün. Ana ekran simgesi kitaplığı açar. İnternet bağlantısı gerekir.

Demo şifresiz açılır. [Dükkanını Gemini’ye tanıt](https://dgdfurkan.github.io/kitap/oku/#/bolum/yapay-zeka) veya [12 video şablonunu dene](https://dgdfurkan.github.io/kitap/oku/#/videolar). Görevler, anket yanıtları ve okuma ilerlemesi tarayıcıda saklanır. Satın alma, e-posta ve yönetim özellikleri için aşağıdaki Node.js uygulamasını çalıştır.

Notlar, vurgular, ayraçlar ve dükkan bilgileri her iki sürümde de yalnızca kullanılan tarayıcıya kaydedilir. Çekimler geçici olarak cihazda önizlenir. Videoyu oluşturmak için hazırlanan metni kopyalayıp aynı dosyaları Gemini’ye ekle. YouTube bağlantısı yalnızca dinlenecek 8 saniyelik aralığı işaretler.

`main` dalındaki her güncelleme demoyu yeniden yayımlar. Yerel olarak statik dosyaları oluşturmak için `npm run build:pages` çalıştır ve `_site/` klasörünü bir HTTP sunucusuyla aç.

## Kullanım videosu

Video, kapak görseli ve Türkçe altyazı `kitaplar/esnaf-yapay-zeka/medya/kitabi-kullan.*` dosyalarında hazırdır. Video, okur **İzle** düğmesine dokunduğunda başlar. Sayfayı çevirince durur.

Yalnızca videoyu yeniden üreteceksen `araclar/okuma-filmi.json` içindeki sahneleri düzenle. [Piper Türkçe Fahrettin ses modeli](https://huggingface.co/rhasspy/piper-voices/tree/refs%2Fpr%2F37/tr/tr_TR/fahrettin/medium) için `tr_TR-fahrettin-medium.onnx` ve `.onnx.json` dosyalarını aynı geçici klasöre koy. Python 3.11, `piper-tts` 1.9.2, NumPy, Node.js 22, `@napi-rs/canvas` 1.2.1 ve FFmpeg kullanıldı. Çizimler Avenir Next ve Georgia ile hazırlandı.

```bash
python3 araclar/okuma-sesi.py /tmp/kitap-sesleri
node araclar/okuma-filmi.mjs /tmp/kitap-sesleri
```

## Çalıştırma

Node.js 20 veya üstü yeterli, kurulacak paket yok.

```bash
npm start
```

Sonra tarayıcıda `http://localhost:3000` adresini aç.

## Alıcı gibi deneme

1. Ana sayfada **Kitabı al** düğmesine dokun.
2. Adını ve e-posta adresini yaz. **Deneme satın alımı yap** düğmesine dokun. Para çekilmez.
3. Teşekkür sayfasında **Test posta kutusunu aç** düğmesine dokun.
4. E-postadaki **Kitabımı aç** bağlantısı ilk kullanımda doğrudan kapağa götürür.
5. Birkaç sayfa oku, bir görevi işaretle. Kitaplığa dön ve kapağa dokun. Kaldığın sayfa açılır.
6. Çıkış yaptıktan sonra e-posta adresin ve aynı postadaki yedek şifreyle giriş yap. Görevler, anketler ve okuma konumu hesabına kaydedilir.

E-postayı gerçek bir mail uygulamasında görmek için test posta kutusundaki **Mail uygulamasında aç (.eml)** bağlantısını kullan. Dosyalar `data/posta/` altında da duruyor.

## Klasörler

| Yer | Ne var |
|---|---|
| `kitaplar/esnaf-yapay-zeka/` | Rehberin kendisi: `kitap.json`, `bolumler/*.md`, `medya/` |
| `server/` | Sunucu: giriş, oturum, e-posta, kitap motoru, sayfalar |
| `public/assets/` | Tasarım (CSS) ve okuyucunun JavaScript'i |
| `araclar/` | Ekran gösterimlerini, çizimleri ve örnek GIF/videoyu üreten Python betikleri |
| `data/` | Okurlar, oturumlar, ilerleme, test e-postaları. Git'e girmez, yedeklenmeli |
| `config.json` | Marka adı, fiyat, site adresi, e-posta ayarları |

## Rehberi düzenlemek

Her bölüm `kitaplar/esnaf-yapay-zeka/bolumler/` altında bir `.md` dosyası. Dosyayı kaydettiğin an değişiklik siteye yansır; sunucuyu yeniden başlatmak gerekmez.

Normal yazım: `## Başlık`, `**kalın**`, `- madde`, `1. adım`, `> alıntı`, `| tablo |`. Ekrandaki bir düğmeyi göstermek için `[[Paylaş]]`, yazılacak bir şey için `` `kullanici.adi` ``.

Bölüm dosyasının başı:

```text
---
baslik: Bölümün başlığı
etiket: Bölüm 3
kisa: Yol haritasında görünen kısa ad
ozet: Yol haritasında başlığın altında çıkan tek cümle.
---
```

Sözlük: `kitap.json` içindeki `sozluk` alanına `"Terim": "Anlamı"` ekle. Metinde `{{Reels}}` yazınca kelimenin altı noktalı çizilir, okur dokununca anlamı alttan açılır. Kelime ekli kullanılacaksa `{{hikayeni|Hikaye}}` yaz: soldaki görünür, sağdaki sözlükteki karşılığı. Başlıklarda, anket seçeneklerinde ve ekran adımlarında kullanma. Sözlükte olmayan bir terim yazarsan bölümün üstünde uyarı çıkar.

Özel bloklar `:::` ile açılır ve `:::` ile kapanır:

```text
:::video kaynak="dosya.mp4" kapak="dosya.jpg" oran="9:16"
Videonun altındaki açıklama.
:::

:::dongu kaynak="kisa-dongu.mp4" oran="9:16"
Sessiz, kendi kendine dönen kısa video (GIF yerine daha hafif).
:::

:::gif kaynak="dosya.gif" alt="Görme engelli okur için açıklama"
Açıklama.
:::

:::gorsel kaynak="resim.png"
Açıklama.
:::

:::anket id="benzersiz-kimlik"
Soru metni?
- Seçenek 1 => Bu seçeneği seçene gösterilecek öneri.
- Seçenek 2 => Başka bir öneri.
:::

:::yaz baslik="Kopyalanacak yazının başlığı"
Yapay zekaya yapıştırılacak metin. [Köşeli parantezli] yerler okura vurgulu görünür.
:::

:::kutu tur="hedef|ipucu|dikkat|usta" baslik="İsteğe bağlı başlık"
Kutunun içi. Liste ve paragraf olabilir.
:::

:::gorevler id="benzersiz-kimlik" baslik="Bugünün işi"
- Birinci iş
- İkinci iş
:::

:::ekran kaynak="paylas.svg" baslik="Reels paylaş"
- Birinci adım: telefonda 1 numaralı yer yanar.
- İkinci adım: 2 numaralı yer yanar.
:::

:::karsilastir baslik="Işık nereden geliyor?" yanlis="isik-ters.svg" dogru="isik-dogru.svg" yanlisBaslik="Işık arkanda" dogruBaslik="Işık yanında"
yanlış: Yanlış örneğin açıklaması.
doğru: Doğru örneğin açıklaması.
:::
```

**Ekran gösterimi (`:::ekran`)** Okur adımları kendi hızında ilerletir veya oynat düğmesine dokunur. Elle seçtiği adım tarayıcıya kaydedilir. Çizimler `python3 araclar/ekranlar.py` ile üretilir. SVG içinde her ekran `<g data-sahne="a">` ile, dokunulacak yer `<g data-adim="1">` ile işaretlenir. Numaralar listedeki adımlara karşılık gelir.

**Uygulamalı bölümler** Dükkan formu için `:::proje`, Instagram yolları ve profil araçları için aynı bölümde `:::instagram`, `:::kullanici` ve `:::profil` kullanılır. `:::ders` satırları `fotoğraf numarası | başlık | açıklama` biçimindedir. Video şablonlarının metinleri ve çekim sırası `public/assets/sablonlar.js` dosyasındadır. Düzenlemelerden sonra `node --test` ile bağlantıları, ekranları ve şablonları kontrol edebilirsin.

**Karşılaştırma (`:::karsilastir`):** `yanlis` ve `dogru` görsel olmadan da kullanılır; o zaman sadece iki metin kutusu çıkar.

**Görev ve anket kimlikleri:** Okurun işaretledikleri `id` ve sıraya göre saklanır. Var olan bir listeye yeni iş ya da ankete yeni seçenek eklerken **sona** ekle; ortaya eklersen eski işaretler kayar.

Video ve GIF dosyalarını `medya/` klasörüne koy, adında Türkçe harf ve boşluk olmasın (`ilk-video.mp4` gibi). Videolar MP4 (H.264) olmalı; telefonla çekilen dik video doğrudan olur. Büyük GIF yerine `:::dongu` ile kısa MP4 kullanmak sayfayı hızlandırır.

Bir yazım hatası olursa (kapatılmamış blok, olmayan medya dosyası, aynı kimliğin iki kere kullanılması) bölümün en üstünde kırmızı bir uyarı çıkar.

Medyadaki örnek GIF ve video yer tutucudur (`araclar/ornek-medya.py` üretti): gerçek çekimler hazır olunca aynı adla değiştirmek yeterli. Seslendirmeli bir video eklemek için de aynısı geçerli: sesli MP4'ü aynı adla koy; `:::video` telefonun kendi oynatıcısını kullandığı için ses düğmesi zaten var (`:::dongu` ise hep sessizdir). Kadir Usta'nın notları ve sayıları örnek amaçlı; gerçek hikayeyle güncellenmeli.

## Aylık güncelleme

1. Yeni bölüm dosyasını ekle, başına `surum: "1.2"` yaz (tırnakla).
2. `kitap.json` içindeki `bolumler` listesine dosyayı ekle.
3. `surumler` listesine yeni sürümü ekle: `{ "no": "1.2", "ad": "Ocak 2027", "tarih": "...", "notlar": ["..."] }`.
4. `siradaki` alanını bir sonraki ay için güncelle.

Yeni bölüm içindekiler menüsünde **Yeni** etiketiyle gösterilir. Okurun işaretlediği işler ve cevapları korunur. Yeni görevleri küçük işaret kutularıyla konuya bağlamak için `public/assets/sayfalar.js` içindeki `gorevYerleri` eşlemesini güncelle.

Kitapla ilgili sorulara verilen cevaplar `/yonetim` sayfasında toplu görünür; sonraki sürümü planlarken bakılabilir.

## Yönetim

`http://localhost:3000/yonetim`. Anahtar ilk çalıştırmada `data/yonetim-anahtari.txt` dosyasına yazılır. Buradan:

- Ödemeyi başka yerden alınan (havale, elden) okuru ekleyip giriş e-postasını gönderebilirsin.
- Şifresini kaybeden okura yeni şifre gönderebilirsin; eski oturumları kapanır.
- Kimin ne zaman girdiğini, kaç iş yaptığını ve anket sonuçlarını görebilirsin.

## Nasıl çalışıyor

- Okura 24 saat geçerli, tek kullanımlık bir bağlantı gönderilir. Anahtar URL’nin `#` işaretinden sonraki kısmında taşınır. `/ac` sayfası anahtarı adres çubuğundan kaldırıp `POST /api/ac` ile kullanır. Başarılı işlemde anahtar silinir ve oturum açılır.
- Başka bir cihazdan veya süre dolduktan sonra giriş için aynı postadaki şifre kullanılabilir. Veritabanında bağlantı anahtarının ve şifrenin yalnızca özetleri tutulur. Test posta kutusundaki e-postalar gerçek bağlantı ve şifre içerir. `data/` klasörünü paylaşma.
- Şifrede büyük-küçük harf, İ/ı ve tire farkı önemsenmez; yaşlı okur için yazım hatasını azaltır.
- Oturum 180 gün geçerlidir. Node.js sürümünde sunucu okurun kitap listesini denetler. İlk giriş bağlantısına sahip kişi oturum açabileceği için bu bağlantıyı başkalarıyla paylaşma. GitHub Pages demosu herkese açıktır.
- Arka arkaya yanlış şifre denemesi 15 dakikalığına durdurulur.
- Rehber PDF olarak dağıtılmadığı için güncellenince herkes aynı anda yeni sürümü görür.

## Canlıya çıkmadan önce

- **Gerçek ödeme için** deneme satışını kapat (`satis.testModu: false`). Ödeme sağlayıcısı henüz bağlı değil. Ödeme başka bir yerde alındıysa yönetim ekranından okur eklenebilir. Otomatik teslimat için doğrulanmış sipariş bildiriminin `upsertReader` ve `issueAccess` işlevlerine bağlanması gerekir.
- **Gerçek e-posta:** `config.json` → `posta.mod` değerini `resend` yap, `RESEND_API_KEY` ortam değişkenini ver, gönderen alan adını Resend'de doğrula. Bu yol yazıldı ama gerçek anahtarla denenmedi.
- **Adres:** `SITE_ADRESI=https://alanadin.com` ver; e-postadaki linkler buna göre oluşur ve çerezler `Secure` olur.
- **Yedek:** `data/db.json` dosyası okurların tamamı. Günlük yedeklenmeli. Okur sayısı binleri geçince SQLite'a taşınmalı.
- **Test posta kutusu** sadece deneme modunda ve sunucunun kendi bilgisayarından açılır.

## İkinci aşama (bilerek yapılmadı)

Notlardaki "şifre paylaşılmasın, başkası giremesin" konusu ilk aşamaya alınmadı. Altyapısı hazır: her oturum hangi cihazdan açıldığıyla kaydediliyor ve yönetim sayfasında "açık oturum" sayısı görünüyor. İkinci aşamada cihaz sınırı (örneğin en fazla 2), sayfalara okurun adıyla silik filigran ve aynı anda çok yerden giriş uyarısı eklenebilir.

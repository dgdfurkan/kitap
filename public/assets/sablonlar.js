// "kare" değeri 1–12 için esnaf.webp, sonraki kareler için ayrintilar.webp içindeki sırayı belirtir. Dosyalar aynı sırayla eklenir.
export const sablonlar = [
  {
    id: 'giris', ad: 'Kapımız açık', kare: 1,
    cekimler: [
      { kare: 1, ad: 'Dükkan girişi', ipucu: 'Karşı kaldırımdan kapıyı ve tabelayı aynı kareye al.' },
      { kare: 17, ad: 'İçerideki tezgah', ipucu: 'Kapıdan içeri bak. En çok sattığın ürünü öne koy.' },
    ],
    akis: 'Önce kapıya hafifçe yaklaş. Üç saniye sonra tezgahı göster. Son iki saniyede üründe dur.',
    soz: 'Kapımız açık. Bugün tezgahta neler var, bir bakın.',
    telefon: 'Kapının önünde iki saniye bekle. Kaydı durdur. Tezgahı içeriden çekip Reels’e ikinci sırada ekle.',
  },
  {
    id: 'urun', ad: 'Ürünü yakından göster', kare: 2,
    cekimler: [{ kare: 2, ad: 'Tek ürün', ipucu: 'Pencereyi yanına al. Ürün kareyi doldursun, kenarları kesilmesin.' }],
    akis: 'İlk karede ürünün tamamı görünsün. Yavaşça yaklaş, gerçek dokusunu göster. Son karede sabit kal.',
    soz: 'Şu ayrıntıya bir de yakından bakın.',
    telefon: 'İki elinle telefonu tut. Bir adım atmadan, kollarını yavaşça ürüne doğru uzat. Sonunda sabit bekle.',
  },
  {
    id: 'eller', ad: 'Ustanın elleri', kare: 3,
    cekimler: [{ kare: 3, video: true, ad: 'Tek el hareketi', ipucu: 'Telefonu sabitle. Yoğurma, katlama veya ölçme hareketini yandan 5–8 saniye çek.' }],
    akis: 'Eller ilk anda harekete başlasın. Orijinal hareketin sırasını koru, en ince işi ortada göster. Sonunda eller dursun.',
    soz: 'Püf noktası tam burada, bir kez daha bakın.',
    telefon: 'Kamerayı tezgahın karşısına koy. İşini bir kez yavaşça yap. Tam o sırada püf noktasını söyle.',
  },
  {
    id: 'usta', ad: 'Usta konuşuyor', kare: 4, konusan: true,
    cekimler: [{ kare: 4, video: true, ad: 'Kendi konuşman', ipucu: 'Telefon göz hizanda olsun. Aşağıdaki cümleyi kameraya bakarak 6–8 saniyede söyle. Kadrajda yalnız sen ol.' }],
    akis: 'Yüklediğim kendi konuşma kaydımı kullan. Yüzümü ve doğal mimiklerimi koru. Kamera göz hizasında sabit dursun. Başta ve sonda kısa bir durak bırak.',
    soz: 'Merhaba, ben bu dükkanın ustasıyım. Bugün neyi göstereyim?',
    telefon: 'Dükkanın sessiz bir köşesine geç. Objektife bakıp cümleyi tek nefeste söyle. Son kelimeden sonra bir saniye bekle.',
  },
  {
    id: 'servis', ad: 'Tezgahtan sofraya', kare: 5,
    cekimler: [
      { kare: 5, video: true, ad: 'Servis anı', ipucu: 'Kepçeyi kaseye yaklaştırırken kaydı başlat. Doldurma anını 5 saniye çek.' },
      { kare: 15, ad: 'Sunum', ipucu: 'Servisi müşteriye götürmeden önce masayı üstten çek. Fazla eşyaları kaldır.' },
    ],
    akis: 'İlk beş saniye servis hareketini kesmeden göster. Ardından hazırlanan sunuma geç. Görüntüdeki porsiyonu koru.',
    soz: 'Bir de sofraya gelince görün. Afiyet olsun!',
    telefon: 'Dökme anını baştan sona çek. Reels’e önce bu kaydı, ardından masanın fotoğrafını ekle.',
  },
  {
    id: 'secim', ad: 'Hangisini seçerdin?', kare: 6,
    cekimler: [{ kare: 6, ad: 'Yan yana iki ürün', ipucu: 'İki ürünü aynı ışığa koy. Soldaki ve sağdaki bütünüyle görünsün.' }],
    akis: 'İki ürünü birlikte göster. Önce soldakine, sonra sağdakine hafifçe yaklaş. En sonda ikisini aynı karede tut.',
    soz: 'Sen olsan hangisini seçerdin? Soldaki mi, sağdaki mi?',
    telefon: 'İki ürünü yan yana koy. Önce soldakini, sonra sağdakini parmağınla göster. Soruyu sorup ikisini de kadrajda tut.',
  },
  {
    id: 'onarim', ad: 'Önce ve sonra', kare: 7,
    cekimler: [
      { kare: 13, ad: 'İlk hali', ipucu: 'Onaracağın yeri yakından çek. Telefonun yerini işaretle.' },
      { kare: 14, ad: 'Bitmiş hali', ipucu: 'İş bitince aynı açı ve aynı ışıkta ikinci fotoğrafı çek.' },
    ],
    akis: 'İlk fotoğrafı üç saniye sabit göster. Aynı açıdan çekilen ikinci fotoğrafa geç. Sonucu yakından göster. İki aşama arasına yapılmamış bir onarım ekleme.',
    soz: 'Önce böyleydi. Şimdi dikişe yakından bakın.',
    telefon: 'Telefonun yerini değiştirmeden önce ve sonra iki kayıt al. Ortada aynı bölge durursa fark hemen görünür.',
  },
  {
    id: 'tezgah', ad: 'Bugün tezgahta', kare: 8,
    cekimler: [{ kare: 8, video: true, ad: 'Tezgahın tamamı', ipucu: 'En renkli üründen başla. Telefonu yavaşça sağa kaydırarak 6–8 saniye çek.' }],
    akis: 'Çekimin akışını koruyarak küçük sarsıntıları azalt. İlk üründen yanındaki kasaya geç. Renkleri ve miktarları olduğu gibi bırak.',
    soz: 'Bugün tezgahta bunlar var. Hangisini ayıralım?',
    telefon: 'Bir uçtan diğerine yavaşça dön. Son üründe durup soruyu sor. Görüntü bulanıksa daha yavaş çek.',
  },
  {
    id: 'paket', ad: 'Paketi nasıl hazırlıyoruz?', kare: 9,
    cekimler: [
      { kare: 9, video: true, ad: 'Son dokunuş', ipucu: 'Kurdeleyi bağlarken 5 saniye çek. İsim ve adres kadraja girmesin.' },
      { kare: 16, ad: 'Hazır paket', ipucu: 'Paketi düz bir zeminde, ışık yandan gelirken bütünüyle çek.' },
    ],
    akis: 'Bağlama hareketiyle başla. Düğüm tamamlanınca paketin tamamını göster. Son karede kurdele net olsun.',
    soz: 'Son düğümü de attık. Paketimiz hazır.',
    telefon: 'Bağlama anını çek. Telefonu biraz geri alıp bitmiş paketi göster. Sipariş etiketini arkaya çevir.',
  },
  {
    id: 'randevu', ad: 'Randevu nasıl alınır?', kare: 10,
    cekimler: [{ kare: 10, ad: 'Hizmet alanın', ipucu: 'Boş koltuğu ya da çalışma masanı göster. Aynadaki yansımaları kontrol et.' }],
    akis: 'Boş çalışma alanına doğru yavaşça yaklaş. İş aletleri net görünsün. Son iki saniyede geniş açıya geri dön.',
    soz: 'Randevu için bize bir mesaj bırakmanız yeterli.',
    telefon: 'Koltuğu düzeltirken kaydı başlat. Randevuyu hangi kanaldan aldığını söyle. Boş saat varsa açıklamaya yaz.',
  },
  {
    id: 'detay', ad: 'Yanında ne var?', kare: 11,
    cekimler: [{ kare: 11, ad: 'Ana ürün ve eşlikçisi', ipucu: 'Ürünle yanındaki parçayı tek karede üstten çek. Yalnızca gerçekten sunduklarını koy.' }],
    akis: 'İlk olarak ana üründe dur. Kamerayı yanındaki küçük ayrıntıya kaydır. Sonunda ikisini birlikte göster.',
    soz: 'Kahvenin yanında sen ne seversin?',
    telefon: 'Telefonu yukarıda tut. Önce ana ürünü, sonra yanındakini göster. Tek soru sor.',
  },
  {
    id: 'tarif', ad: 'Bizi nasıl bulursun?', kare: 12,
    cekimler: [
      { kare: 12, ad: 'Sokak köşesi', ipucu: 'Güvenli bir noktadan belirgin bir köşeyi çek. Plakaları dışarıda bırak.' },
      { kare: 18, ad: 'Kapının önü', ipucu: 'Müşterinin yaklaşacağı yönden kapıyı ve tabelayı dik çek.' },
    ],
    akis: 'Önce sokağın köşesini üç saniye göster. Ardından dükkanın girişini göster. Tabelayı bozmadan kapının önünde dur. Görüntüye yol veya yön oku ekleme.',
    soz: 'Köşeyi tanıdınız mı? İşte dükkanımızın girişi.',
    telefon: 'Durduğun yerden köşeyi çek. Sonra kapının önüne geçip ikinci kaydı al. İki çekimi sırayla ekle.',
  },
];

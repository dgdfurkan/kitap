// Şifrelerde kullanılan kelimeler. Sadece İngilizce klavyede de yazılabilen (ç, ğ, ı, ö, ş, ü içermeyen),
// yaşlı bir okurun e-postadan bakıp rahatça yazabileceği gerçek Türkçe kelimeler.
const LIST = `
simit kalem deniz bulut limon kiraz zeytin fener kartal erik elma armut ayva incir nar karpuz
kavun defne nane kekik biber domates patates mantar tarhana bulgur peynir yumurta bal pekmez helva lokum
baklava sucuk kebap pide ayran salep boza kahve dere nehir orman tepe vadi kaya kum yaprak dal
papatya lale zambak gelincik nergis yasemin manolya kavak ceviz badem kestane bahar yaz kar toprak hilal
sahil liman ada vapur gemi kanarya tavus ceylan geyik tilki kaplan aslan zebra panda kirpi sincap
kelebek yunus balina ahtapot midye levrek hamsi palamut uskumru kefal defter masa pencere lamba saat anahtar
kilit sepet tepsi bardak fincan demlik cezve tencere tabak terazi tezgah vitrin tabela konak kervan saray
kule kemer meydan pazar han hamam bostan avlu sokak mahalle kitap harita pusula ekmek pilav mercimek nohut
fasulye bamya enginar pancar turp roka marul maydanoz dereotu zencefil safran vanilya karanfil sardunya begonya orkide
pamuk ipek kadife yorgan kilim sedir minder sandal yelken dalga rota kuzey turna leylek keklik atmaca
doruk zirve kartopu kardelen ahududu dut mandalina portakal greyfurt muz ananas hurma keman davul zurna saz
ney tef kuzu tavuk
`;

export const WORDS = [...new Set(LIST.split(/\s+/).filter((w) => /^[a-z]{3,9}$/.test(w)))];

if (WORDS.length < 128) throw new Error('Şifre kelime listesi çok kısa.');

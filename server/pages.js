import { esc as h, firstName, formatDate } from './util.js';

const FONTS_URL =
  'https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible+Next:ital,wght@0,400..800;1,400..700&family=Caveat:wght@500..700&family=Fraunces:opsz,wght@9..144,400..800&display=swap';

// Kase + buhar: markanın işareti. Esnafın sabahı, kaynayan kazan.
export const mark = (extra = '') =>
  `<svg class="isaret ${extra}" viewBox="0 0 48 48" aria-hidden="true" focusable="false"><g class="isaret__buhar" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M17 17c-2.6-3 2.6-5 0-9"/><path d="M24 15c-2.6-3 2.6-5 0-9"/><path d="M31 17c-2.6-3 2.6-5 0-9"/></g><path class="isaret__kase" d="M5 22h38a19 17 0 0 1-38 0z"/><rect class="isaret__kase" x="15" y="40.5" width="18" height="3.4" rx="1.7"/></svg>`;

const icon = {
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  play: '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="9" y="3" width="22" height="34" rx="4.5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M17 14.5v11l9-5.5z" fill="currentColor"/></svg>',
  tap: '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="11" cy="12" r="5" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="11" cy="12" r="2" fill="currentColor"/><path d="M21 12h13" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="11" cy="28" r="5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M21 28h9" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
  copy: '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="13" y="12" width="20" height="23" rx="3.5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M8 27V9a3.5 3.5 0 0 1 3.5-3.5H25" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M18 20h10M18 26h7" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
  list: '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="5" y="6" width="10" height="10" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M7.5 11l2 2 4-4.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M21 11h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><rect x="5" y="24" width="10" height="10" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M21 29h10" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  menu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h10" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
};

function layout({ title, body, bodyClass = '', head = '', scripts = [], description = '', assetBase = '/' }) {
  return `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${h(title)}</title>
${description ? `<meta name="description" content="${h(description)}">` : ''}
<meta name="theme-color" content="${bodyClass === 'okuyucu' ? '#f8f1df' : '#F4EEE2'}">
<link rel="icon" href="${assetBase}favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${assetBase}apple-touch-icon.png">
<link rel="manifest" href="${assetBase}manifest.webmanifest">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${bodyClass === 'okuyucu' ? 'https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&display=swap' : FONTS_URL}">
<link rel="stylesheet" href="${assetBase}assets/site.css">
${head}
</head>
<body class="${bodyClass}">
${body}
${scripts.map((src) => `<script src="${src}" defer></script>`).join('\n')}
</body>
</html>`;
}

function testStrip(config) {
  if (!config.testSales && config.mail.mode !== 'test') return '';
  return `<div class="deneme-seridi" role="note"><div class="kap"><span><b>Deneme modu.</b> Ödeme alınmaz, e-postalar gerçek adrese gitmez.</span>${
    config.mail.mode === 'test' ? '<a href="/posta">Test posta kutusu</a>' : ''
  }</div></div>`;
}

function siteHeader(config, { loginLink = true, home = '/' } = {}) {
  return `<header class="site-ust kap">
<a class="marka" href="${home}">${mark()}<span>${h(config.brand)}</span></a>
${loginLink ? '<a class="site-ust__giris" href="/giris">Giriş yap</a>' : ''}
</header>`;
}

export function cover(book, { size = '' } = {}) {
  return `<div class="kapak ${size ? `kapak--${size}` : ''}"><img src="./assets/kapak.svg" width="600" height="900" alt="${h(book.title)}"></div>`;
}

// ---------------------------------------------------------------- Satış sayfası

function kitapSayilari(book) {
  const topla = (f) => book.chapters.reduce((t, c) => t + f(c), 0);
  return {
    is: book.taskIds.size,
    yazi: topla((c) => c.yaziSayisi || 0),
    ekran: topla((c) => (c.html.match(/<figure class="ekran"/g) || []).length),
    okumaDk: Math.max(10, Math.round(topla((c) => c.okumaDk || 0) / 10) * 10),
  };
}

export function landing({ config, book, preview = false }) {
  const sayac = kitapSayilari(book);
  const actionUrl = preview ? './oku/' : '/satin-al';
  const actionLabel = preview ? 'Kitabı aç' : 'Kitabı al';
  const steps = [
    ['Dükkanını tanıt', 'Dükkanının adını ve yaptığın işi bir kez yaz. Bu bilgileri Gemini’de de kullan.'],
    ['Instagram hesabını hazırla', 'Yeni bir hesap aç veya mevcut hesabını düzenle. Fotoğrafını seç, biyografini yaz ve adresini kontrol et.'],
    ['İlk videonu hazırla', '12 örnekten birini seç. Fotoğrafını çek, ne söyleyeceğini dinle. Gemini ile konuşmalı bir video hazırla.'],
    ['Müşterilerine cevap ver', 'Mesaj isteklerini bul. Sık sorulan sorulara vereceğin cevapları kaydet.'],
    ['Sonuçları karşılaştır', 'Hangi videodan sonra daha çok sipariş aldığını gör. Bir sonraki çekimini buna göre planla.'],
    ['Bütçeni belirle', 'Reklam vermeden önce ücretleri kontrol et. Bir siparişin sana ne kadara mal olduğunu hesapla.'],
  ];
  const features = [
    [icon.play, 'Adım adım takip et', `${sayac.ekran} görsel anlatımda mavi işaret, ekranda nereye dokunacağını gösterir. Hazır olduğunda sonraki adıma geç.`],
    [icon.tap, 'Dokun, cevapla', 'Bölümlerin içindeki sorulara dokun. Cevabına göre sana yol gösterelim.'],
    [icon.copy, 'Kopyala, yapıştır', `${sayac.yazi} hazır metinden birini seç. Kendi bilgilerini ekle, kopyala ve Gemini’ye yapıştır.`],
    [icon.list, 'İş listesi', `Rehberde ${sayac.is} küçük görev var. Tamamladıklarını işaretle, kaldığın yerden devam et.`],
  ];
  const faq = [
    ['Gemini ile video hazırlamak ücretli mi?', 'Kişisel hesapta video üretimi için uygun bir Google AI aboneliği gerekir. Her şablonda kendi telefonunla nasıl çekim yapabileceğini de gösteriyoruz.'],
    ['Bilgisayar gerekiyor mu?', 'Hayır. Rehberi telefonundan açabilirsin. Instagram’ı indirmekten ilk videonu paylaşmaya kadar her adımı birlikte yapacağız.'],
    ['Ne kadar zamanımı alır?', `Metinlerin tamamını okumak yaklaşık ${sayac.okumaDk} dakika sürer. Uygulamaları kendi hızında yapabilirsin. Rehberin sonunda 30 günlük bir plan var.`],
    ...(preview ? [
      ['İlerlemem kaydediliyor mu?', 'Evet. İşaretlediğin işler, anket yanıtların ve kaldığın yer bu tarayıcıda saklanır.'],
    ] : [
      ['Aylık ücret var mı?', 'Yok. Bir kere ödersin. Her ay gelen güncellemeler de buna dahil.'],
      ['PDF mi gönderiyorsunuz?', 'Hayır. Rehber internette, sana özel bir sayfada duruyor. Böylece her güncelleme anında sende olur, videolar da sayfanın içinde oynar.'],
      ['Şifremi kaybedersem ne olur?', 'Bize yaz, yenisini gönderelim. Kaldığın yer ve işaretlediğin işler kaybolmaz.'],
    ]),
    ['Benim işime uygun örnek var mı?', 'Fırın, lokanta, berber, çiçekçi ve terzi örnekleri var. Kendi ürününü veya hizmetini göstermek için sana en yakın örnekle başlayabilirsin.'],
  ];

  const body = `${preview ? '' : testStrip(config)}
${siteHeader(config, preview ? { loginLink: false, home: './' } : undefined)}
<main>
<section class="hero kap">
<div class="hero__metin">
<p class="ust-yazi">Esnaf için uygulamalı el kitabı</p>
<h1>Dükkanın internette de <span class="vurgu">açık</span> olsun.</h1>
<p class="hero__giris">Sokağından hiç geçmeyenler de seni bulsun. Dükkanını Instagram’da tanıtmayı, adresini eklemeyi ve ilk videonu paylaşmayı adım adım öğren.</p>
<div class="hero__eylem">
<a class="dugme dugme--buyuk" href="${actionUrl}">${actionLabel}${preview ? '' : ` · ${h(config.price)}`}</a>
${preview ? '<a class="metin-baglanti" href="./oku/#/kitaplik">Kitaplığı gör →</a>' : '<a class="metin-baglanti" href="#icinde">İçinde ne var?</a>'}
</div>
<ul class="hero__meta">
<li>${preview ? 'Şifresiz demo' : 'Tek seferlik ödeme'}</li>
<li>Her ay güncellenir</li>
<li>Telefondan okunur</li>
</ul>
</div>
<div class="hero__gorsel">
${cover(book)}
<p class="el-not el-not--hero">Telefonunu al,<br>birlikte deneyelim.</p>
</div>
</section>

<section class="hikaye">
<div class="kap hikaye__ic">
<p class="ust-yazi">Bu rehber kimin için?</p>
<blockquote class="hikaye__alinti">“Çorbamı bilen bilir. Bilmeyen nereden bilsin?”</blockquote>
<div class="hikaye__metin">
<p>Kadir Usta yıllardır aynı sokakta çorba satıyor. Mahalleli onu tanıyor. Sokağa ilk kez gelen biri ise dükkanın nerede olduğunu, kaçta açıldığını merak ediyor.</p>
<p>Kadir Usta önce Instagram profiline adresini ve çalışma saatlerini ekliyor. Sonra sabah kazanın kapağını açarken kısa bir video çekiyor.</p>
<p><b>Sen de kendi dükkanında aynı adımları izleyebilirsin.</b></p>
</div>
</div>
</section>

<section class="kap bolum-blok" id="icinde">
<p class="ust-yazi">Rehberde ne yapacaksın?</p>
<h2>Sırayla, en basitten başlayarak.</h2>
<ol class="adim-izgara">
${steps.map(([t, d], i) => `<li class="adim-kart"><span class="adim-kart__no">${i + 1}</span><h3>${h(t)}</h3><p>${h(d)}</p></li>`).join('\n')}
</ol>
</section>

<section class="kap bolum-blok">
<div class="iki-kolon">
<div>
<p class="ust-yazi">Uygulamalı dersler</p>
<h2>Gör, dinle, kendi dükkanında dene.</h2>
<p class="bolum-blok__giris">Bir düğmeyi bulamadığında ekrandaki adımları izle. Ne söyleyeceğine karar veremediğinde hazır cümleyi değiştirip dinle.</p>
</div>
<ul class="ozellik-listesi">
${features.map(([ic, t, d]) => `<li><span class="ozellik-listesi__ikon">${ic}</span><div><h3>${h(t)}</h3><p>${h(d)}</p></div></li>`).join('\n')}
</ul>
</div>
</section>

${preview ? '' : `<section class="nasil">
<div class="kap">
<p class="ust-yazi">Aldıktan sonra ne olur?</p>
<h2>Üç adımda rehberindesin.</h2>
<div class="nasil__izgara">
<ol class="nasil__adimlar">
<li><b>Ödemeyi yaparsın.</b> Tek seferlik, abonelik yok.</li>
<li><b>E-postana kitabının bağlantısı gelir.</b> Mesajı telefonundan aç.</li>
<li><b>“Kitabımı aç” düğmesine dokunursun.</b> Kapağa dokun. Sayfayı çevirmek için parmağını sola sürükle.</li>
</ol>
<div class="posta-ornek" aria-hidden="true">
<div class="posta-ornek__ust"><span>${h(config.brand)}</span><span>şimdi</span></div>
<p class="posta-ornek__konu">Kitabın hazır</p>
<p>${h(book.title)} kitaplığına eklendi.</p>
<span class="posta-ornek__dugme">Kitabımı aç</span>
</div>
</div>
<p class="nasil__not"><b>Her ay yeni sürüm.</b> Instagram değiştikçe biz de değiştiriyoruz. Yeni bölümleri de kitaplığında bulursun.</p>
</div>
</section>`}

<section class="kap bolum-blok sss">
<h2>Aklına takılanlar</h2>
${faq.map(([q, a]) => `<details><summary>${h(q)}</summary><p>${h(a)}</p></details>`).join('\n')}
</section>

<section class="son-cagri">
<div class="kap son-cagri__ic">
${cover(book, { size: 'kucuk' })}
<div>
<h2>Kepengi internette de aç.</h2>
<p>${preview ? '' : `Tek seferlik ${h(config.price)}. `}Rehberde ${book.chapters.length} bölüm, ${sayac.ekran} görsel anlatım, ${sayac.yazi} hazır yazı ve 12 video şablonu var.</p>
<a class="dugme dugme--buyuk dugme--acik" href="${actionUrl}">${actionLabel}</a>
</div>
</div>
</section>
</main>
<footer class="site-alt kap">
<p>Esnaf için telefonla uygulanabilen Instagram ve Gemini rehberi.</p>
<p>© ${new Date().getFullYear()} ${h(config.brand)}</p>
</footer>`;

  return layout({
    title: `${book.title} · ${config.brand}`,
    description: book.subtitle,
    body,
    bodyClass: 'sayfa-satis',
    assetBase: preview ? './' : '/',
  });
}

// ---------------------------------------------------------------- Satın alma

export function checkout({ config, book, values = {}, errors = {} }) {
  const field = (name, label, type, hint, extra = '') => `<div class="alan${errors[name] ? ' alan--hata' : ''}">
<label for="${name}">${label}</label>
<input id="${name}" name="${name}" type="${type}" value="${h(values[name] || '')}" ${extra} required>
${errors[name] ? `<p class="alan__hata" role="alert">${h(errors[name])}</p>` : hint ? `<p class="alan__ipucu">${hint}</p>` : ''}
</div>`;

  const body = `${testStrip(config)}
${siteHeader(config)}
<main class="kap odeme">
<section class="odeme__ozet">
${cover(book, { size: 'kucuk' })}
<div>
<p class="ust-yazi">Siparişin</p>
<h1>${h(book.title)}</h1>
<p class="odeme__alt">${h(book.current.ad)} sürümü · ${book.chapters.length} bölüm · ${book.taskIds.size} iş</p>
<ul class="tik-listesi">
<li>Tek seferlik ödeme, abonelik yok</li>
<li>Her ay ücretsiz güncelleme</li>
<li>Telefon, tablet ve bilgisayarda okunur</li>
</ul>
<p class="odeme__fiyat"><span>Toplam</span><b>${h(config.price)}</b></p>
</div>
</section>
<section class="odeme__form kart">
<h2>Bilgilerin</h2>
<form method="post" action="/satin-al" novalidate>
${field('ad', 'Adın soyadın', 'text', '', 'autocomplete="name" maxlength="80"')}
${field('eposta', 'E-posta adresin', 'email', 'Kitabının bağlantısı bu adrese gelecek. Doğru yazdığından emin ol.', 'autocomplete="email" inputmode="email" autocapitalize="off" spellcheck="false"')}
<button class="dugme dugme--buyuk dugme--tam" type="submit">${config.testSales ? 'Deneme satın alımı yap' : `Öde · ${h(config.price)}`}</button>
${
  config.testSales
    ? `<p class="odeme__not"><b>Deneme modu açık.</b> Ödeme adımı atlanır, kimseden para çekilmez. Satın alma sonrası giden e-posta, gerçek adrese değil <a href="/posta">test posta kutusuna</a> düşer.</p>`
    : ''
}
</form>
</section>
</main>`;

  return layout({ title: `Siparişini tamamla · ${config.brand}`, body, bodyClass: 'sayfa-odeme' });
}

export function salesClosed({ config }) {
  const body = `${siteHeader(config)}<main class="kap ortala"><div class="kart kart--dar"><h1>Satış yakında açılıyor</h1><p>Rehberi aldıysan e-postandaki linkle giriş yapabilirsin.</p><a class="dugme" href="/giris">Giriş yap</a></div></main>`;
  return layout({ title: `Satış yakında · ${config.brand}`, body });
}

export function thanks({ config, order }) {
  const body = `${testStrip(config)}
${siteHeader(config, { loginLink: false })}
<main class="kap ortala">
<div class="kart kart--dar tesekkur">
<div class="muhur muhur--buyuk" aria-hidden="true">Alındı</div>
<h1>${order ? `Teşekkürler ${h(firstName(order.name))}.` : 'Teşekkürler.'}</h1>
<p class="tesekkur__giris">${
    order ? `Kitabının bağlantısını <b>${h(order.email)}</b> adresine gönderdik.` : 'Kitabının bağlantısını e-posta adresine gönderdik.'
  }</p>
<ol class="sirali-adimlar">
<li><b>Kitabın hazır</b> başlıklı e-postayı aç.</li>
<li><b>Kitabımı aç</b> düğmesine dokun.</li>
<li>Kapağa dokun. Sayfayı çevirmek için parmağını sola sürükle.</li>
</ol>
<p class="kucuk-not">E-posta birkaç dakikada gelmezse gereksiz (spam) klasörüne de bak.</p>
${
  config.mail.mode === 'test'
    ? `<div class="deneme-kutusu">
<p><b>Deneme modundasın.</b> E-postayı yalnızca test posta kutusunda görebilirsin.</p>
<a class="dugme dugme--tam" href="/posta${order?.mailId ? `?m=${h(order.mailId)}` : ''}">Test posta kutusunu aç ${icon.arrow}</a>
</div>`
    : ''
}
</div>
</main>`;
  return layout({ title: `Teşekkürler · ${config.brand}`, body });
}

// ---------------------------------------------------------------- Giriş

export function login({ config, reader = null, k = '', email = '', error = '', notice = '' }) {
  const passwordField = `<div class="alan${error ? ' alan--hata' : ''}">
<label for="sifre">Şifren</label>
<div class="sifre-alani">
<input id="sifre" name="sifre" type="password" autocomplete="current-password" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="kelime-1234-kelime" required ${reader ? 'autofocus' : ''}>
<button type="button" class="sifre-alani__goster" data-sifre-goster aria-controls="sifre" aria-pressed="false">Göster</button>
</div>
<p class="alan__ipucu">Büyük-küçük harf ve tireler önemli değil.</p>
</div>`;

  const body = `${testStrip(config)}
<main class="giris">
<div class="giris__kart kart">
<a class="marka marka--orta" href="/">${mark()}<span>${h(config.brand)}</span></a>
${notice ? `<p class="bilgi-kutu">${h(notice)}</p>` : ''}
${
  reader
    ? `<p class="giris__selam">Merhaba ${h(firstName(reader.name))},</p><h1>Rehberine hoş geldin.</h1><p class="giris__aciklama">E-postandaki şifreyi yaz, rehberin açılsın.</p>`
    : '<h1>Kitaplığına giriş</h1><p class="giris__aciklama">Satın aldığında e-postana gelen şifreyle giriş yap.</p>'
}
${error ? `<p class="hata-kutu" role="alert">${h(error)}</p>` : ''}
<form method="post" action="/giris">
${
  reader
    ? `<input type="hidden" name="k" value="${h(k)}">`
    : `<div class="alan"><label for="eposta">E-posta adresin</label><input id="eposta" name="eposta" type="email" value="${h(email)}" autocomplete="username" inputmode="email" autocapitalize="off" spellcheck="false" required autofocus></div>`
}
${passwordField}
<button class="dugme dugme--buyuk dugme--tam" type="submit">Giriş yap</button>
</form>
<p class="giris__yardim">Şifreni bulamıyor musun? E-postanda <b>“Kitabın hazır”</b> konulu mesaja bak. Yine bulamazsan o e-postaya cevap yaz, yenisini gönderelim.</p>
${reader ? '<p class="giris__yardim"><a href="/giris">Başka bir hesapla giriş yap</a></p>' : ''}
</div>
</main>`;
  return layout({ title: `Giriş · ${config.brand}`, body, bodyClass: 'sayfa-giris', scripts: ['/assets/giris.js'] });
}

export function tooManyAttempts({ config }) {
  const body = `<main class="giris"><div class="giris__kart kart"><a class="marka marka--orta" href="/">${mark()}<span>${h(config.brand)}</span></a><h1>Biraz bekleyelim</h1><p class="giris__aciklama">Çok fazla yanlış deneme oldu. Güvenliğin için girişi kısa bir süre durdurduk. 15 dakika sonra tekrar dene.</p><a class="dugme dugme--tam" href="/giris">Giriş sayfasına dön</a></div></main>`;
  return layout({ title: `Biraz bekleyelim · ${config.brand}`, body, bodyClass: 'sayfa-giris' });
}

// ---------------------------------------------------------------- Okuyucu kabuğu

export function openBook() {
  return layout({ title: 'Kitabın açılıyor', scripts: ['/assets/ac.js'], body: `<main class="kap ortala"><div class="kart kart--dar"><h1>Kitabın açılıyor…</h1>
<p>Sayfa açılmazsa e-postandaki şifreyi kullanabilirsin.</p><a href="/giris">Şifreyle giriş yap</a></div></main>` });
}

export function reader({ reader: r, book, shelf = [], preview = false }) {
  const assetBase = preview ? '../' : '/';
  const surum = encodeURIComponent(book.current.no);
  const sizes = [
    ['0.92', 'Küçük', '0.85rem'],
    ['1', 'Normal', '1rem'],
    ['1.1', 'Büyük', '1.15rem'],
    ['1.2', 'Çok büyük', '1.3rem'],
  ];
  const body = `<a class="atla" href="#sahne">İçeriğe geç</a>
<header class="ust" id="ust">
<div class="ust__satir">
<a class="ust__ana" href="#/kitaplik"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m14 5-7 7 7 7"/></svg>Kitaplık</a>
<button class="ekle" id="ekle" type="button" hidden>Ana ekrana ekle</button>
<p class="ust__baslik" id="ust-baslik" aria-hidden="true"></p>
<button class="ust__dugme" id="ayrac" type="button" aria-label="Bu sayfaya ayraç koy" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M5 4q0-2 2-2h10q2 0 2 2v17l-7-4.6L5 21Z"/></svg></button>
<button class="ust__dugme" id="ayar-dugmesi" type="button" aria-expanded="false" aria-controls="ayar-paneli" aria-label="Yazı boyutu ve görünüm"><span class="ust__aa" aria-hidden="true">Aa</span></button>
<button class="ust__dugme" id="menu-dugmesi" type="button" aria-expanded="false" aria-controls="cekmece" aria-label="İçindekiler">${icon.menu}</button>
</div>
<div class="okuma-cizgisi" aria-hidden="true"><span id="okuma-cubugu"></span></div>
<div class="ayar-paneli" id="ayar-paneli" hidden>
<p class="ayar-paneli__baslik">Yazı boyutu</p>
<div class="ayar-grubu">${sizes
    .map(([v, label, fs]) => `<button type="button" data-olcek="${v}" aria-label="${label} yazı" aria-pressed="false"><span style="font-size:${fs}">A</span></button>`)
    .join('')}</div>
<p class="ayar-paneli__baslik">Görünüm</p>
<div class="ayar-grubu ayar-grubu--uc"><button type="button" data-tema="kagit" aria-pressed="false">Kağıt</button><button type="button" data-tema="gunduz" aria-pressed="false">Beyaz</button><button type="button" data-tema="gece" aria-pressed="false">Gece</button></div>
<p class="ayar-paneli__baslik">Telefonuna uygun anlatım</p>
<div class="ayar-grubu telefon-ayari"><button type="button" data-telefon="ios">iPhone</button><button type="button" data-telefon="android">Android</button></div>
</div>
</header>
<main id="sahne" tabindex="-1"><div class="yukleniyor"><p>Kitabın açılıyor…</p></div></main>
<main id="ekler" tabindex="-1" hidden></main>
<nav id="sayfalama" aria-label="Sayfa çevir" hidden>
<button type="button" aria-label="Önceki sayfa" id="geri-sayfa"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
<button type="button" id="sayac" title="Sayfaya git" aria-haspopup="dialog"></button>
<button type="button" aria-label="Sonraki sayfa" id="ileri-sayfa"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
<span id="sayfa-duyuru" role="status" aria-atomic="true"></span>
</nav>
<dialog id="pencere" aria-labelledby="pencere-adi"><header><h2 id="pencere-adi"></h2><button class="ust__dugme" aria-label="Kapat" type="button" data-kapat>${icon.close}</button></header><div></div></dialog>
<div id="secim" hidden><button type="button" data-vurgula>Vurgula</button><button type="button" data-not>Not ekle</button></div>
<div class="perde" id="perde" hidden></div>
<aside class="cekmece" id="cekmece" aria-label="İçindekiler" hidden>
<div class="cekmece__ust"><p class="cekmece__baslik">İçindekiler</p><button class="ust__dugme" id="cekmece-kapat" type="button" aria-label="Kapat">${icon.close}</button></div>
<nav id="icindekiler"></nav>
<div class="cekmece__alt">
${preview ? '<a class="cizgili-dugme" href="../">Tanıtım sayfasına dön</a>' : `<p class="cekmece__okur"><b>${h(r.name)}</b><span>${h(r.email)}</span></p>
<form method="post" action="/cikis"><button class="cizgili-dugme" type="submit">Çıkış yap</button></form>`}
</div>
</aside>
<div class="sayfa-alt" id="terim-kutusu" role="dialog" aria-labelledby="terim-baslik" hidden>
<div class="sayfa-alt__ic">
<p class="sayfa-alt__etiket">Sözlük</p>
<h2 class="sayfa-alt__baslik" id="terim-baslik"></h2>
<p class="sayfa-alt__metin" id="terim-metin"></p>
<div class="sayfa-alt__alt"><a href="#/sozluk" id="terim-sozluk">Bütün sözlük</a><button class="dugme dugme--kucuk" type="button" id="terim-kapat">Anladım</button></div>
</div>
</div>
<div class="buyutec" id="buyutec" hidden><button class="buyutec__kapat" type="button" aria-label="Kapat">${icon.close}</button><img alt=""></div>
<div class="bildirim" id="bildirim" role="status" aria-live="polite"></div>`;

  return layout({
    title: `${book.title} · Kitaplık`,
    body,
    bodyClass: 'okuyucu',
    head: `<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Kitaplık">
<script src="${assetBase}assets/tema.js?v=${surum}"></script>
<link rel="stylesheet" href="${assetBase}assets/okuyucu.css?v=${surum}">
<link rel="stylesheet" href="${assetBase}assets/atolye.css?v=${surum}">
<link rel="stylesheet" href="${assetBase}assets/kitap.css?v=${surum}">
<script type="module" src="${assetBase}assets/okuyucu.js?v=${surum}"></script>`,
    assetBase,
  }).replace('<body class="okuyucu">', `<body class="okuyucu" data-kitap="${h(book.id)}"${preview ? ' data-onizleme' : ` data-okur="${h(firstName(r.name))}" data-hesap="${h(r.id)}" data-kitaplar="${h(JSON.stringify(shelf))}"`}>`);
}

// ---------------------------------------------------------------- Test posta kutusu

export function inbox({ config, mails, selected }) {
  const list = mails.length
    ? mails
        .map(
          (m) => `<li><a class="posta-satiri${selected?.id === m.id ? ' posta-satiri--secili' : ''}" href="/posta?m=${h(m.id)}">
<span class="posta-satiri__kimden">${h(m.from.replace(/\s*<.*>/, ''))}</span>
<span class="posta-satiri__tarih">${h(formatDate(Date.parse(m.at)))}</span>
<span class="posta-satiri__konu">${h(m.subject)}</span>
<span class="posta-satiri__kime">Kime: ${h(m.to)}</span>
</a></li>`,
        )
        .join('')
    : '<li class="posta-bos">Henüz e-posta yok. <a href="/satin-al">Bir deneme satın alımı yap</a>, e-posta buraya düşsün.</li>';

  const viewer = selected
    ? `<article class="posta-goster">
<header class="posta-goster__ust">
<h2>${h(selected.subject)}</h2>
<dl>
<div><dt>Kimden</dt><dd>${h(selected.from)}</dd></div>
<div><dt>Kime</dt><dd>${h(selected.toName ? `${selected.toName} <${selected.to}>` : selected.to)}</dd></div>
<div><dt>Tarih</dt><dd>${h(formatDate(Date.parse(selected.at)))}</dd></div>
</dl>
<a class="cizgili-dugme" href="/posta/${h(selected.id)}.eml" download>Mail uygulamasında aç (.eml)</a>
</header>
<iframe class="posta-goster__govde" src="/posta/${h(selected.id)}/govde" title="E-posta içeriği" sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation"></iframe>
</article>`
    : '<div class="posta-goster posta-goster--bos"><p>Okumak için soldan bir e-posta seç.</p></div>';

  const body = `<div class="posta-ust">
<div class="posta-ust__ic">
<a class="marka marka--kucuk" href="/">${mark()}<span>Test posta kutusu</span></a>
<p>Sadece deneme modunda ve bu bilgisayardan açılır. Gerçek sistemde bu e-postalar alıcının kendi posta kutusuna gider.</p>
</div>
</div>
<main class="posta${selected ? ' posta--secili' : ''}">
<section class="posta-liste">
<h1 class="posta-liste__baslik">Gelen kutusu <span>${mails.length}</span></h1>
<ul>${list}</ul>
</section>
${viewer}
</main>`;
  return layout({ title: `Test posta kutusu · ${config.brand}`, body, bodyClass: 'sayfa-posta' });
}

export function mailBodyForInbox(mail) {
  // Linkler iframe'in değil, sayfanın kendisinde açılsın: alıcı gibi akışı aynen yaşayalım.
  return mail.html.replace('<head>', '<head><base target="_top">');
}

// ---------------------------------------------------------------- Yönetim

export function adminLogin({ config, error = '' }) {
  const body = `<main class="giris"><div class="giris__kart kart">
<a class="marka marka--orta" href="/">${mark()}<span>${h(config.brand)} · Yönetim</span></a>
<h1>Yönetim girişi</h1>
<p class="giris__aciklama">Anahtar, sunucu ilk açıldığında <code>data/yonetim-anahtari.txt</code> dosyasına yazıldı.</p>
${error ? `<p class="hata-kutu" role="alert">${h(error)}</p>` : ''}
<form method="post" action="/yonetim/giris">
<div class="alan"><label for="anahtar">Yönetim anahtarı</label><input id="anahtar" name="anahtar" type="password" autocomplete="off" required autofocus></div>
<button class="dugme dugme--tam" type="submit">Giriş</button>
</form></div></main>`;
  return layout({ title: `Yönetim · ${config.brand}`, body, bodyClass: 'sayfa-giris' });
}

export function admin({ config, readers, book, pollStats, message = '' }) {
  const rows = readers
    .map(
      (r) => `<tr>
<td><b>${h(r.name)}</b><br><span class="soluk">${h(r.email)}</span></td>
<td>${h(formatDate(r.createdAt))}<br><span class="soluk">${r.source === 'deneme-satis' ? 'Deneme satışı' : 'Elle eklendi'}</span></td>
<td>${r.lastLoginAt ? h(formatDate(r.lastLoginAt)) : '<span class="soluk">Henüz girmedi</span>'}</td>
<td>${r.sessions}</td>
<td>${r.done}/${book.taskIds.size}</td>
<td><form method="post" action="/yonetim/okur/${h(r.id)}/yeni-sifre"><button class="cizgili-dugme" type="submit">Yeni şifre gönder</button></form></td>
</tr>`,
    )
    .join('');

  const polls = pollStats
    .map(
      (p) => `<div class="anket-sonuc">
<p class="anket-sonuc__soru">${h(p.question)} <span class="soluk">(${p.total} cevap)</span></p>
${p.options
  .map(
    (o) => `<div class="anket-sonuc__satir"><span>${h(o.label)}</span><span class="anket-sonuc__cubuk"><span style="width:${p.total ? Math.round((o.count / p.total) * 100) : 0}%"></span></span><b>${o.count}</b></div>`,
  )
  .join('')}
</div>`,
    )
    .join('');

  const body = `${testStrip(config)}
<header class="site-ust kap"><a class="marka" href="/">${mark()}<span>${h(config.brand)} · Yönetim</span></a><a class="site-ust__giris" href="/">Siteye dön</a></header>
<main class="kap yonetim">
${message ? `<p class="bilgi-kutu" role="status">${h(message)}</p>` : ''}
<section class="kart">
<h2>Okur ekle</h2>
<p class="soluk">Ödemeyi başka yerden aldıysan (havale, Shopier, elden) okuru buradan ekle. Giriş linki ve şifre e-postasına gider.</p>
<form class="yonetim__form" method="post" action="/yonetim/okur">
<div class="alan"><label for="ad">Ad soyad</label><input id="ad" name="ad" required maxlength="80"></div>
<div class="alan"><label for="eposta">E-posta</label><input id="eposta" name="eposta" type="email" required></div>
<button class="dugme" type="submit">Ekle ve e-posta gönder</button>
</form>
</section>
<section class="kart">
<h2>Okurlar <span class="soluk">${readers.length}</span></h2>
<div class="tablo"><table>
<thead><tr><th>Okur</th><th>Kayıt</th><th>Son giriş</th><th>Açık oturum</th><th>İş</th><th></th></tr></thead>
<tbody>${rows || '<tr><td colspan="6" class="soluk">Henüz okur yok.</td></tr>'}</tbody>
</table></div>
</section>
<section class="kart">
<h2>Okurlar ne diyor?</h2>
<p class="soluk">Rehberin içindeki anketlerin sonuçları. Sonraki sürümü planlarken bak.</p>
${polls}
</section>
</main>`;
  return layout({ title: `Yönetim · ${config.brand}`, body, bodyClass: 'sayfa-yonetim' });
}

// ---------------------------------------------------------------- Hata

export function errorPage({ config, status, title, text }) {
  const body = `${siteHeader(config)}<main class="kap ortala"><div class="kart kart--dar"><p class="ust-yazi">${status}</p><h1>${h(title)}</h1><p>${h(text)}</p><a class="dugme" href="/">Ana sayfaya dön</a></div></main>`;
  return layout({ title: `${title} · ${config.brand}`, body });
}

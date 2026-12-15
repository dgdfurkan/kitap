import { atolyeBaglantisi, atolyeCiz, dersleriKur, esc, panoyaYaz, geminiAdresi, istekHazirla, kayitliProje, kopyalaVeAc } from './atolye.js';
import { profiliKur } from './instagram.js';

// Okuyucu: sayfaları çizer ve rehberin etkileşimlerini yönetir.

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const azHareket = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const yol = (d, w = 2.2) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const IKON = {
  ok: yol('M5 12h13M13 6l6 6-6 6', 2.4),
  tik: yol('M5 12.5l4.2 4.2L19 7', 3),
  asagi: yol('M12 5v13M6 13l6 6 6-6', 2.4),
  saat: yol('M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z'),
  liste: yol('M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01', 2.4),
  medya: yol('M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v11a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17.5zM10 9.2v5.6l4.6-2.8z'),
  kopya: yol('M9 9h10v11H9zM5 15V4h10'),
  kitap: yol('M5 4.5h9a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3zM17 20h2V7.5'),
  ara: yol('M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4', 2.4),
  ev: yol('M4 11l8-6.5 8 6.5M6.5 9.5V19h11V9.5'),
  oynat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10-6.5z" fill="currentColor"/></svg>',
  durdur: yol('M8 5v14M16 5v14', 2.8),
  bayrak: yol('M6 21V4m0 1h11l-2.5 4L17 13H6'),
  soru: yol('M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17.5h.01M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z'),
};

const kitapId = document.body.dataset.kitap;
const okurAdi = document.body.dataset.okur || '';
const onizleme = document.body.hasAttribute('data-onizleme');
const onizlemeKaydi = `rehber-onizleme:${new URL('.', location.href).pathname}${kitapId}`;
const sahne = $('#sahne');
const ust = $('#ust');
const ustBaslik = $('#ust-baslik');
const durumKutusu = $('#durum');
const okumaCubugu = $('#okuma-cubugu');
const devamCipi = $('#devam-cipi');

let kitap = null;
let ilerleme = null;
let surumSirasi = new Map();
let oncekiSurum = null;
let sozluk = new Map();
let aktifBolum = null;
let temizlikler = [];

baslat();

async function baslat() {
  ayarlariBagla();
  cekmeceyiBagla();
  etkilesimleriBagla();
  kaydirmayiBagla();
  terimKutusunuBagla();
  buyuteciBagla();

  try {
    if (onizleme) {
      kitap = await api('./kitap.json');
      ilerleme = {
        gorevler: {},
        anketler: {},
        acilan: {},
        okunan: {},
        son: null,
        ilkSurum: kitap.surum.no,
        surumGoruldu: null,
        ...yerel(onizlemeKaydi),
      };
    } else {
      [kitap, ilerleme] = await Promise.all([api(`/api/kitap/${kitapId}`), api(`/api/ilerleme/${kitapId}`)]);
    }
  } catch (hata) {
    if (hata.message === 'oturum') return;
    sahne.innerHTML = `<div class="yukleniyor"><p>Rehber yüklenemedi. İnternet bağlantını kontrol edip tekrar dene.</p><button class="dugme" type="button" id="tekrar-dene">Tekrar dene</button></div>`;
    $('#tekrar-dene').addEventListener('click', () => location.reload());
    return;
  }

  surumSirasi = new Map(kitap.surumler.map((s, i) => [s.no, i]));
  sozluk = new Map(kitap.sozluk.map((s) => [s.terim, s.anlam]));
  oncekiSurum = ilerleme.surumGoruldu && ilerleme.surumGoruldu !== kitap.surum.no ? ilerleme.surumGoruldu : null;
  // İlk girişte not gösterilmez. Güncelleme notu ise ana sayfada gösterilince görüldü sayılır.
  if (!ilerleme.surumGoruldu) kaydet({ surumGoruldu: kitap.surum.no });

  window.addEventListener('hashchange', yonlendir);
  yonlendir();
}

// ---------------------------------------------------------------- sunucu

async function api(url, secenek = {}) {
  const yanit = await fetch(url, {
    ...secenek,
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
  });
  if (yanit.status === 401) {
    location.href = '/giris';
    throw new Error('oturum');
  }
  if (!yanit.ok) throw new Error(`HTTP ${yanit.status}`);
  return yanit.json();
}

let kuyruk = Promise.resolve();

// Ekran hemen güncellenir. Sunucu kayıtları sırayla gönderilir.
function kaydet(yama) {
  if (yama.gorev) {
    if (yama.gorev.deger) ilerleme.gorevler[yama.gorev.id] = Date.now();
    else delete ilerleme.gorevler[yama.gorev.id];
  }
  if (yama.anket) ilerleme.anketler[yama.anket.id] = yama.anket.secim;
  if (yama.acildi) {
    ilerleme.acilan[yama.acildi] ??= Date.now();
    ilerleme.son = yama.acildi;
  }
  if (yama.okundu) ilerleme.okunan[yama.okundu] ??= Date.now();
  if (yama.surumGoruldu) ilerleme.surumGoruldu = yama.surumGoruldu;

  if (onizleme) {
    yerel(onizlemeKaydi, ilerleme);
    return;
  }

  kuyruk = kuyruk
    .then(() => api(`/api/ilerleme/${kitapId}`, { method: 'POST', body: JSON.stringify(yama) }))
    .catch((hata) => {
      if (hata.message !== 'oturum') bildir('Kaydedilemedi. İnternet bağlantını kontrol et.');
    });
}

function yerel(anahtar, deger) {
  try {
    if (deger === undefined) return JSON.parse(localStorage.getItem(anahtar) || 'null');
    localStorage.setItem(anahtar, JSON.stringify(deger));
  } catch {
    /* gizli sekmede localStorage kapalı olabilir */
  }
  return null;
}

// ---------------------------------------------------------------- hesaplar

const yapilanSayisi = () => kitap.bolumler.reduce((t, b) => t + b.gorevler.filter((id) => ilerleme.gorevler[id]).length, 0);
const genelYuzde = () => (kitap.toplamGorev ? Math.round((yapilanSayisi() / kitap.toplamGorev) * 100) : 0);

function bolumDurumu(b) {
  const toplam = b.gorevler.length;
  const yapilan = b.gorevler.filter((id) => ilerleme.gorevler[id]).length;
  const okundu = Boolean(ilerleme.okunan[b.slug]);
  const bitti = toplam > 0 ? yapilan === toplam : okundu;
  const oran = toplam > 0 ? yapilan / toplam : okundu ? 1 : 0;
  return { toplam, yapilan, bitti, oran, acildi: Boolean(ilerleme.acilan[b.slug]) };
}

// Yeni sürümde eklenen ve okurun henüz açmadığı bölüm.
function yeniMi(b) {
  const ilk = surumSirasi.get(ilerleme.ilkSurum) ?? 0;
  return (surumSirasi.get(b.surum) ?? 0) > ilk && !ilerleme.acilan[b.slug];
}

function devamBolumu() {
  const liste = kitap.bolumler;
  const sonIndeks = Math.max(0, liste.findIndex((b) => b.slug === ilerleme.son));
  return liste.slice(sonIndeks).find((b) => !bolumDurumu(b).bitti) || liste.find((b) => !bolumDurumu(b).bitti) || null;
}

function selam() {
  const saat = new Date().getHours();
  if (saat >= 5 && saat < 11) return 'Günaydın';
  if (saat >= 11 && saat < 18) return 'İyi günler';
  if (saat >= 18 && saat < 23) return 'İyi akşamlar';
  return 'İyi geceler';
}

const numaraVeyaSimge = (b) => (b.numara != null ? String(b.numara) : IKON[b.simge] || IKON.kitap);

// ---------------------------------------------------------------- yönlendirme

function yonlendir() {
  for (const temizle of temizlikler) temizle();
  temizlikler = [];
  devamCipi.hidden = true;

  const eslesme = location.hash.match(/^#\/bolum\/([\w-]+)(?:\/([\w-]+))?/);
  const bolum = eslesme && kitap.bolumler.find((b) => b.slug === eslesme[1]);
  aktifBolum = bolum || null;
  document.body.dataset.gorunum = bolum ? 'bolum' : 'ana';

  if (bolum) bolumCiz(bolum, eslesme[2]);
  else if (location.hash === '#/videolar' || location.hash.startsWith('#/video/')) {
    document.title = `Video şablonları · ${kitap.baslik}`;
    ustBaslik.textContent = 'Video şablonları';
    durumKutusu.innerHTML = '';
    okumaCubugu.style.width = '0';
    atolyeCiz(sahne, location.hash.split('/')[2], bildir, temizlikler);
    window.scrollTo(0, 0);
  }
  else if (location.hash === '#/yazilar') yazilarCiz();
  else if (location.hash === '#/sozluk') sozlukCiz();
  else anaSayfaCiz();

  icindekileriCiz();
  ust.classList.remove('ust--gizli', 'ust--durumlu');
  sahne.focus({ preventScroll: true });
}

// ---------------------------------------------------------------- ana sayfa

function anaSayfaCiz() {
  document.title = `${kitap.baslik} · Rehberim`;
  ustBaslik.textContent = '';
  durumKutusu.innerHTML = '';
  okumaCubugu.style.width = '0';

  const toplam = kitap.toplamGorev;
  const yapilan = yapilanSayisi();
  const yuzde = genelYuzde();
  const devam = devamBolumu();
  const hicBaslamadi = yapilan === 0 && Object.keys(ilerleme.acilan).length === 0;
  const ilerlemeNotu = onizleme
    ? 'İşaretlerin ve kaldığın yer bu tarayıcıda saklanır.'
    : 'Yaptığın her iş kaydediliyor. Telefondan da bilgisayardan da aynı yerden devam edersin.';

  if (oncekiSurum && ilerleme.surumGoruldu !== kitap.surum.no) kaydet({ surumGoruldu: kitap.surum.no });
  const yeniSurum = oncekiSurum
    ? `<section class="yeni-surum" role="status"><p class="yeni-surum__etiket">Rehberin güncellendi · Sürüm ${esc(kitap.surum.no)}</p><ul>${kitap.surum.notlar.map((n) => `<li>${esc(n)}</li>`).join('')}</ul></section>`
    : '';

  const halka = (() => {
    const r = 30;
    const cevre = 2 * Math.PI * r;
    return `<svg class="halka" viewBox="0 0 72 72" aria-hidden="true"><circle cx="36" cy="36" r="${r}" class="halka__iz"/><circle cx="36" cy="36" r="${r}" class="halka__dolu" stroke-dasharray="${cevre}" stroke-dashoffset="${cevre * (1 - yuzde / 100)}"/></svg>`;
  })();

  const ozet = devam
    ? `<a class="ozet__devam" href="#/bolum/${devam.slug}">
<span class="ozet__devam-etiket">${hicBaslamadi ? 'Buradan başla' : 'Sıradaki adım'}</span>
<span class="ozet__devam-baslik">${esc(devam.baslik)}</span>
<span class="ozet__devam-meta">${esc(devam.etiket)} · ${devam.okumaDk} dk okuma${devam.gorevler.length ? ` · ${devam.gorevler.length} iş` : ''}</span>
<span class="ozet__devam-ok">${IKON.ok}</span>
</a>`
    : `<div class="ozet__bitti"><b>Bütün işleri bitirdin.</b> Eline sağlık. Yeni sürüm geldiğinde burada görürsün.</div>`;

  const yolHaritasi = kitap.bolumler
    .map((b) => {
      const d = bolumDurumu(b);
      const simdi = devam && b.slug === devam.slug;
      const durum = d.bitti ? 'bitti' : simdi ? 'simdi' : d.yapilan > 0 || d.acildi ? 'basladi' : 'sonra';
      const etiketEk = d.bitti ? 'Tamamlandı' : simdi ? 'Şu an buradasın' : '';
      return `<li class="yol__adim yol__adim--${durum}">
<a href="#/bolum/${b.slug}">
<span class="yol__nokta" aria-hidden="true">${d.bitti ? IKON.tik : numaraVeyaSimge(b)}</span>
<span class="yol__govde">
<span class="yol__etiket">${esc(b.etiket)}${etiketEk ? `<span class="yol__durum">${etiketEk}</span>` : ''}${yeniMi(b) ? '<span class="rozet">Yeni</span>' : ''}</span>
<span class="yol__baslik">${esc(b.baslik)}</span>
${b.ozet ? `<span class="yol__ozet">${esc(b.ozet)}</span>` : ''}
<span class="yol__meta"><span>${IKON.saat}${b.okumaDk} dk</span>${b.gorevler.length ? `<span>${IKON.tik}${d.yapilan}/${d.toplam} iş</span>` : ''}${b.medyaSayisi ? `<span>${IKON.medya}${b.medyaSayisi} görsel</span>` : ''}</span>
${d.toplam ? `<span class="yol__cubuk"><span style="width:${Math.round(d.oran * 100)}%"></span></span>` : ''}
</span>
</a>
</li>`;
    })
    .join('');

  const yaziSayisi = kitap.bolumler.reduce((t, b) => t + b.yaziSayisi, 0);
  const siradaki = kitap.siradaki
    ? `<div class="surum__siradaki"><p class="kucuk-baslik">${esc(kitap.siradaki.ad)} sürümünde geliyor</p><ul>${kitap.siradaki.basliklar.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>`
    : '';

  sahne.innerHTML = `<section class="ana">
<header class="ana__bas">
<p class="ana__selam">${onizleme ? 'Rehberin demosu' : `${esc(selam())}${okurAdi ? `, ${esc(okurAdi)}` : ''}`}</p>
<h1>${esc(kitap.baslik)}</h1>
</header>
${yeniSurum}
<section class="ozet" aria-label="İlerlemen">
<div class="ozet__ust">
<div class="ozet__halka">${halka}<span class="ozet__yuzde"><b>${yuzde}</b>%</span></div>
<div class="ozet__metin"><p class="ozet__buyuk">${yapilan === 0 ? 'Henüz başlamadın' : yapilan === toplam ? 'Rehber bitti' : `${toplam} işten ${yapilan} tanesi tamam`}</p><p class="ozet__kucuk">${hicBaslamadi && !onizleme ? 'Her bölüm birkaç küçük işle biter. Yaptıkça bu halka dolar.' : ilerlemeNotu}</p></div>
</div>
${ozet}
</section>
<div class="hizli-yol">
<a href="#/bolum/yapay-zeka">Dükkan bilgilerim <span>→</span></a>
<a href="#/bolum/instagram">Instagram hesabımı düzenle <span>→</span></a>
<a href="#/bolum/instagram/b-4-profilini-doldur">Biyografimi hazırla <span>→</span></a>
</div>
<h2 class="ana__alt-baslik">Yol haritası</h2>
<ol class="yol">${yolHaritasi}</ol>
<h2 class="ana__alt-baslik">Araçlar</h2>
${atolyeBaglantisi()}
<div class="araclar">
<a class="arac" href="#/yazilar"><span class="arac__ikon">${IKON.kopya}</span><span><b>Hazır yazılar</b><small>${yaziSayisi} yazı, tek dokunuşla kopyala</small></span>${IKON.ok}</a>
<a class="arac" href="#/sozluk"><span class="arac__ikon">${IKON.kitap}</span><span><b>Sözlük</b><small>${kitap.sozluk.length} kelimenin sade anlamı</small></span>${IKON.ok}</a>
</div>
<section class="surum">
<p class="kucuk-baslik">Okuduğun sürüm</p>
<p class="surum__no">Sürüm ${esc(kitap.surum.no)} · ${esc(kitap.surum.ad)}</p>
<ul>${kitap.surum.notlar.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>
${siradaki}
</section>
</section>`;
  window.scrollTo(0, 0);
}

// ---------------------------------------------------------------- bölüm

function basliklariKatla(secici, sinir, tur) {
  for (const baslik of $$(secici, sahne)) {
    const detay = document.createElement('details');
    detay.className = tur;
    const ozet = document.createElement('summary');
    detay.append(ozet);
    while (baslik.nextElementSibling && !baslik.nextElementSibling.matches(sinir)) {
      detay.append(baslik.nextElementSibling);
    }
    baslik.replaceWith(detay);
    ozet.append(baslik);
  }
}

function basligaGit(hedef, behavior = 'auto') {
  if (!hedef) return;
  const detay = hedef.closest('details');
  if (detay) detay.open = true;
  (detay || hedef).scrollIntoView({ block: 'start', behavior });
}

function bolumCiz(b, hedefBaslik) {
  const i = kitap.bolumler.indexOf(b);
  const onceki = kitap.bolumler[i - 1];
  const sonraki = kitap.bolumler[i + 1];
  document.title = `${b.kisa} · ${kitap.baslik}`;
  ustBaslik.textContent = b.kisa;

  const son = sonraki
    ? `<a class="sonraki" href="#/bolum/${sonraki.slug}"><span class="sonraki__etiket">Sıradaki · ${esc(sonraki.etiket)}</span><span class="sonraki__baslik">${esc(sonraki.baslik)}</span><span class="sonraki__ok">${IKON.ok}</span></a>`
    : `<div class="bitis"><h2>Rehberin sonuna geldin.</h2><p>${onizleme ? 'Şimdi iş başına.' : 'Şimdi iş başına. Yeni bölümleri aynı bağlantı ve şifreyle açabilirsin.'}</p><a class="dugme" href="#/">Yol haritasına dön</a></div>`;

  const adimAdim = b.basliklar.length >= 6;
  const icindekiler = !adimAdim && b.basliklar.length > 2
    ? `<details class="bolum__harita"><summary><span>${IKON.liste}Bu bölümde ${b.basliklar.length} başlık var</span><span class="bolum__harita-ac" aria-hidden="true"></span></summary><ol>${b.basliklar
        .map((x) => `<li><a href="#/bolum/${b.slug}/${x.id}" data-baslik="${x.id}">${esc(x.baslik)}</a></li>`)
        .join('')}</ol></details>`
    : '';

  sahne.innerHTML = `<article class="bolum">
<header class="bolum__bas">
<p class="bolum__etiket">${esc(b.etiket)}${yeniMi(b) ? '<span class="rozet">Yeni</span>' : ''}</p>
<h1>${esc(b.baslik)}</h1>
<ul class="bolum__meta"><li>${IKON.saat}${b.okumaDk} dk okuma</li>${b.gorevler.length ? `<li>${IKON.tik}${b.gorevler.length} iş</li>` : ''}${b.medyaSayisi ? `<li>${IKON.medya}${b.medyaSayisi} görsel</li>` : ''}${b.yaziSayisi ? `<li>${IKON.kopya}${b.yaziSayisi} hazır yazı</li>` : ''}</ul>
${icindekiler}
</header>
<div class="icerik">${b.html}</div>
<footer class="bolum__son">
${son}
<nav class="bolum__alt-nav">${onceki ? `<a href="#/bolum/${onceki.slug}"><span aria-hidden="true">←</span> ${esc(onceki.kisa)}</a>` : '<span></span>'}<a href="#/">Yol haritası</a></nav>
</footer>
</article>`;

  if (b.slug === 'sorular') basliklariKatla('.icerik > h3', 'h2, h3, .anket', 'soru-detay');
  if (adimAdim) basliklariKatla('.icerik > h2', 'h2, .anket, .gorevler', 'ders-detay');
  dersleriKur(sahne, bildir, temizlikler);
  profiliKur(sahne, bildir, temizlikler);
  bosluklariHazirla();
  for (const kutu of $$('input[data-gorev]', sahne)) kutu.checked = Boolean(ilerleme.gorevler[kutu.dataset.gorev]);
  for (const grup of $$('.gorevler', sahne)) muhuruGuncelle(grup, false);
  for (const anket of $$('.anket', sahne)) {
    const secim = ilerleme.anketler[anket.dataset.anket];
    if (Number.isInteger(secim)) anketiGoster(anket, secim, false);
  }
  const ilkGorev = $('.gorevler', sahne);
  if (ilkGorev) ilkGorev.id = 'isler';

  for (const fig of $$('.ekran', sahne)) temizlikler.push(ekranTuruKur(fig));
  temizlikler.push(belirmeyiIzle());

  if (ilerleme.son !== b.slug || !ilerleme.acilan[b.slug]) kaydet({ acildi: b.slug });

  if (!ilerleme.okunan[b.slug] && 'IntersectionObserver' in window) {
    const gozlemci = new IntersectionObserver((kayitlar) => {
      if (kayitlar.some((k) => k.isIntersecting)) {
        kaydet({ okundu: b.slug });
        gozlemci.disconnect();
      }
    });
    gozlemci.observe($('.bolum__son', sahne));
    temizlikler.push(() => gozlemci.disconnect());
  }

  durumuCiz();
  const hedef = hedefBaslik && document.getElementById(hedefBaslik);
  if (hedef) {
    basligaGit(hedef);
  } else {
    window.scrollTo(0, 0);
    kaldigiYeriTeklifEt(b);
  }
  kaydirmaGuncelle(true);
}

// Okunan bölümün adı ve rehberin geneli: yukarı kaydırınca başlığın altında açılır.
function durumuCiz() {
  if (!aktifBolum) return;
  const d = bolumDurumu(aktifBolum);
  const parcalar = kitap.bolumler
    .map((b) => {
      const bd = bolumDurumu(b);
      return `<span class="durum__parca${b === aktifBolum ? ' durum__parca--simdi' : ''}${bd.bitti ? ' durum__parca--bitti' : ''}"><span style="width:${Math.round(bd.oran * 100)}%"></span></span>`;
    })
    .join('');
  durumKutusu.innerHTML = `<div class="durum__ic">
<div class="durum__satir"><span class="durum__yer"><b>${esc(aktifBolum.etiket)}</b><span id="durum-baslik"></span></span><span class="durum__genel">İlerleme %${genelYuzde()}</span></div>
<div class="durum__parcalar">${parcalar}</div>
${d.toplam ? `<div class="durum__satir durum__satir--alt"><span>Bu bölümde ${d.yapilan}/${d.toplam} iş yapıldı</span><a href="#isler" data-isler>İşlere git ${IKON.asagi}</a></div>` : ''}
</div>`;
}

// ---------------------------------------------------------------- hazır yazılar ve sözlük

function yazilarCiz() {
  document.title = `Hazır yazılar · ${kitap.baslik}`;
  ustBaslik.textContent = 'Hazır yazılar';
  durumKutusu.innerHTML = '';
  okumaCubugu.style.width = '0';
  const sablon = document.createElement('template');
  const gruplar = kitap.bolumler
    .map((b) => {
      sablon.innerHTML = b.html;
      const yazilar = $$('.komut', sablon.content);
      if (!yazilar.length) return '';
      return `<section class="yazilar__grup"><h2><a href="#/bolum/${b.slug}">${esc([...new Set([b.etiket, b.kisa])].join(' · '))}</a></h2>${yazilar.map((y) => y.outerHTML).join('')}</section>`;
    })
    .join('');
  sahne.innerHTML = `<section class="arac-sayfa">
<a class="geri" href="#/">← Yol haritası</a>
<h1>Hazır yazılar</h1>
<p class="arac-sayfa__giris">Sarı alanları doldur. <b>Kopyala ve Gemini’yi aç</b> düğmesine dokun. Mesaj kutusuna basılı tut, yapıştır ve gönder.</p>
${gruplar}
</section>`;
  bosluklariHazirla();
  window.scrollTo(0, 0);
}

function sozlukCiz() {
  document.title = `Sözlük · ${kitap.baslik}`;
  ustBaslik.textContent = 'Sözlük';
  durumKutusu.innerHTML = '';
  okumaCubugu.style.width = '0';
  const liste = [...kitap.sozluk].sort((a, b) => a.terim.localeCompare(b.terim, 'tr'));
  sahne.innerHTML = `<section class="arac-sayfa">
<a class="geri" href="#/">← Yol haritası</a>
<h1>Sözlük</h1>
<p class="arac-sayfa__giris">Rehberde altı noktalı çizili kelimelere dokununca anlamı açılır. Hepsi burada da var.</p>
<label class="ara"><span class="ara__ikon">${IKON.ara}</span><input type="search" id="sozluk-ara" placeholder="Kelime ara" autocomplete="off" aria-label="Sözlükte ara"></label>
<dl class="sozluk">${liste.map((s) => `<div class="sozluk__satir" data-ara="${esc(s.terim.toLocaleLowerCase('tr'))} ${esc(s.anlam.toLocaleLowerCase('tr'))}"><dt>${esc(s.terim)}</dt><dd>${esc(s.anlam)}</dd></div>`).join('')}</dl>
<p class="sozluk__bos" hidden>Bu kelime sözlükte yok. Gemini’ye sorabilirsin: “[kelime] ne demek, sade anlat.”</p>
</section>`;
  const ara = $('#sozluk-ara');
  ara.addEventListener('input', () => {
    const q = ara.value.trim().toLocaleLowerCase('tr');
    let gorunen = 0;
    for (const satir of $$('.sozluk__satir', sahne)) {
      const uyar = !q || satir.dataset.ara.includes(q);
      satir.hidden = !uyar;
      if (uyar) gorunen += 1;
    }
    $('.sozluk__bos', sahne).hidden = gorunen > 0;
  });
  window.scrollTo(0, 0);
}

// ---------------------------------------------------------------- içindekiler (çekmece)

function icindekileriCiz() {
  const simdiki = aktifBolum?.slug;
  const satirlar = kitap.bolumler
    .map((b) => {
      const d = bolumDurumu(b);
      return `<li><a class="cek-satir${d.bitti ? ' cek-satir--bitti' : ''}" href="#/bolum/${b.slug}"${b.slug === simdiki ? ' aria-current="page"' : ''}>
<span class="cek-satir__nokta" aria-hidden="true">${d.bitti ? IKON.tik : numaraVeyaSimge(b)}</span>
<span class="cek-satir__metin"><small>${esc(b.etiket)}${yeniMi(b) ? ' <span class="rozet">Yeni</span>' : ''}</small>${esc(b.baslik)}</span>
<span class="cek-satir__sag">${d.toplam ? `${d.yapilan}/${d.toplam}` : ''}</span>
</a></li>`;
    })
    .join('');
  $('#icindekiler').innerHTML = `<a class="cek-ana" href="#/">${IKON.ev}Yol haritası</a>
<a class="cek-ana" href="#/videolar">${IKON.medya}Video şablonları</a>
<ol class="cek-liste">${satirlar}</ol>
<p class="cekmece__ara-baslik">Araçlar</p>
<a class="cek-ana" href="#/yazilar">${IKON.kopya}Hazır yazılar</a>
<a class="cek-ana" href="#/sozluk">${IKON.kitap}Sözlük</a>`;
}

// ---------------------------------------------------------------- kaydırma: başlık, ilerleme, kaldığın yer

function kaydirmayiBagla() {
  let bekliyor = false;
  window.addEventListener(
    'scroll',
    () => {
      if (bekliyor) return;
      bekliyor = true;
      requestAnimationFrame(() => {
        bekliyor = false;
        kaydirmaGuncelle(false);
      });
    },
    { passive: true },
  );
}

let sonY = 0;
let yerZamani;
let sonBaslik = '';

function kaydirmaGuncelle(sifirla) {
  const y = window.scrollY;
  const fark = sifirla ? 0 : y - sonY;
  sonY = y;
  if (!aktifBolum) return;

  const kalan = document.documentElement.scrollHeight - window.innerHeight;
  const oran = kalan > 0 ? Math.min(1, y / kalan) : 1;
  okumaCubugu.style.width = `${oran * 100}%`;
  ustBaslik.classList.toggle('gorunur', y > 220);

  // Aşağı inerken başlık çekilir, yukarı çıkınca durum şeridiyle geri gelir.
  if (y < 140) ust.classList.remove('ust--gizli', 'ust--durumlu');
  else if (fark > 6) ust.classList.add('ust--gizli');
  else if (fark < -6) {
    ust.classList.remove('ust--gizli');
    ust.classList.add('ust--durumlu');
  }

  // Ekranın üstünde hangi başlığın altındayız?
  const basliklar = $$('.icerik h2[id]', sahne);
  let simdiki = null;
  for (const h of basliklar) {
    if (h.getBoundingClientRect().top < 140) simdiki = h;
    else break;
  }
  const ad = simdiki ? simdiki.textContent : '';
  if (ad !== sonBaslik) {
    sonBaslik = ad;
    const yer = $('#durum-baslik');
    if (yer) yer.textContent = ad ? ` · ${ad}` : '';
  }

  clearTimeout(yerZamani);
  const bolum = aktifBolum;
  yerZamani = setTimeout(() => {
    if (bolum !== aktifBolum) return;
    yerel(`rehber-yer-${bolum.slug}`, { oran, baslik: simdiki?.id || null, ad });
  }, 700);
}

function kaldigiYeriTeklifEt(b) {
  const yer = yerel(`rehber-yer-${b.slug}`);
  if (!yer || yer.oran < 0.08 || yer.oran > 0.95 || !yer.baslik || !document.getElementById(yer.baslik)) return;
  devamCipi.innerHTML = `${IKON.asagi}<span>Kaldığın yer: <b>${esc(yer.ad)}</b></span>`;
  devamCipi.hidden = false;
  devamCipi.classList.remove('gorunur');
  void devamCipi.offsetWidth;
  devamCipi.classList.add('gorunur');
  devamCipi.onclick = () => {
    basligaGit(document.getElementById(yer.baslik), azHareket ? 'auto' : 'smooth');
    devamCipi.hidden = true;
  };
  const zaman = setTimeout(() => {
    devamCipi.hidden = true;
  }, 9000);
  temizlikler.push(() => clearTimeout(zaman));
}

// Görsel bloklar ekrana girince canlanır (grafiğin çubukları büyür gibi).
function belirmeyiIzle() {
  const hedefler = $$('.medya, .karsilastir, .ekran', sahne);
  if (!('IntersectionObserver' in window)) {
    hedefler.forEach((h) => h.classList.add('gorunur'));
    return () => {};
  }
  const gozlemci = new IntersectionObserver(
    (kayitlar) => {
      for (const k of kayitlar) {
        if (k.isIntersecting) {
          k.target.classList.add('gorunur');
          gozlemci.unobserve(k.target);
        }
      }
    },
    { threshold: 0.35 },
  );
  hedefler.forEach((h) => gozlemci.observe(h));
  return () => gozlemci.disconnect();
}

// ---------------------------------------------------------------- etkileşimler

function etkilesimleriBagla() {
  sahne.addEventListener('change', (e) => {
    const kutu = e.target.closest('input[data-gorev]');
    if (!kutu) return;
    kaydet({ gorev: { id: kutu.dataset.gorev, deger: kutu.checked } });
    const grup = kutu.closest('.gorevler');
    durumuCiz();
    if (muhuruGuncelle(grup, true) && kutu.checked) {
      const b = kitap.bolumler.find((x) => x.gorevler.includes(kutu.dataset.gorev));
      const sonraki = kitap.bolumler[kitap.bolumler.indexOf(b) + 1];
      bildir(sonraki ? `Bu bölüm tamam. Sıradaki: ${sonraki.kisa}` : 'Bütün rehberi bitirdin. Eline sağlık!');
    }
  });

  sahne.addEventListener('click', (e) => {
    const baglanti = e.target.closest('a[href^="#/bolum/"]');
    if (baglanti && baglanti.hash === location.hash && !baglanti.hasAttribute('data-baslik')) {
      const hedef = document.getElementById(location.hash.split('/')[3]);
      if (hedef) {
        e.preventDefault();
        basligaGit(hedef);
        return;
      }
    }
    const terim = e.target.closest('.terim');
    if (terim) {
      terimiGoster(terim.dataset.terim);
      return;
    }
    const secenek = e.target.closest('.anket__secenek');
    if (secenek) {
      const anket = secenek.closest('.anket');
      const secim = Number(secenek.dataset.secim);
      anketiGoster(anket, secim, true);
      kaydet({ anket: { id: anket.dataset.anket, secim } });
      return;
    }
    const kopyala = e.target.closest('.komut__kopyala');
    if (kopyala) {
      komutuKopyala(kopyala);
      return;
    }
    const resim = e.target.closest('.medya--gif img, .medya--gorsel img');
    if (resim) {
      buyut(resim.currentSrc || resim.src, resim.alt);
      return;
    }
    const baslikLinki = e.target.closest('a[data-baslik]');
    if (baslikLinki) {
      e.preventDefault();
      baslikLinki.closest('details')?.removeAttribute('open');
      basligaGit(document.getElementById(baslikLinki.dataset.baslik), azHareket ? 'auto' : 'smooth');
    }
  });

  sahne.addEventListener('keydown', (e) => {
    const terim = e.target.closest?.('.terim');
    if (terim && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      terimiGoster(terim.dataset.terim);
    }
  });

  durumKutusu.addEventListener('click', (e) => {
    if (!e.target.closest('[data-isler]')) return;
    e.preventDefault();
    $('#isler')?.scrollIntoView({ block: 'center', behavior: azHareket ? 'auto' : 'smooth' });
  });

  // Aynı anda tek sesli video çalsın.
  document.addEventListener(
    'play',
    (e) => {
      if (e.target.tagName !== 'VIDEO' || e.target.muted) return;
      for (const v of $$('video')) if (v !== e.target && !v.muted) v.pause();
    },
    true,
  );
}

// Bölümün bütün işleri bittiyse "Tamam" mührünü basar. Tamamlandıysa true döner.
function muhuruGuncelle(grup, animasyon) {
  const kutular = $$('input[data-gorev]', grup);
  const bitti = kutular.length > 0 && kutular.every((k) => k.checked);
  grup.classList.toggle('gorevler--bitti', bitti);
  let muhur = $('.muhur', grup);
  if (bitti && !muhur) {
    muhur = document.createElement('div');
    muhur.className = 'muhur';
    muhur.textContent = 'Tamam';
    muhur.setAttribute('aria-hidden', 'true');
    if (!animasyon) muhur.style.animation = 'none';
    grup.append(muhur);
  } else if (!bitti && muhur) {
    muhur.remove();
  }
  return bitti;
}

function anketiGoster(anket, secim, animasyon) {
  anket.classList.add('cevaplandi');
  for (const s of $$('.anket__secenek', anket)) s.setAttribute('aria-pressed', String(Number(s.dataset.secim) === secim));
  const yanit = $('.anket__yanit', anket);
  const sablon = $(`template[data-yanit="${secim}"]`, anket);
  const metin = sablon ? sablon.innerHTML.trim() : '';
  yanit.innerHTML = metin ? `<p class="anket__yanit-etiket">Sana önerimiz</p><p>${metin}</p>` : '';
  yanit.hidden = !metin;
  if (animasyon && metin) {
    yanit.classList.remove('belir');
    void yanit.offsetWidth;
    yanit.classList.add('belir');
  }
}

function bosluklariHazirla() {
  for (const not of $$('.komut__not', sahne)) {
    not.textContent = 'Sarı alanları doldur. Yazın kendiliğinden güncellenir.';
    for (const bosluk of $$('mark', not.closest('.komut'))) {
      const etiket = document.createElement('label');
      const ipucu = bosluk.textContent.slice(1, -1);
      etiket.textContent = ipucu;
      const girdi = document.createElement('input');
      girdi.type = 'text';
      girdi.autocomplete = 'off';
      girdi.placeholder = 'Buraya yaz';
      girdi.oninput = () => { bosluk.textContent = girdi.value.trim() || `[${ipucu}]`; };
      etiket.append(girdi);
      not.append(etiket);
    }
  }
  for (const komut of $$('.komut', sahne)) {
    const proje = kayitliProje();
    komut.insertAdjacentHTML('beforeend', `<div class="gemini-islem">
      <button type="button" class="islem" data-aktar>Kopyala ve Gemini’yi aç ↗</button>
      <p>${proje.ad ? esc(proje.ad) + ' için hazırlanan' : 'Kopyalanan'} metni mesaj kutusuna yapıştır ve gönder.</p>
      <details><summary>Göndereceğim metni gör</summary><div class="duz-metin"></div>
        ${navigator.share ? '<button type="button" class="islem" data-paylas>Uygulamayla paylaş</button><p>Listede Gemini görünüyorsa onu seç. Göndermeden önce metni kontrol et.</p>' : ''}
      </details>
    </div>`);
    const guncelle = () => {
      $('.duz-metin', komut).textContent = istekHazirla($('.komut__metin', komut).textContent);
    };
    komut.addEventListener('input', guncelle);
    $('[data-aktar]', komut).onclick = (e) => komutuKopyala(e.currentTarget, true);
    const paylas = $('[data-paylas]', komut);
    if (paylas) paylas.onclick = () => komutuKopyala(paylas, false, true);
    guncelle();
  }
}

async function komutuKopyala(dugme, ac = false, paylas = false) {
  const komut = dugme.closest('.komut');
  const bos = $$('.komut__not input', komut).find((girdi) => !girdi.value.trim());
  if (bos) {
    bos.focus();
    return bildir('Önce sarı alana kendi bilgini yaz.');
  }
  const pre = komut.querySelector('.duz-metin');
  pre.textContent = istekHazirla(komut.querySelector('.komut__metin').textContent);
  const detay = pre.parentElement;
  if (paylas) {
    try {
      await navigator.share({ text: pre.textContent });
    } catch (hata) {
      if (hata.name !== 'AbortError') bildir('Paylaşım açılamadı. Kopyala düğmesini kullanabilirsin.');
    }
    return;
  }
  detay.open = true;
  if (ac) {
    await kopyalaVeAc(pre.textContent, pre, geminiAdresi(), bildir);
    if (!getSelection()?.toString()) detay.open = false;
    return;
  }
  if (!await panoyaYaz(pre.textContent, pre)) {
    bildir('Seçili metne basılı tutup Kopyala’ya dokun.');
    return;
  }
  detay.open = false;
  dugme.classList.add('kopyalandi');
  dugme.lastChild.textContent = 'Kopyalandı';
  setTimeout(() => {
    dugme.classList.remove('kopyalandi');
    dugme.lastChild.textContent = 'Kopyala';
  }, 2200);
  bildir('Kopyalandı. Mesaj alanına basılı tut ve Yapıştır’a dokun.');
}

let bildirimZamani;
function bildir(mesaj) {
  const kutu = $('#bildirim');
  kutu.textContent = mesaj;
  kutu.classList.add('gorunur');
  clearTimeout(bildirimZamani);
  bildirimZamani = setTimeout(() => kutu.classList.remove('gorunur'), 3600);
}

// ---------------------------------------------------------------- sözlük kutusu ve büyüteç

function terimKutusunuBagla() {
  const kutu = $('#terim-kutusu');
  const kapat = () => {
    kutu.classList.remove('acik');
    setTimeout(() => {
      kutu.hidden = true;
    }, 220);
  };
  $('#terim-kapat').addEventListener('click', kapat);
  $('#terim-sozluk').addEventListener('click', kapat);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !kutu.hidden) kapat();
  });
  document.addEventListener('click', (e) => {
    if (!kutu.hidden && !kutu.contains(e.target) && !e.target.closest('.terim')) kapat();
  });
}

function terimiGoster(terim) {
  const kutu = $('#terim-kutusu');
  $('#terim-baslik').textContent = terim;
  $('#terim-metin').textContent = sozluk.get(terim) || '';
  kutu.hidden = false;
  void kutu.offsetWidth;
  kutu.classList.add('acik');
  $('#terim-kapat').focus({ preventScroll: true });
}

function buyuteciBagla() {
  const kutu = $('#buyutec');
  const kapat = () => {
    kutu.hidden = true;
    document.body.classList.remove('kilitli');
  };
  kutu.addEventListener('click', kapat);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !kutu.hidden) kapat();
  });
}

function buyut(src, alt) {
  const kutu = $('#buyutec');
  const img = $('img', kutu);
  img.src = src;
  img.alt = alt || '';
  kutu.hidden = false;
  document.body.classList.add('kilitli');
}

// ---------------------------------------------------------------- ekran gösterimi

let turSayaci = 0;

function ekranTuruKur(fig) {
  const svg = $('svg', fig);
  const adimlar = $$('.ekran__adim', fig);
  const toplam = adimlar.length;
  if (!svg || !toplam || !svg.viewBox?.baseVal) return () => {};
  const vb = svg.viewBox.baseVal;
  const kimlik = `ek-maske-${(turSayaci += 1)}`;
  const katman = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  katman.setAttribute('class', 'ek-katman');
  katman.setAttribute('pointer-events', 'none');
  katman.innerHTML = `<defs><mask id="${kimlik}"><rect x="${vb.x}" y="${vb.y}" width="${vb.width}" height="${vb.height}" fill="#fff"/><rect class="ek-delik" rx="10" fill="#000"/></mask></defs><rect class="ek-karartma" x="${vb.x}" y="${vb.y}" width="${vb.width}" height="${vb.height}" mask="url(#${kimlik})"/><rect class="ek-vurgu" rx="10"/><circle class="ek-dokun" r="16"/><g class="ek-rozet"><circle r="12"/><text text-anchor="middle" dy="4.6"></text></g>`;
  svg.append(katman);
  const delik = $('.ek-delik', katman);
  const vurgu = $('.ek-vurgu', katman);
  const dokun = $('.ek-dokun', katman);
  const rozet = $('.ek-rozet', katman);
  const rozetYazi = $('text', rozet);
  const sayac = $('.ekran__sayac', fig);
  const oynat = $('.ekran__oynat', fig);
  const sahneler = $$('[data-sahne]', svg);
  fig.classList.add('hazir');

  let aktif = -1;
  let kutu = null;
  let animasyon = 0;
  let oynuyor = false;
  const adimAnahtari = `adim:${kitapId}:${document.body.dataset.hesap || 'demo'}:${fig.dataset.tur}`;
  const sonraki = $('[data-yon="1"]', fig);
  const onceki = $('[data-yon="-1"]', fig);
  sonraki.classList.add('ekran-ileri');
  let gorunur = false;
  let zamanlayici = null;

  const yerlestir = (k) => {
    for (const el of [delik, vurgu]) {
      el.setAttribute('x', k.x);
      el.setAttribute('y', k.y);
      el.setAttribute('width', k.w);
      el.setAttribute('height', k.h);
    }
    dokun.setAttribute('cx', k.x + k.w / 2);
    dokun.setAttribute('cy', k.y + k.h / 2);
    const rx = Math.min(vb.x + vb.width - 14, k.x + k.w);
    const ry = Math.max(vb.y + 14, k.y);
    rozet.setAttribute('transform', `translate(${rx} ${ry})`);
  };

  const git = (n, kullanici) => {
    aktif = (n + toplam) % toplam;
    const hedef = svg.querySelector(`[data-adim="${aktif + 1}"]`);
    if (!hedef) return;
    const sahne = hedef.closest('[data-sahne]');
    for (const s of sahneler) s.classList.toggle('ek-gorunur', s === sahne);
    const b = hedef.getBBox();
    const pay = 5;
    const x = Math.max(vb.x + 2, b.x - pay);
    const y = Math.max(vb.y + 2, b.y - pay);
    const yeni = { x, y, w: Math.min(vb.x + vb.width - 2, b.x + b.width + pay) - x, h: Math.min(vb.y + vb.height - 2, b.y + b.height + pay) - y };
    const eski = kutu;
    kutu = yeni;
    cancelAnimationFrame(animasyon);
    if (!eski || azHareket) yerlestir(yeni);
    else {
      const bas = performance.now();
      const adim = (t) => {
        const p = Math.min(1, (t - bas) / 420);
        const e = 1 - (1 - p) ** 3;
        yerlestir({ x: eski.x + (yeni.x - eski.x) * e, y: eski.y + (yeni.y - eski.y) * e, w: eski.w + (yeni.w - eski.w) * e, h: eski.h + (yeni.h - eski.h) * e });
        if (p < 1) animasyon = requestAnimationFrame(adim);
      };
      animasyon = requestAnimationFrame(adim);
    }
    rozetYazi.textContent = aktif + 1;
    dokun.classList.remove('ek-dokun--oynat');
    void dokun.getBoundingClientRect();
    if (!azHareket) dokun.classList.add('ek-dokun--oynat');
    adimlar.forEach((a, i) => {
      a.classList.toggle('aktif', i === aktif);
      a.parentElement.classList.toggle('aktif', i === aktif);
      a.setAttribute('aria-current', i === aktif ? 'step' : 'false');
    });
    sayac.textContent = `${aktif + 1} / ${toplam}`;
    onceki.disabled = aktif === 0;
    sonraki.textContent = aktif === toplam - 1 ? 'Başa dön' : 'İleri →';
    sonraki.setAttribute('aria-label', aktif === toplam - 1 ? 'Başa dön' : 'Sonraki adım');
    if (kullanici) yerel(adimAnahtari, aktif);
    if (kullanici) durdur();
    else planla();
  };

  const oynatmaDugmesi = () => {
    oynat.innerHTML = oynuyor ? IKON.durdur : IKON.oynat;
    oynat.setAttribute('aria-label', oynuyor ? 'Otomatik oynatmayı durdur' : 'Otomatik oynat');
  };
  const planla = () => {
    clearTimeout(zamanlayici);
    if (oynuyor && gorunur) zamanlayici = setTimeout(() => git(aktif + 1, false), 3800);
  };
  const durdur = () => {
    oynuyor = false;
    oynatmaDugmesi();
    clearTimeout(zamanlayici);
  };

  fig.addEventListener('click', (e) => {
    const adim = e.target.closest('.ekran__adim');
    if (adim) return git(Number(adim.dataset.adim) - 1, true);
    const ok = e.target.closest('.ekran__ok');
    if (ok) return git(aktif + Number(ok.dataset.yon), true);
    if (e.target.closest('.ekran__oynat')) {
      oynuyor = !oynuyor;
      oynatmaDugmesi();
      if (oynuyor) git(aktif + 1, false);
      else clearTimeout(zamanlayici);
      return;
    }
    const bolge = e.target.closest('svg [data-adim]');
    if (bolge) git(Number(bolge.getAttribute('data-adim')) - 1, true);
  });

  oynatmaDugmesi();
  const kayit = yerel(adimAnahtari);
  git(Number.isInteger(kayit) && kayit >= 0 && kayit < toplam ? kayit : 0, false);
  // Kapalı bir ayrıntının içindeki SVG ancak bölüm açılınca ölçülebilir.
  const detay = fig.closest('details');
  if (detay) detay.addEventListener('toggle', () => {
    if (detay.open) git(aktif, false);
    else clearTimeout(zamanlayici);
  });

  let gozlemci = null;
  if ('IntersectionObserver' in window) {
    gozlemci = new IntersectionObserver(
      (kayitlar) => {
        gorunur = kayitlar.some((k) => k.isIntersecting);
        planla();
      },
      { threshold: 0.5 },
    );
    gozlemci.observe(fig);
  }
  return () => {
    clearTimeout(zamanlayici);
    cancelAnimationFrame(animasyon);
    gozlemci?.disconnect();
  };
}

// ---------------------------------------------------------------- ayarlar ve çekmece

function ayarlariBagla() {
  const dugme = $('#ayar-dugmesi');
  const panel = $('#ayar-paneli');
  const kapat = () => {
    panel.hidden = true;
    dugme.setAttribute('aria-expanded', 'false');
  };
  dugme.addEventListener('click', () => {
    const ac = panel.hidden;
    panel.hidden = !ac;
    dugme.setAttribute('aria-expanded', String(ac));
  });
  document.addEventListener('click', (e) => {
    if (!panel.hidden && !panel.contains(e.target) && !dugme.contains(e.target)) kapat();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !panel.hidden) kapat();
  });
  panel.addEventListener('click', (e) => {
    const olcek = e.target.closest('[data-olcek]');
    const tema = e.target.closest('[data-tema]');
    try {
      if (olcek) localStorage.setItem('rehber-olcek', olcek.dataset.olcek);
      if (tema) localStorage.setItem('rehber-tema', tema.dataset.tema);
    } catch {
      /* gizli sekmede localStorage kapalı olabilir; ayar bu oturumla sınırlı kalır */
    }
    ayarlariUygula(olcek?.dataset.olcek, tema?.dataset.tema);
  });
  ayarlariUygula();
}

function ayarlariUygula(olcekSecimi, temaSecimi) {
  const kok = document.documentElement;
  const olcek = olcekSecimi || kok.style.getPropertyValue('--olcek').trim() || '1';
  const tema = temaSecimi || kok.dataset.tema || 'gunduz';
  kok.style.setProperty('--olcek', olcek);
  kok.dataset.tema = tema;
  for (const b of $$('[data-olcek]')) b.setAttribute('aria-pressed', String(b.dataset.olcek === olcek));
  for (const b of $$('[data-tema]')) b.setAttribute('aria-pressed', String(b.dataset.tema === tema));
  $('meta[name="theme-color"]').setAttribute('content', tema === 'gece' ? '#141210' : '#f6f3ee');
}

function cekmeceyiBagla() {
  const cekmece = $('#cekmece');
  const perde = $('#perde');
  const ac = $('#menu-dugmesi');
  const kapat = $('#cekmece-kapat');

  const goster = (acik, odakGeriDonsun = true) => {
    ac.setAttribute('aria-expanded', String(acik));
    if (acik) {
      cekmece.hidden = false;
      perde.hidden = false;
      void cekmece.offsetWidth;
      cekmece.classList.add('acik');
      perde.classList.add('acik');
      document.body.classList.add('kilitli');
      kapat.focus();
      return;
    }
    cekmece.classList.remove('acik');
    perde.classList.remove('acik');
    document.body.classList.remove('kilitli');
    setTimeout(() => {
      cekmece.hidden = true;
      perde.hidden = true;
    }, 280);
    if (odakGeriDonsun) ac.focus();
  };

  ac.addEventListener('click', () => goster(true));
  kapat.addEventListener('click', () => goster(false));
  perde.addEventListener('click', () => goster(false));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !cekmece.hidden) goster(false);
  });
  cekmece.addEventListener('click', (e) => {
    if (e.target.closest('a[href^="#/"]')) goster(false, false);
  });
}

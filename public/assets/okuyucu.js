import { etiket, ikon } from './cizimler.js';
import { derslereAyir, dersMenusu, dersSonu, harita } from './dersler.js';
import { atolyeCiz, dersleriKur, esc, panoyaYaz, geminiAdresi, istekHazirla, kopyalaVeAc } from './atolye.js';
import { profiliKur } from './instagram.js?v=1.3.1';

// Okuyucu: sayfaları çizer ve rehberin etkileşimlerini yönetir.

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const azHareket = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const kitapId = document.body.dataset.kitap;
const onizleme = document.body.hasAttribute('data-onizleme');
const onizlemeKaydi = `rehber-onizleme:${new URL('.', location.href).pathname}${kitapId}`;
const dersKaydi = `ders:${kitapId}:${document.body.dataset.hesap || 'demo'}`;
const sahne = $('#sahne');
const ustBaslik = $('#ust-baslik');
const okumaCubugu = $('#okuma-cubugu');

let kitap = null;
let ilerleme = null;
let surumSirasi = new Map();
let dersAc = null;
let sozluk = new Map();
let aktifBolum = null;
let temizlikler = [];

baslat();

async function baslat() {
  ayarlariBagla();
  cekmeceyiBagla();
  etkilesimleriBagla();
  terimKutusunuBagla();
  buyuteciBagla();

  try {
    if (onizleme) {
      kitap = await api('./kitap.json', { cache: 'no-cache' });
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

const numaraVeyaSimge = (b) => b.numara ?? ikon(({ baslarken: 'kitap', video: 'video', plan: 'defter', sorular: 'yazilar' })[b.slug] || 'kitap');

// ---------------------------------------------------------------- yönlendirme

function yonlendir() {
  $('#bildirim').classList.remove('gorunur');
  const eslesme = location.hash.match(/^#\/bolum\/([\w-]+)(?:\/([\w-]+))?/);
  const bolum = eslesme && kitap.bolumler.find((b) => b.slug === eslesme[1]);
  if (bolum && bolum === aktifBolum && dersAc) return dersAc(eslesme[2]);
  for (const temizle of temizlikler) temizle();
  temizlikler = [];
  dersAc = null;
  aktifBolum = bolum || null;
  document.body.dataset.gorunum = bolum ? 'bolum' : 'ana';

  if (bolum) bolumCiz(bolum, eslesme[2]);
  else if (location.hash === '#/videolar' || location.hash.startsWith('#/video/')) {
    document.title = `Video şablonları · ${kitap.baslik}`;
    ustBaslik.textContent = 'Video şablonları';
    okumaCubugu.style.width = '0';
    atolyeCiz(sahne, location.hash.split('/')[2], bildir, temizlikler);
    window.scrollTo(0, 0);
  }
  else if (location.hash === '#/yazilar') yazilarCiz();
  else if (location.hash === '#/sozluk') sozlukCiz();
  else anaSayfaCiz();

  icindekileriCiz();
  sahne.focus({ preventScroll: true });
}

// ---------------------------------------------------------------- ana sayfa

function anaSayfaCiz() {
  document.title = `Yol haritam · ${kitap.baslik}`;
  ustBaslik.textContent = '';
  okumaCubugu.style.width = '0';
  const devam = devamBolumu();
  const sonDers = yerel(dersKaydi);
  const adres = devam && `#/bolum/${devam.slug}`;
  const sonAdres = typeof sonDers === 'string' && sonDers.startsWith(adres + '/') ? sonDers : adres;
  sahne.innerHTML = harita(kitap, bolumDurumu, devam, esc(sonAdres), yapilanSayisi(), genelYuzde());
  if (ilerleme.surumGoruldu !== kitap.surum.no) kaydet({ surumGoruldu: kitap.surum.no });
  if (location.hash === '#araclar') $('#araclar').scrollIntoView();
  else window.scrollTo(0, 0);
}

// ---------------------------------------------------------------- bölüm

function sorulariGrupla() {
  for (const baslik of $$('.icerik > h3', sahne)) {
    const detay = document.createElement('details');
    detay.className = 'soru-detay';
    const ozet = document.createElement('summary');
    detay.append(ozet);
    while (baslik.nextElementSibling && !baslik.nextElementSibling.matches('h2, h3, .anket')) {
      detay.append(baslik.nextElementSibling);
    }
    baslik.replaceWith(detay);
    ozet.append(baslik);
  }
}

function bolumCiz(b, hedefBaslik) {
  const yol = `#/bolum/${b.slug}`;
  const sonrakiBolum = kitap.bolumler[kitap.bolumler.indexOf(b) + 1];
  ustBaslik.textContent = '';
  sahne.innerHTML = `<article class="bolum" data-bolum="${b.slug}">
    <header class="bolum-bas">
      <div class="bolum-arac">
        <a href="#/">${ikon('sol')} Yol haritam</a>
        ${b.gorevler.length ? `<a class="defter-bag" href="${yol}/defter">${ikon('defter')} Defterim <span class="defter-sayac"></span></a>` : ''}
      </div>
      <div class="bolum-isim">${etiket(b.slug)}<div><p>${esc(b.etiket)}</p><h1>${esc(b.kisa)}</h1></div></div>
      <nav class="ders-listesi" aria-label="Bölümdeki dersler"></nav>
    </header>
    <div class="ders">
      <div class="ders-bas"><h2 id="konu"></h2>
        <details class="tum-dersler"><summary aria-label="Ders adlarını göster">${ikon('liste')}<span>Dersler</span></summary><nav aria-label="Ders seç"></nav></details>
      </div>
      <div class="icerik">${b.html}</div>
      <footer class="bolum__son"></footer>
    </div>
  </article>`;

  if (b.slug === 'sorular') sorulariGrupla();
  const { konular, dersler, defter, alternatif, menu } = derslereAyir($('.icerik'), b.slug);
  dersleriKur(sahne, bildir, temizlikler);
  profiliKur(sahne, bildir, temizlikler);
  bosluklariHazirla();
  for (const kutu of $$('input[data-gorev]', sahne)) kutu.checked = Boolean(ilerleme.gorevler[kutu.dataset.gorev]);
  for (const grup of $$('.gorevler', sahne)) {
    $('h2', grup).insertAdjacentHTML('beforeend', '<span class="defter-ozet" role="status"></span>');
    defteriGuncelle(grup);
  }
  for (const anket of $$('.anket', sahne)) {
    const secim = ilerleme.anketler[anket.dataset.anket];
    if (Number.isInteger(secim)) anketiGoster(anket, secim, false);
  }
  temizlikler.push(belirmeyiIzle());
  if (ilerleme.son !== b.slug || !ilerleme.acilan[b.slug]) kaydet({ acildi: b.slug });

  const son = $('.bolum__son');
  const tumDersler = $('.tum-dersler');
  const detayKapat = (e) => {
    if (e.key === 'Escape' || (e.type === 'click' && !tumDersler.contains(e.target))) tumDersler.open = false;
  };
  document.addEventListener('click', detayKapat);
  document.addEventListener('keydown', detayKapat);
  temizlikler.push(() => {
    document.removeEventListener('click', detayKapat);
    document.removeEventListener('keydown', detayKapat);
  });
  let acik = null;
  let sonKonu = dersler.at(-1);
  let gozlemci;
  temizlikler.push(() => gozlemci?.disconnect());
  dersAc = (id) => {
    const konu = konular.find((k) => k.id === id) || dersler[0];
    const sira = konu === alternatif ? 0 : konu === defter ? dersler.length : dersler.indexOf(konu);
    if (acik) {
      for (const video of $$('video', acik)) video.pause();
      for (const dugme of $$('.ses[aria-pressed=true], .ekran__oynat[aria-pressed=true]', acik)) dugme.click();
      acik.hidden = true;
    }
    if (konu !== defter) sonKonu = konu;
    acik = konu.alan;
    acik.hidden = false;
    if (menu && sira === 0) {
      acik.prepend(menu);
      for (const link of $$('a', menu)) link.setAttribute('aria-current', link.hash.endsWith('/' + konu.id) ? 'true' : 'false');
    }
    document.title = `${konu.baslik} · ${b.kisa}`;
    $('#konu').textContent = konu.baslik;
    $('.ders-bas').hidden = konu === defter;
    $('.defter-bag')?.setAttribute('aria-current', konu === defter ? 'page' : 'false');
    const liste = dersMenusu(dersler, sira, yol);
    $('.ders-listesi').innerHTML = liste;
    $('nav', tumDersler).innerHTML = liste;
    tumDersler.open = false;
    okumaCubugu.style.width = `${100 * (sira + 1) / (dersler.length + (defter ? 1 : 0))}%`;
    son.innerHTML = dersSonu(konu === defter ? sonKonu : dersler[sira - 1], dersler[sira + 1] || (konu !== defter && defter), yol, sonrakiBolum);

    // SVG içindeki düğmelerin yerini yalnızca görünürken ölçebiliriz.
    for (const fig of $$('.ekran:not(.hazir)', acik)) temizlikler.push(ekranTuruKur(fig));
    for (const komut of $$('.komut', acik)) gonderilecekMetniYenile(komut);
    yerel(dersKaydi, `${yol}/${konu.id}`);
    gozlemci?.disconnect();
    if (!ilerleme.okunan[b.slug] && konu === konular.at(-1) && 'IntersectionObserver' in window) {
      gozlemci = new IntersectionObserver((kayitlar) => {
        if (kayitlar.some((k) => k.isIntersecting)) {
          kaydet({ okundu: b.slug });
          gozlemci.disconnect();
        }
      });
      gozlemci.observe(son);
    }
    window.scrollTo(0, 0);
    sahne.focus({ preventScroll: true });
  };
  dersAc(hedefBaslik);
}

// ---------------------------------------------------------------- hazır yazılar ve sözlük

function yazilarCiz() {
  document.title = `Hazır yazılar · ${kitap.baslik}`;
  ustBaslik.textContent = 'Hazır yazılar';
  okumaCubugu.style.width = '0';
  const sablon = document.createElement('template');
  const gruplar = kitap.bolumler
    .map((b) => {
      sablon.innerHTML = b.html;
      const yazilar = $$('.komut', sablon.content);
      if (!yazilar.length) return '';
      return `<section class="yazilar__grup"><h2><a href="#/bolum/${b.slug}">${esc([...new Set([b.etiket, b.kisa])].join(' · '))}</a></h2>${yazilar.map((y) => `<details class="yazi-sec"><summary>${ikon('kalem')}${esc($('.komut__etiket', y).textContent)}${ikon('alt')}</summary>${y.outerHTML}</details>`).join('')}</section>`;
    })
    .join('');
  sahne.innerHTML = `<section class="arac-sayfa">
<a class="geri" href="#/">← Yol haritası</a>
<h1>Hazır yazılar</h1>
<p class="arac-sayfa__giris">Bir yazı seç. Boş alan varsa doldurup Gemini’ye gönder.</p>
${gruplar}
</section>`;
  bosluklariHazirla();
  window.scrollTo(0, 0);
}

function sozlukCiz() {
  document.title = `Sözlük · ${kitap.baslik}`;
  ustBaslik.textContent = 'Sözlük';
  okumaCubugu.style.width = '0';
  const liste = [...kitap.sozluk].sort((a, b) => a.terim.localeCompare(b.terim, 'tr'));
  sahne.innerHTML = `<section class="arac-sayfa">
<a class="geri" href="#/">← Yol haritası</a>
<h1>Sözlük</h1>
<p class="arac-sayfa__giris">Rehberde altı noktalı çizili kelimelere dokununca anlamı açılır. Hepsi burada da var.</p>
<label class="ara"><span class="ara__ikon">${ikon('ara')}</span><input type="search" id="sozluk-ara" placeholder="Kelime ara" autocomplete="off" aria-label="Sözlükte ara"></label>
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
<span class="cek-satir__nokta" aria-hidden="true">${d.bitti ? ikon('tik') : numaraVeyaSimge(b)}</span>
<span class="cek-satir__metin"><small>${esc(b.etiket)}${yeniMi(b) ? ' <span class="rozet">Yeni</span>' : ''}</small>${esc(b.baslik)}</span>
<span class="cek-satir__sag">${d.toplam ? `${d.yapilan}/${d.toplam}` : ''}</span>
</a></li>`;
    })
    .join('');
  $('#icindekiler').innerHTML = `<a class="cek-ana" href="#/">${ikon('yol')}Yol haritası</a>
<a class="cek-ana" href="#/videolar">${ikon('video')}Video şablonları</a>
<ol class="cek-liste">${satirlar}</ol>
<p class="cekmece__ara-baslik">Araçlar</p>
<a class="cek-ana" href="#/yazilar">${ikon('yazilar')}Hazır yazılar</a>
<a class="cek-ana" href="#/sozluk">${ikon('kitap')}Sözlük</a>`;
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
    defteriGuncelle(kutu.closest('.gorevler'));
  });

  sahne.addEventListener('click', (e) => {
    const baglanti = e.target.closest('a[href^="#/bolum/"]');
    if (baglanti && baglanti.hash === location.hash) {
      e.preventDefault();
      $('.tum-dersler')?.removeAttribute('open');
      window.scrollTo(0, 0);
      return;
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
  });

  sahne.addEventListener('keydown', (e) => {
    const terim = e.target.closest?.('.terim');
    if (terim && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      terimiGoster(terim.dataset.terim);
    }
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

function defteriGuncelle(grup) {
  const kutular = $$('input[data-gorev]', grup);
  const yapilan = kutular.filter((k) => k.checked).length;
  const bitti = yapilan === kutular.length;
  const sayac = `${yapilan}/${kutular.length}`;
  $('.defter-sayac').textContent = sayac;
  grup.classList.toggle('gorevler--bitti', bitti);
  $('.defter-ozet', grup).innerHTML = `${bitti ? 'Tamamlandı' : sayac} ${etiket(bitti ? 'bitti' : 'defter')}`;
  icindekileriCiz();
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

const ipuclari = {
  'senin kısa cümlen': ['Ne söylesin?', 'İlk tepsimiz hazır, bekleriz.'],
  'yapmak istediğin iş': ['Ne yapmak istiyorsun?', 'Profil fotoğrafımı değiştirmek'],
  'görüntüde ne yaptığını yaz': ['Videoda ne yapıyorsun?', 'Bir buket hazırlıyorum'],
  'videoda ne gösterdin': ['Videoda ne gösterdin?', 'Vitrindeki yeni ürünler'],
  'en sık sorulan soru': ['En çok hangi soru geldi?', 'Eve getiriyor musunuz?'],
  'ürün veya hizmet': ['Neyi tanıtacaksın?', 'Saç kesimi'],
  'soruyu isim ve telefon numarası olmadan yaz': ['Müşterinin sorusu (isim ve telefon yazma)', 'Bugün açık mısınız?'],
  'doğru cevabı kısaca yaz': ['Ne cevap vermek istersin?', 'Akşam altıya kadar açığız.'],
  'kişisel bilgileri çıkardıktan sonra yorumu yapıştır': ['Yorum (kişisel bilgileri sil)', 'Siparişim geç geldi.'],
  'konu, paylaşım, mesaj ve sipariş sayısı': ['İlk videonun konusu ve sonuçları', 'Çorba, 10 paylaşım, 5 mesaj, 2 sipariş'],
  'diğer videonun konusu ve sayıları': ['İkinci videonun konusu ve sonuçları', 'Tatlı, 6 paylaşım, 3 mesaj, 1 sipariş'],
};

function gonderilecekMetniYenile(komut) {
  $('.duz-metin', komut).textContent = istekHazirla($('.komut__metin', komut).textContent);
}

function bosluklariHazirla() {
  for (const komut of $$('.komut', sahne)) {
    const kaynak = $('.komut__metin', komut);
    kaynak.hidden = true;
    const alan = $('.komut__not', komut);
    alan?.replaceChildren();
    for (const bosluk of $$('mark', kaynak)) {
      const satir = document.createElement('label');
      const ad = bosluk.textContent.slice(1, -1);
      const [soru, ornek] = ipuclari[ad] || [ad, 'Buraya yaz'];
      satir.textContent = soru;
      const girdi = document.createElement('input');
      girdi.type = 'text';
      girdi.autocomplete = 'off';
      girdi.placeholder = ornek;
      girdi.oninput = () => { bosluk.textContent = girdi.value.trim() || `[${ad}]`; };
      satir.append(girdi);
      alan.append(satir);
    }
    $('.komut__kopyala', komut).innerHTML = ikon('kopya') + '<span>Kopyala</span>';
    komut.insertAdjacentHTML('beforeend', `<div class="gemini-islem">
      <button type="button" class="islem" data-aktar>Kopyala ve Gemini’yi aç ${ikon('dis')}</button>
      <p>Gemini’de mesaj kutusuna yapıştır ve gönder.</p>
      <details><summary>Metni gör</summary><div class="duz-metin"></div>
        ${navigator.share ? '<button type="button" class="sade" data-paylas>Başka bir uygulamayla paylaş</button>' : ''}
      </details>
    </div>`);
    komut.addEventListener('input', () => gonderilecekMetniYenile(komut));
    $('[data-aktar]', komut).onclick = (e) => komutuKopyala(e.currentTarget, true);
    const paylas = $('[data-paylas]', komut);
    if (paylas) paylas.onclick = () => komutuKopyala(paylas, false, true);
    gonderilecekMetniYenile(komut);
  }
  // Aynı dersteki iki farklı düzeltmeden yalnızca seçileni göster.
  const video = $('[data-bolum="video"] [data-konu="b-konusma-net-duyuluyor-mu"]');
  if (!video) return;
  const secimler = document.createElement('div');
  secimler.className = 'hizli-yol';
  secimler.innerHTML = `<button type="button">${ikon('dinle')} Ses</button><button type="button">${ikon('gorsel')} Görüntü</button>`;
  const kartlar = $$('.komut', video);
  kartlar[0].before(secimler);
  const dugmeler = $$('button', secimler);
  dugmeler.forEach((d, sira) => {
    d.onclick = () => {
      kartlar.forEach((kart, i) => { kart.hidden = i !== sira; });
      dugmeler.forEach((el, i) => el.setAttribute('aria-pressed', String(i === sira)));
    };
  });
  dugmeler[0].click();
}

async function komutuKopyala(dugme, ac = false, paylas = false) {
  const komut = dugme.closest('.komut');
  const bos = $$('.komut__not input', komut).find((girdi) => !girdi.value.trim());
  if (bos) {
    bos.focus();
    return bildir('Önce boş alanı doldur.');
  }
  const pre = komut.querySelector('.duz-metin');
  gonderilecekMetniYenile(komut);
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
    oynat.setAttribute('aria-pressed', String(oynuyor));
    oynat.innerHTML = ikon(oynuyor ? 'dur' : 'oynat');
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
    const tema = e.target.closest('button[data-tema]');
    try {
      if (olcek) localStorage.setItem('rehber-olcek', olcek.dataset.olcek);
      if (tema) localStorage.setItem('rehber-tema', tema.dataset.tema);
    } catch {
      /* gizli sekmede localStorage kapalı olabilir; ayar bu oturumla sınırlı kalır */
    }
    ayarlariUygula(olcek?.dataset.olcek, tema?.dataset.tema);
  });
  $('#tema-dugmesi').addEventListener('click', () => {
    const gece = document.documentElement.dataset.tema === 'gece';
    $(gece ? 'button[data-tema=gunduz]' : 'button[data-tema=gece]').click();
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
  for (const b of $$('button[data-tema]')) b.setAttribute('aria-pressed', String(b.dataset.tema === tema));
  const dugme = $('#tema-dugmesi');
  dugme.innerHTML = ikon(tema === 'gece' ? 'gunduz' : 'gece');
  dugme.setAttribute('aria-label', (tema === 'gece' ? 'Gündüz' : 'Gece') + ' görünümüne geç');
  $('meta[name="theme-color"]').setAttribute('content', tema === 'gece' ? '#000000' : '#ffffff');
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

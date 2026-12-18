import { etiket, ikon } from './cizimler.js?v=2';
import { rafCiz, sayfalariDiz } from './sayfalar.js';
import { notlariKur } from './notlar.js';
import { atolyeCiz, dersleriKur, esc, panoyaYaz, geminiAdresi, istekHazirla, kopyalaVeAc } from './atolye.js?v=2';
import { profiliKur } from './instagram.js?v=2';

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
let sozluk = new Map();
let aktifBolum = null;
const temizlikler = [];

history.scrollRestoration = 'manual';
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
  if (ilerleme.surumGoruldu !== kitap.surum.no) kaydet({ surumGoruldu: kitap.surum.no });

  kitapKur();
  window.addEventListener('hashchange', yonlendir);
  yonlendir();
  const ilk = simdiki, y = scrollY;
  document.fonts?.ready.then(() => {
    if (ilk >= 0 && ilk === simdiki && Math.abs(scrollY - y) < 3) yerlestir(sayfalar[ilk], konum?.oran || 0);
  });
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
    .then(() => api(`/api/ilerleme/${kitapId}`, { method: 'POST', keepalive: !!yama.yer, body: JSON.stringify(yama) }))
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

const numaraVeyaSimge = (b) => b.numara ?? ikon(({ baslarken: 'kitap', video: 'video', plan: 'defter', sorular: 'yazilar' })[b.slug] || 'kitap');

// ---------------------------------------------------------------- yönlendirme

// Okuma konumu sayfa numarasından bağımsız bir bölüm ve konu adresine bağlıdır.
const ekler = $('#ekler');
const konumAnahtari = 'konum:' + dersKaydi;
const ayracAnahtari = 'ayrac:' + dersKaydi;
let sayfalar = [];
let simdiki = -1;
let konum;
let yedekle;
let aracTemizligi = [];
let notlar;
let raf;
let kurulum;

function kitapKur() {
  const cihaz = yerel(konumAnahtari);
  konum = (ilerleme.yer?.zaman || 0) > (cihaz?.zaman || 0) ? ilerleme.yer : cihaz;
  raf = onizleme ? [kitap] : JSON.parse(document.body.dataset.kitaplar);
  sayfalar = sayfalariDiz(sahne, kitap);
  dersleriKur(sahne, bildir, temizlikler);
  profiliKur(sahne, bildir, temizlikler);
  bosluklariHazirla(sahne);
  sahne.addEventListener('proje-kaydi', () => {
    for (const komut of $$('.komut', sahne)) gonderilecekMetniYenile(komut);
    for (const bag of $$('a[data-gemini]', sahne)) bag.href = geminiAdresi();
  });
  for (const kutu of $$('input[data-gorev]', sahne)) kutu.checked = Boolean(ilerleme.gorevler[kutu.dataset.gorev]);
  for (const grup of $$('.gorevler', sahne)) {
    $('h2', grup).insertAdjacentHTML('beforeend', '<span class="defter-ozet" role="status"></span>');
    defteriGuncelle(grup);
  }
  for (const anket of $$('.anket', sahne)) {
    const secim = ilerleme.anketler[anket.dataset.anket];
    if (Number.isInteger(secim)) anketiGoster(anket, secim, false);
  }
  for (const fig of $$('.ekran', sahne)) ekranTuruKur(fig);
  belirmeyiIzle();
  if ('IntersectionObserver' in window) {
    const izle = new IntersectionObserver((kayitlar) => {
      for (const { target, isIntersecting, intersectionRatio } of kayitlar) {
        if (!isIntersecting || intersectionRatio < 0.5) {
          if (target.tagName === 'VIDEO') target.pause();
          continue;
        }
        if (target.tagName === 'VIDEO') {
          if (!azHareket && !target.dataset.izlendi && !navigator.connection?.saveData) {
            target.dataset.izlendi = '1';
            target.muted = true;
            target.play().catch(() => {});
          }
        } else {
          const slug = target.closest('[data-bolum]').dataset.bolum;
          if (!ilerleme.okunan[slug]) kaydet({ okundu: slug });
          izle.unobserve(target);
        }
      }
    }, { threshold: 0.5 });
    for (const el of $$('video, article > section:last-child > .folyo', sahne)) izle.observe(el);
  }
  notlar = notlariKur(sahne, sayfalar, 'not:' + dersKaydi, yerel, pencere, bildir);
  okumaTusu();
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); kurulum = e; });
  $('#ekle').onclick = eklemeyiGoster;
  sahne.addEventListener('click', (e) => {
    if (e.target.closest('.on-kapak a') && !e.ctrlKey && !e.metaKey && simdiki === 0) {
      e.preventDefault();
      cevir(1);
    }
    const is = e.target.closest('button[data-is]')?.dataset.is;
    if (is === 'ekle') eklemeyiGoster();
    if (is === 'ayar') $('#ayar-dugmesi').click();
  });
}

function pencere(baslik, html) {
  const dialog = $('#pencere');
  $('#pencere-adi').textContent = baslik;
  const icerik = $('div', dialog);
  icerik.innerHTML = html;
  $('[data-kapat]', dialog).onclick = () => dialog.close();
  dialog.onclick = (e) => {
    if (e.target === dialog || e.target.closest('a')) dialog.close();
  };
  dialog.showModal();
  return icerik;
}

async function eklemeyiGoster() {
  if (kurulum) {
    const teklif = kurulum;
    kurulum = null;
    try {
      await teklif.prompt();
      return;
    } catch { /* Kurulum istemi açılamazsa cihazın adımlarını göster. */ }
  }
  const android = /android/i.test(navigator.userAgent);
  const ios = `<h3>iPhone ve iPad</h3><ol>
    <li>Kitabı Safari’de aç. ${ikon('paylas')} <b>Paylaş</b> simgesine dokun. Gerekirse önce üç noktaya dokun.</li>
    <li><b>Ana Ekrana Ekle</b> seçeneğini bul. Varsa <b>Web Uygulaması Olarak Aç</b> seçeneğini aç.</li>
    <li><b>Ekle</b> düğmesine dokun.</li></ol>`;
  const chrome = '<h3>Android</h3><p>Chrome’da sağ üstteki üç noktaya dokun. <b>Ana ekrana ekle</b> seçeneğini seç ve onayla.</p>';
  pencere('Ana ekrana ekle', `<div class="simge"><img alt="" width="52" height="52" src="${new URL('../apple-touch-icon.png', import.meta.url)}"> Kitaplık</div>
    ${android ? chrome + ios : ios + chrome}
    <a href="#/bolum/baslarken/b-rehberi-telefonunun-ana-ekranina-ekle">Telefonda adım adım göster ${ikon('sag')}</a>`);
}

function sayfaBul(adres) {
  if (!adres) return;
  return sayfalar.find((s) => s.dataset.adres === adres || s.dataset.adres.startsWith(adres + '/'));
}

function ayracDurumu() {
  const varMi = (yerel(ayracAnahtari) || []).includes(sayfalar[simdiki]?.dataset.adres);
  $('#ayrac').setAttribute('aria-pressed', String(varMi));
  $('#ayrac').setAttribute('aria-label', varMi ? 'Ayracı kaldır' : 'Bu sayfaya ayraç koy');
}

function sayfaDegisti(no) {
  simdiki = no;
  aktifBolum = kitap.bolumler.find((b) => b.slug === sayfalar[no].closest('[data-bolum]')?.dataset.bolum);
  if (aktifBolum && ilerleme.son !== aktifBolum.slug) kaydet({ acildi: aktifBolum.slug });
  const ad = sayfalar[no].getAttribute('aria-label');
  document.title = ad + ' · ' + kitap.baslik;
  ustBaslik.textContent = aktifBolum?.kisa || kitap.baslik;
  $('#sayac').textContent = no ? `${no} / ${sayfalar.length - 1}` : 'Kapak';
  $('#geri-sayfa').disabled = no === 0;
  $('#ileri-sayfa').disabled = no === sayfalar.length - 1;
  okumaCubugu.style.width = (100 * no / (sayfalar.length - 1)) + '%';
  $('#ayrac').hidden = no === 0;
  ayracDurumu();
}

function konumGonder() {
  clearTimeout(yedekle);
  if (!onizleme && konum && konum !== ilerleme.yer) {
    ilerleme.yer = konum;
    kaydet({ yer: konum });
  }
}

function oku() {
  if (sahne.hidden || !sayfalar.length) return;
  const ust = $('#ust').offsetHeight;
  let sol = 0, sag = sayfalar.length - 1;
  while (sol < sag) {
    const orta = Math.ceil((sol + sag) / 2);
    if (sayfalar[orta].getBoundingClientRect().top <= ust + innerHeight * .23) sol = orta;
    else sag = orta - 1;
  }
  if (scrollY + innerHeight >= document.documentElement.scrollHeight - 2) sol = sayfalar.length - 1;
  if (sol !== simdiki) sayfaDegisti(sol);
  const sayfa = sayfalar[sol];
  const rect = sayfa.getBoundingClientRect();
  const oran = Math.max(0, Math.min(1, (ust - rect.top) / rect.height));
  const adres = sayfa.dataset.adres;
  const bag = location.hash !== adres && sayfaBul(location.hash);
  if (bag && bag !== sayfa) {
    history.replaceState(null, '', adres);
  }
  if (konum?.adres === adres && konum.sayfa === sol && konum.toplam === sayfalar.length - 1 && Math.abs(konum.oran - oran) < .001) return;
  konum = { adres, sayfa: sol, toplam: sayfalar.length - 1, oran, zaman: Date.now() };
  yerel(konumAnahtari, konum);
  clearTimeout(yedekle);
  yedekle = setTimeout(konumGonder, 750);
}

function yerlestir(alan, oran = 0) {
  const rect = alan.getBoundingClientRect();
  window.scrollTo(0, Math.round(scrollY + rect.top - $('#ust').offsetHeight + oran * rect.height));
  oku();
}

function cevir(yon) {
  const hedef = sayfalar[simdiki + yon];
  if (!hedef || sahne.hidden || document.body.classList.contains('kilitli') || $('#pencere').open) return;
  const goster = () => {
    yerlestir(hedef);
    sahne.focus({ preventScroll: true });
  };
  if (azHareket || !document.startViewTransition) return goster();
  document.documentElement.dataset.yon = yon > 0 ? 'ileri' : 'geri';
  const islem = document.startViewTransition(goster);
  islem.finished.finally(() => { delete document.documentElement.dataset.yon; });
}

function okumaTusu() {
  $('#sayac').onclick = () => {
    const ic = pencere('Sayfaya git', `<form method="dialog" class="sayfa-sec">
      <output></output><input aria-label="Sayfa numarası" type="range" min="0" max="${sayfalar.length - 1}" value="${simdiki}">
      <button type="submit">Sayfayı aç</button></form>`);
    const aralik = $('input', ic);
    const goster = () => {
      const sayfa = sayfalar[aralik.value];
      $('output', ic).textContent = (aralik.value === '0' ? '' : aralik.value + ' · ') + sayfa.getAttribute('aria-label');
    };
    aralik.oninput = goster;
    goster();
    $('form', ic).onsubmit = () => yerlestir(sayfalar[aralik.value]);
  };
  $('#geri-sayfa').onclick = () => cevir(-1);
  $('#ileri-sayfa').onclick = () => cevir(1);
  $('#ayrac').onclick = () => {
    const liste = new Set(yerel(ayracAnahtari) || []);
    const adres = sayfalar[simdiki].dataset.adres;
    if (liste.has(adres)) liste.delete(adres);
    else liste.add(adres);
    yerel(ayracAnahtari, [...liste]);
    ayracDurumu();
    bildir(liste.has(adres) ? 'Ayraç eklendi. İçindekilerden bu sayfaya dönebilirsin.' : 'Ayraç kaldırıldı.');
  };
  const engel = 'input,button,textarea,select,summary,video,[contenteditable],.tablo';
  document.addEventListener('keydown', (e) => {
    if (e.altKey || e.metaKey || e.ctrlKey || e.shiftKey || e.target.closest(engel)) return;
    if (e.key === 'ArrowRight') cevir(1);
    if (e.key === 'ArrowLeft') cevir(-1);
  });
  let ilk;
  sahne.addEventListener('touchstart', (e) => {
    ilk = e.touches.length === 1 && !e.target.closest(engel) ? e.touches[0] : null;
    if (ilk && (ilk.clientX < 24 || ilk.clientX > innerWidth - 24)) ilk = null;
  }, { passive: true });
  sahne.addEventListener('touchend', (e) => {
    if (!ilk || !getSelection().isCollapsed) return;
    const dx = e.changedTouches[0].clientX - ilk.clientX;
    const dy = e.changedTouches[0].clientY - ilk.clientY;
    ilk = null;
    if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 2) cevir(dx < 0 ? 1 : -1);
  }, { passive: true });
  let genislik = innerWidth;
  window.addEventListener('resize', () => {
    if (innerWidth === genislik) return;
    genislik = innerWidth;
    if (!sahne.hidden && simdiki >= 0) yerlestir(sayfalar[simdiki], konum?.oran || 0);
  });
  let bekliyor = false;
  window.addEventListener('scroll', () => {
    if (bekliyor || sahne.hidden) return;
    bekliyor = true;
    requestAnimationFrame(() => { bekliyor = false; oku(); });
  }, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) konumGonder();
  });
  window.addEventListener('pagehide', konumGonder);
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#/"]');
    if (a && a.hash === location.hash && !e.defaultPrevented) {
      e.preventDefault();
      yonlendir();
    }
  });
}

function kitaplikCiz() {
  document.title = 'Kitaplık';
  const liste = raf.map((k) => k.id === kitapId ? { ...k, yer: konum } : k);
  ekler.innerHTML = rafCiz(liste, kitapId);
  const dugme = $('#raf-duzeni');
  const duzen = (liste) => {
    $('.raflar').classList.toggle('liste', liste);
    dugme.innerHTML = ikon(liste ? 'kitaplik' : 'liste');
    dugme.setAttribute('aria-label', liste ? 'Kapak görünümü' : 'Liste görünümü');
    dugme.setAttribute('aria-pressed', String(liste));
    yerel('raf-duzeni', liste);
  };
  duzen(yerel('raf-duzeni') === true);
  dugme.onclick = () => duzen(!$('.raflar').classList.contains('liste'));
}

function yonlendir() {
  $('#bildirim').classList.remove('gorunur');
  for (const temizle of aracTemizligi) temizle();
  aracTemizligi = [];
  ekler.replaceChildren();
  const hash = location.hash;
  if (hash === '#/notlar') {
    history.replaceState(null, '', '#/devam');
    if (sahne.hidden || simdiki < 0) yonlendir();
    notlar();
    return;
  }
  const rafAcik = hash === '#/kitaplik';
  const video = hash === '#/videolar' || hash.startsWith('#/video/');
  const kitapAcik = !rafAcik && !video && !['#/yazilar', '#/sozluk'].includes(hash);
  const donus = !hash || hash === '#/' || hash === '#/devam';
  const ilkYer = konum?.adres || yerel(dersKaydi) || (ilerleme.son && '#/bolum/' + ilerleme.son);
  const hedef = (donus ? sayfaBul(ilkYer) : sayfaBul(hash)) || sayfalar[0];
  sahne.hidden = !kitapAcik;
  ekler.hidden = kitapAcik;
  $('#sayfalama').hidden = !kitapAcik;
  $('#ekle').hidden = !rafAcik || matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  $('.ust__ana').hidden = rafAcik;
  document.body.dataset.gorunum = kitapAcik ? 'kitap' : rafAcik ? 'kitaplik' : 'arac';
  simdiki = -1;
  if (kitapAcik) {
    sahne.focus({ preventScroll: true });
    const oran = donus && konum?.adres === hedef.dataset.adres ? konum.oran : 0;
    yerlestir(hedef, oran);
  } else {
    konumGonder();
    for (const v of $$('video', sahne)) v.pause();
    for (const d of $$('.ses[aria-pressed=true],.ekran__oynat[aria-pressed=true]', sahne)) d.click();
    $('#ayrac').hidden = true;
    ustBaslik.textContent = '';
    okumaCubugu.style.width = '0';
    if (rafAcik) kitaplikCiz();
    else if (video) {
      ustBaslik.textContent = 'Video şablonları';
      document.title = 'Video şablonları · ' + kitap.baslik;
      atolyeCiz(ekler, hash.split('/')[2], bildir, aracTemizligi);
    } else if (hash === '#/yazilar') yazilarCiz();
    else sozlukCiz();
    ekler.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  icindekileriCiz();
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
  ekler.innerHTML = `<section class="arac-sayfa">
<a class="geri" href="#/devam">← Kitaba dön</a>
<h1>Hazır yazılar</h1>
<p class="arac-sayfa__giris">Bir yazı seç. Boş alan varsa doldurup Gemini’ye gönder.</p>
${gruplar}
</section>`;
  bosluklariHazirla(ekler);
  window.scrollTo(0, 0);
}

function sozlukCiz() {
  document.title = `Sözlük · ${kitap.baslik}`;
  ustBaslik.textContent = 'Sözlük';
  okumaCubugu.style.width = '0';
  const liste = [...kitap.sozluk].sort((a, b) => a.terim.localeCompare(b.terim, 'tr'));
  ekler.innerHTML = `<section class="arac-sayfa">
<a class="geri" href="#/devam">← Kitaba dön</a>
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
    for (const satir of $$('.sozluk__satir', ekler)) {
      const uyar = !q || satir.dataset.ara.includes(q);
      satir.hidden = !uyar;
      if (uyar) gorunen += 1;
    }
    $('.sozluk__bos', ekler).hidden = gorunen > 0;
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
  const ayraclar = (yerel(ayracAnahtari) || []).map(sayfaBul).filter(Boolean).sort((a, b) => a.dataset.sayfa - b.dataset.sayfa);
  $('#icindekiler').innerHTML = `<a class="cek-ana" href="#/kitaplik">${ikon('kitaplik')}Kitaplık</a>
<a class="cek-ana" href="#/kapak">${ikon('kitap')}Kapak</a>
<a class="cek-ana" href="#/on-soz">${ikon('yazilar')}Ön söz</a>
${ayraclar.map((s) => `<a class="cek-ana" href="${s.dataset.adres}">${ikon('ayrac')}${s.dataset.sayfa} · ${esc(s.getAttribute('aria-label'))}</a>`).join('')}
<a class="cek-ana" href="#/notlar">${ikon('kalem')}Notlarım ve vurgularım</a>
<ol class="cek-liste">${satirlar}</ol>
<p class="cekmece__ara-baslik">Araçlar</p>
<a class="cek-ana" href="#/videolar">${ikon('video')}Video şablonları</a>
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
    for (const diger of $$(`input[data-gorev="${kutu.dataset.gorev}"]`, sahne)) {
      diger.checked = kutu.checked;
      const grup = diger.closest('.gorevler');
      if (grup) defteriGuncelle(grup);
    }
    icindekileriCiz();
  });

  document.addEventListener('click', (e) => {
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
  grup.classList.toggle('gorevler--bitti', bitti);
  $('.defter-ozet', grup).innerHTML = `${bitti ? 'Tamamlandı' : sayac} ${etiket(bitti ? 'bitti' : 'defter')}`;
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

function bosluklariHazirla(kok) {
  for (const komut of $$('.komut', kok)) {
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
  const sabit = document.createElement('div');
  sabit.className = 'ekran-sabit';
  sabit.append($('.ekran__telefon', fig), $('.ekran__kontrol', fig));
  fig.prepend(sabit);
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

  const dar = matchMedia('(max-width: 38rem) and (min-height: 560px)');
  let elleSecilenY;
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
    if ((kullanici || oynuyor) && dar.matches) {
      const satir = adimlar[aktif].getBoundingClientRect();
      const pay = $('#ust').offsetHeight + sabit.offsetHeight + 20;
      if (satir.top < pay || satir.bottom > innerHeight - 65) window.scrollBy(0, satir.top - pay);
    }
    if (kullanici) {
      elleSecilenY = scrollY;
      yerel(adimAnahtari, aktif);
    }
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
  // Yalnız görünür örnekler kaydırmayı izler. Telefon okunan adımı gösterir.
  const izle = () => {
    if (!gorunur || oynuyor || Math.abs(scrollY - elleSecilenY) < 20) return;
    const konum = $('#ust').offsetHeight + (dar.matches ? sabit.offsetHeight + 48 : 125);
    if (adimlar[0].getBoundingClientRect().top > konum + 48) return;
    let no = 0;
    while (no + 1 < toplam && adimlar[no + 1].getBoundingClientRect().top <= konum) no++;
    if (no !== aktif) git(no, false);
  };
  if ('IntersectionObserver' in window) {
    const gozlemci = new IntersectionObserver(([kayit]) => {
      gorunur = kayit.isIntersecting;
      if (gorunur) {
        window.addEventListener('scroll', izle, { passive: true });
        izle();
      } else {
        window.removeEventListener('scroll', izle);
        durdur();
      }
      planla();
    });
    gozlemci.observe(fig);
  } else gorunur = true;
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
    const once = sayfalar[simdiki];
    const oran = konum?.oran || 0;
    ayarlariUygula(olcek?.dataset.olcek, tema?.dataset.tema);
    if (once) yerlestir(once, oran);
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
  $('meta[name="theme-color"]').setAttribute('content', tema === 'gece' ? '#000000' : tema === 'kagit' ? '#f8f1df' : '#ffffff');
}

function cekmeceyiBagla() {
  const cekmece = $('#cekmece');
  const perde = $('#perde');
  const ac = $('#menu-dugmesi');
  const kapat = $('#cekmece-kapat');

  const goster = (acik, odakGeriDonsun = true) => {
    ac.setAttribute('aria-expanded', String(acik));
    if (acik) {
      icindekileriCiz();
      cekmece.hidden = false;
      cekmece.scrollTop = 0;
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
      if (cekmece.classList.contains('acik')) return;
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

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { bookForReader, createLibrary } from '../server/book.js';
import { dizinSatiri, gorevYerleri, rafCiz } from '../public/assets/sayfalar.js';
import { composeAccessMail } from '../server/mail.js';
import { reader } from '../server/pages.js';
import { sablonlar } from '../public/assets/sablonlar.js';

const kutuphane = createLibrary(fileURLToPath(new URL('../kitaplar', import.meta.url)), { mediaBase: '../medya' });
const kitap = kutuphane.load('esnaf-yapay-zeka');

test('Derslerdeki bağlantılar var olan bölümlere ve şablonlara gider', () => {
  for (const { html, slug } of kitap.chapters) {
    assert.doesNotMatch(html, /yazar-uyarisi|:::|\[\[|\{\{/, slug);
    for (const [, hedef, baslik] of html.matchAll(/href="#\/bolum\/([\w-]+)(?:\/([\w-]+))?"/g)) {
      const bolum = kitap.chapters.find((b) => b.slug === hedef);
      assert.ok(bolum, hedef);
      if (baslik) assert.ok(bolum.basliklar.some((b) => b.id === baslik), hedef + '/' + baslik);
    }
    for (const [, id] of html.matchAll(/href="#\/video\/([\w-]+)"/g)) {
      assert.ok(sablonlar.some((s) => s.id === id), id);
    }
  }
});

test('Her görsel anlatımda yazılı adımlar ile işaretlenen yerler eşleşir', () => {
  for (const { html, slug } of kitap.chapters) {
    for (const [, adet, svg] of html.matchAll(/<figure class="ekran" [^>]*data-adim-sayisi="(\d+)">[\s\S]*?<svg\b([\s\S]*?)<\/svg>/g)) {
      const adimlar = [...svg.matchAll(/data-adim="(\d+)"/g)].map((m) => Number(m[1])).sort((a, b) => a - b);
      assert.deepEqual(adimlar, Array.from({ length: Number(adet) }, (_, i) => i + 1), slug);
    }
  }
});

test('Her şablonda çekim tarifi, konuşma ve telefonla uygulama yolu var', () => {
  assert.ok(sablonlar.length >= 10);
  assert.equal(new Set(sablonlar.map((s) => s.id)).size, sablonlar.length);
  for (const s of sablonlar) {
    assert.ok(s.akis && s.soz && s.telefon && s.cekimler.length, s.id);
    assert.ok(s.cekimler.every((c) => c.ad && c.ipucu && c.kare >= 1 && c.kare <= 18), s.id);
  }
});

test('Kitap kağıt görünümünde açılır ve seçilen temayı hatırlar', () => {
  const kod = readFileSync(new URL('../public/assets/tema.js', import.meta.url), 'utf8');
  for (const [secim, beklenen] of [[null, 'kagit'], ['kagit', 'kagit'], ['gece', 'gece'], ['gunduz', 'gunduz'], ['bozuk', 'kagit']]) {
    const kok = { dataset: {}, style: { setProperty() {} } };
    runInNewContext(kod, {
      document: { documentElement: kok },
      window: { matchMedia: () => ({ matches: true }) },
      localStorage: { getItem: (key) => key === 'rehber-tema' ? secim : null },
    });
    assert.equal(kok.dataset.tema, beklenen);
  }
});

test('Her iş aynı bölümde var olan bir sayfaya bağlanır', () => {
  const veri = bookForReader(kitap);
  assert.equal(Object.keys(gorevYerleri).length, veri.toplamGorev);
  for (const b of veri.bolumler) {
    for (const gorev of b.gorevler) {
      const yer = gorevYerleri[gorev];
      assert.ok(yer === 'giris' || b.basliklar.some((k) => k.id === yer), gorev);
    }
    assert.match(dizinSatiri('#/bolum/' + b.slug, b.kisa, 12), /<b>12<\/b>/);
  }
});

test('Kitaplıkta yalnız okura verilen kitaplar görünür, okunmuş kitap doğru yerden açılır', () => {
  const veri = bookForReader(kitap);
  const ikinci = { id: 'ikinci', baslik: 'İkinci kitap', yer: { sayfa: 12, toplam: 60 } };
  const bir = rafCiz([veri], veri.id);
  assert.match(bir, /href="#\/kapak"/);
  assert.doesNotMatch(bir, /İkinci kitap/);
  const iki = rafCiz([veri, ikinci], veri.id);
  assert.equal((iki.match(/class="raftaki"/g) || []).length, 2);
  assert.match(iki, /href="\/oku\/ikinci#\/devam"/);
  assert.match(iki, /%20/);
  assert.match(iki, /Sayfa 12/);
});

test('Doğrudan bağlantı ve başka cihaz için şifre aynı postada yer alır', () => {
  const loginUrl = 'https://orneksite.test/ac#abc';
  const reader = { name: 'Ali <örnek>', email: 'ali@example.test' };
  const config = { mail: {}, siteUrl: 'https://orneksite.test', brand: 'Kitaplık' };
  const posta = composeAccessMail({ config, reader, password: 'yedek-sifre', loginUrl, bookTitle: kitap.title });
  for (const metin of [posta.html, posta.text]) {
    assert.ok(metin.includes(loginUrl));
    assert.ok(metin.includes('yedek-sifre'));
    assert.ok(metin.includes('24 saat'));
    assert.doesNotMatch(metin, /giris\?k=/);
  }
});

test('Ana ekran kitaplığı açar ve demo özel okur bilgisi içermez', () => {
  const manifest = JSON.parse(readFileSync(new URL('../public/manifest.webmanifest', import.meta.url)));
  assert.equal(manifest.start_url, '/oku/#/kitaplik');
  assert.equal(manifest.short_name, 'Kitaplık');
  const html = reader({ book: kitap, preview: true });
  assert.match(html, /apple-mobile-web-app-title/);
  assert.match(html, /data-onizleme/);
  assert.doesNotMatch(html, /data-hesap|data-kitaplar/);
});

function ekran(ad) {
  return readFileSync(new URL('../kitaplar/esnaf-yapay-zeka/medya/' + ad + '.svg', import.meta.url), 'utf8');
}

test('Instagram profil resmi ve sağ alt simge aynı çizimi kullanır', () => {
  const resimler = new Map();
  const dosyalar = {
    'ikinci-hesap': 'kisisel', 'kullanici-adi': 'firin', profesyonel: 'firin',
    'profili-duzenle': 'firin', 'iyi-profil': 'firin', paylas: 'lokanta',
    istatistik: 'lokanta', 'one-cikar': 'lokanta',
  };
  for (const [ad, hesap] of Object.entries(dosyalar)) {
    const svg = ekran(ad);
    const yerler = [];
    for (const [, kimlik, yer, icerik] of svg.matchAll(/<g data-ig-resim="([^"]+)" data-yer="([^"]+)" transform="[^"]+">([\s\S]*?)<\/g>/g)) {
      assert.equal(kimlik, hesap, ad);
      assert.ok(icerik, ad);
      if (!resimler.has(hesap)) resimler.set(hesap, icerik);
      assert.equal(icerik, resimler.get(hesap), ad + ' / ' + yer);
      yerler.push(yer);
    }
    assert.ok(yerler.includes('menu'), ad);
    assert.ok(yerler.includes(hesap === 'lokanta' ? (ad === 'paylas' ? 'hikaye' : 'gonderi') : 'profil'), ad);
  }
  assert.equal(new Set(resimler.values()).size, 3);
});

test('Hesap kurulumu, ad değişikliği ve işletme profili aynı örneği sürdürür', () => {
  const icerik = (ad, alan) => Array.from(ekran(ad).matchAll(/data-ig-alan="([^"]+)"[^>]*>([^<]+)<\/text>/g))
    .filter(([, anahtar]) => anahtar === alan).map(([, , deger]) => deger);
  for (const ad of ['hesap-ac', 'kullanici-adi', 'profesyonel', 'profili-duzenle', 'iyi-profil']) {
    assert.deepEqual([...new Set(icerik(ad, 'ad'))], ['Mahalle Fırını'], ad);
    assert.doesNotMatch(ekran(ad), /kadirusta|işkembe/i, ad);
    if (ad !== 'hesap-ac') assert.deepEqual([...new Set(icerik(ad, 'kullanici'))], ['mahallefirini.bostanli'], ad);
  }
  assert.deepEqual(icerik('profesyonel', 'kategori'), ['Fırın']);
  assert.deepEqual(icerik('iyi-profil', 'kategori'), ['Fırın']);
  for (const alan of ['bio1', 'bio2', 'bio3']) {
    assert.deepEqual(icerik('profili-duzenle', alan), icerik('iyi-profil', alan));
  }
});

test('Sesli anlatım demoda ve okur sürümünde okurun isteğiyle başlar', () => {
  const sunucu = createLibrary(fileURLToPath(new URL('../kitaplar', import.meta.url))).load('esnaf-yapay-zeka');
  for (const [surum, kok] of [[kitap, '../medya'], [sunucu, '/medya']]) {
    const { html } = surum.chapters.find((b) => b.slug === 'baslarken');
    assert.match(html.trim(), /^<figure class="okuma-filmi">[\s\S]+?<\/figure>\s*<div data-baslangic/);
    const [film] = html.match(/<figure class="okuma-filmi">[\s\S]+?<\/figure>/);
    assert.match(film, /<video controls playsinline preload="none"/);
    assert.doesNotMatch(film, /\b(?:autoplay|muted)\b/);
    assert.match(film, /<track kind="captions" label="Türkçe" srclang="tr"/);
    for (const uzanti of ['jpg', 'mp4', 'vtt']) {
      assert.ok(film.includes(`"${kok}/esnaf-yapay-zeka/kitabi-kullan.${uzanti}"`), uzanti);
    }
  }
});

test('Kullanım videosundaki Türkçe altyazılar seslendirme metniyle ve süreyle uyumlu', () => {
  const sahneler = JSON.parse(readFileSync(new URL('../araclar/okuma-filmi.json', import.meta.url), 'utf8'));
  const altyazi = readFileSync(new URL('../kitaplar/esnaf-yapay-zeka/medya/kitabi-kullan.vtt', import.meta.url), 'utf8');
  const [tur, ...satirlar] = altyazi.trim().split(/\r?\n\r?\n/);
  assert.equal(tur, 'WEBVTT');
  assert.equal(satirlar.length, sahneler.length);
  const zaman = ms => new Date(ms).toISOString().slice(11, 23);
  let sure = 0;
  for (const [i, sahne] of sahneler.entries()) {
    const bas = zaman(sure + 100);
    sure += Math.round(sahne.sure * 1000);
    assert.equal(satirlar[i], `${bas} --> ${zaman(sure - 200)} line:53%\n${sahne.anlatim}`);
  }
  assert.ok(kitap.chapters.find((b) => b.slug === 'baslarken').html.includes(`Sesli anlatım · ${sure / 1000} saniye`));
});

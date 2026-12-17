import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { bookForReader, createLibrary } from '../server/book.js';
import { dersMenusu, dersSonu, harita } from '../public/assets/dersler.js';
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

test('Rehber beyaz açılır ve okuyucunun gece seçimini hatırlar', () => {
  const kod = readFileSync(new URL('../public/assets/tema.js', import.meta.url), 'utf8');
  for (const [secim, beklenen] of [[null, 'gunduz'], ['gece', 'gece'], ['gunduz', 'gunduz'], ['bozuk', 'gunduz']]) {
    const kok = { dataset: {}, style: { setProperty() {} } };
    runInNewContext(kod, {
      document: { documentElement: kok },
      window: { matchMedia: () => ({ matches: true }) },
      localStorage: { getItem: (key) => key === 'rehber-tema' ? secim : null },
    });
    assert.equal(kok.dataset.tema, beklenen);
  }
});

test('Yol haritası her bölüme gider ve son dersin bağlantısını korur', () => {
  const veri = bookForReader(kitap);
  const instagram = veri.bolumler.find((b) => b.slug === 'instagram');
  const adres = '#/bolum/instagram/b-4-profilini-doldur';
  const durum = (b) => ({ acildi: b === instagram, yapilan: 0, toplam: b.gorevler.length });
  const html = harita(veri, durum, instagram, adres, 0, 0);
  assert.ok(html.includes(`class="devam" href="${adres}"`));
  for (const b of veri.bolumler) assert.ok(html.includes(`class="yol__adim" href="#/bolum/${b.slug}"`));
  assert.equal((html.match(/aria-current="step"/g) || []).length, 1);
});

test('Dersler tek tek seçilir, son dersten deftere ve sonraki bölüme geçilir', () => {
  const yol = '#/bolum/instagram';
  const dersler = kitap.chapters.find((b) => b.slug === 'instagram').basliklar.filter((k) => /^\d+\./.test(k.baslik));
  const liste = dersMenusu(dersler, 0, yol);
  assert.equal(dersler.length, 7);
  assert.equal((liste.match(/aria-current="step"/g) || []).length, 1);
  assert.match(liste, /b-1-hesabi-ac" aria-current="step"/);
  for (const k of dersler) assert.ok(liste.includes(`href="${yol}/${k.id}"`));
  const defter = { id: 'defter', baslik: 'İş defterim' };
  const sonraki = kitap.chapters.find((b) => b.slug === 'icerik');
  assert.ok(dersSonu(dersler.at(-2), defter, yol, sonraki).includes(`href="${yol}/defter"`));
  const son = dersSonu(dersler[3], null, yol, sonraki);
  assert.ok(son.includes(`href="${yol}/${dersler[3].id}"`));
  assert.ok(son.includes('href="#/bolum/icerik"'));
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

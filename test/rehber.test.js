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

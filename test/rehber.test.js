import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createLibrary } from '../server/book.js';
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

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adresiBul, grupla, telefonTuru } from '../public/assets/dizgi.js';

test('Ayraç, satırların yeri değiştiğinde aynı parçanın bulunduğu sayfayı açar', () => {
  const yol = '#/bolum/instagram/b-1-hesabi-ac';
  const yaprak = ilk => ({ dataset: { adres: yol + (ilk ? '~' + ilk : ''), ilk: String(ilk) } });
  const dar = [0, 2, 4, 6, 8].map(yaprak);
  const genis = [0, 3, 7].map(yaprak);
  const ayrac = dar[2].dataset.adres;
  assert.equal(adresiBul(dar, ayrac), dar[2]);
  assert.equal(adresiBul(genis, ayrac), genis[1]);
  assert.equal(adresiBul(genis, '#/bolum/instagram'), genis[0]);
  assert.equal(adresiBul(genis, yol), genis[0]);
  assert.equal(adresiBul(genis, '#/bolum/olmayan'), undefined);
});

test('Ara başlık arkasındaki içerikle yer bulduğu yaprakta kalır', () => {
  const bloklar = [{ boy: 74 }, { boy: 12, birlikte: true }, { boy: 42 }, { boy: 36 }];
  const gruplar = grupla(bloklar, 100, 5);
  assert.deepEqual(gruplar, [bloklar.slice(0, 1), bloklar.slice(1)]);
  assert.deepEqual(grupla([], 100, 5), []);
});

test('Dizgi sıralamayı ve bütün satırları korur, aralıkları da ölçüye katar', () => {
  const ogeler = Array.from({ length: 77 }, (_, i) => ({
    boy: 30 + (i * 23) % 117, satir: i % 5 !== 0, birlikte: i % 5 === 0,
  }));
  for (const boy of [169, 200, 255, 343, 401, 530, 735, 821]) {
    for (const ara of [0, 7, 14, 17]) {
      const gruplar = grupla(ogeler, boy, ara);
      assert.deepEqual(gruplar.flat(), ogeler);
      for (const grup of gruplar) {
        const dolu = grup.reduce((toplam, el) => toplam + el.boy, 0) + (grup.length - 1) * ara;
        assert.ok(grup.length && dolu <= boy);
      }
    }
  }
  const dizin = Array.from({ length: 13 }, () => ({ boy: 44, satir: true }));
  assert.deepEqual(grupla(dizin, 528, 0).map(s => s.length), [11, 2]);
});

test('Telefon türünü belirlerken dokunmatik iPad ve masaüstü Mac ayrılır', () => {
  assert.equal(telefonTuru('Linux; Android 14; Pixel', 1), 'android');
  assert.equal(telefonTuru('iPhone; CPU iPhone OS 18_3'), 'ios');
  assert.equal(telefonTuru('iPad; CPU OS 18_3'), 'ios');
  assert.equal(telefonTuru('Macintosh; Intel Mac OS X 10_15', 5), 'ios');
  assert.equal(telefonTuru('Macintosh; Intel Mac OS X 10_15', 0), null);
  assert.equal(telefonTuru('Windows NT 10.0; Win64; x64'), null);
});

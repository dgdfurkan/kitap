import { esc } from './atolye.js';
import { etiket, ikon } from './cizimler.js';

const girisler = {
  baslarken: 'Bugün ne yapmak istiyorsun?',
  'yapay-zeka': 'Dükkan bilgilerini gir',
  icerik: 'İlk çekimin',
  video: '8 saniyelik bir örnek',
  musteri: 'Randevu örneği',
  buyut: 'İki videoyu karşılaştır',
  reklam: 'İlk deneme',
  plan: 'Bu ay neler yapacaksın?',
};

const adlar = {
  baslarken: 'Rehberi tanı',
  'yapay-zeka': 'Dükkanını tanıt',
  instagram: 'Instagram hesabını aç veya düzenle',
  icerik: 'İlk videonu çek ve paylaş',
  video: 'Gemini ile konuşmalı video hazırla',
  musteri: 'Müşterilere cevap ver',
  buyut: 'İki paylaşımı karşılaştır',
  reklam: 'Reklam bütçeni belirle',
  plan: 'İlk 30 günü planla',
  sorular: 'Sorular ve cevaplar',
};

export function kisayol(simge, baslik, adres, ipucu = '') {
  return `<a class="kisayol" href="${adres}">${ikon(simge)}
    <span>${esc(baslik)}${ipucu ? `<small>${esc(ipucu)}</small>` : ''}</span>${ikon('sag')}</a>`;
}

export function harita(kitap, durum, devam, adres, sayi, yuzde) {
  const araclar = [
    ['dukkan', 'Dükkan bilgilerim', '#/bolum/yapay-zeka'],
    ['profil', 'Biyografim', '#/bolum/instagram/b-4-profilini-doldur'],
    ['video', 'Video şablonları', '#/videolar'],
    ['yazilar', 'Hazır yazılar', '#/yazilar'],
    ['kitap', 'Sözlük', '#/sozluk'],
  ];
  const liste = kitap.bolumler.map((b) => {
    const d = durum(b);
    const metin = d.bitti ? 'Tamamlandı' : d.toplam ? `${d.yapilan ? d.yapilan + ' / ' : ''}${d.toplam} iş` : 'Yardım';
    return `<li><a class="yol__adim" href="#/bolum/${b.slug}" ${devam === b ? 'aria-current="step"' : ''}>
      ${etiket(b.slug)}
      <span><small>${esc(b.etiket)}<i></i>${metin}</small><strong>${esc(adlar[b.slug] || b.baslik)}</strong></span>
      ${d.bitti ? `<span class="bitti">${ikon('tik')}</span>` : ikon('sag')}
    </a></li>`;
  }).join('');
  const basla = devam && !kitap.bolumler.some((b) => durum(b).acildi);
  return `<div class="ana">
    <header class="yol-kapak">
      <div class="yol-kapak__cizim">${etiket(devam ? 'harita' : 'bitti')}</div>
      <p>${esc(kitap.baslik)}</p>
      <h1>Yol haritam</h1>
      <div class="ilerleme"><span style="width:${yuzde}%"></span></div>
      <div class="ilerleme-bilgi"><span>${sayi ? `${sayi} / ${kitap.toplamGorev} iş tamamlandı` : `${kitap.bolumler.length} bölüm · ${kitap.toplamGorev} iş`}</span><b>%${yuzde}</b></div>
      ${devam ? `<a class="devam" href="${adres}">
        <span><small>${basla ? 'Başla' : 'Devam et'}</small>${esc(basla ? 'Rehberi tanı' : devam.kisa)}</span>${ikon('ok')}</a>` :
        `<p class="tebrik">Bütün bölümleri tamamladın.</p>`}
    </header>
    <nav class="rota" aria-label="Yol haritası">
      <div class="rota__bas"><h2>Bölümler</h2><a href="#araclar">${ikon('liste')} Kısayollar</a></div>
      <ol class="yol">${liste}</ol>
    </nav>
    <nav id="araclar" aria-label="Kısayollar"><h2>Kısayollar</h2>
      ${araclar.map((a) => kisayol(...a)).join('')}
      <details class="surum"><summary>Yenilikler · ${esc(kitap.surum.ad)}</summary>
        ${kitap.surum.notlar.map((n) => `<p>${esc(n)}</p>`).join('')}</details>
    </nav>
  </div>`;
}

// Her başlık ayrı bir ders. Formları ve dosya önizlemelerini sayfa içinde koru.
export function derslereAyir(kok, slug) {
  const elemanlar = [...kok.children];
  const konular = [];
  let konu;
  const ekle = (id, baslik) => {
    const alan = document.createElement('section');
    alan.className = 'ders-panel';
    alan.hidden = true;
    alan.setAttribute('aria-label', baslik);
    alan.dataset.konu = id;
    kok.append(alan);
    konu = { id, baslik, alan };
    konular.push(konu);
  };
  if (girisler[slug]) ekle('giris', girisler[slug]);
  for (const el of elemanlar) {
    if (el.matches('h2[id]')) {
      ekle(el.id, el.textContent.replace(/^\d+\.\s*/, ''));
      el.remove();
    } else {
      if (el.matches('.gorevler')) ekle('defter', 'İş defterim');
      if (konu) konu.alan.append(el);
    }
  }
  // Biyografi düzenleyicisinde yazıya göre güncellenen bir Gemini düğmesi zaten var.
  // Aynı hazır yazı kütüphanede de bağımsız olarak kullanılabilir.
  kok.querySelector('[data-profil]')?.parentElement.querySelector('.komut')?.remove();
  const menu = kok.querySelector('[data-instagram]');
  if (menu) konular[0].alan.prepend(menu);
  if (slug === 'sorular') kok.querySelector(':scope > p')?.remove();
  const baslangic = kok.querySelector('[data-baslangic]');
  if (baslangic) {
    baslangic.innerHTML = `<div class="ilk-secim">
      ${kisayol('dukkan', 'Dükkanımı tanıtacağım', '#/bolum/yapay-zeka', 'Ad, adres ve çalışma saatleri')}
      ${kisayol('profil', 'Instagram hesabımı hazırlayacağım', '#/bolum/instagram', 'Hesap açma ve profil düzenleme')}
      ${kisayol('kamera', 'Video çekeceğim', '#/bolum/icerik', 'Çekimden paylaşıma')}
    </div>`;
  }
  const alternatif = konular.find((k) => k.id === 'b-kisisel-hesabim-var');
  const dersler = konular.filter((k) => k !== alternatif && k.id !== 'defter');
  const takvim = kok.querySelector('[data-takvim]');
  if (takvim) takvimiKur(takvim, dersler);
  for (const kutu of kok.querySelectorAll('[data-hesapla]')) hesapKur(kutu);
  const defter = konular.find((k) => k.id === 'defter');
  return { konular, dersler, defter, alternatif, menu };
}

export function dersMenusu(dersler, aktif, yol) {
  const maddeler = dersler.map((k, i) =>
    `<li><a href="${yol}/${k.id}" ${aktif === i ? 'aria-current="step"' : ''} aria-label="${i + 1}. ${esc(k.baslik)}">
      <span>${i + 1}</span><b>${esc(k.baslik)}</b></a></li>`).join('');
  return `<ol>${maddeler}</ol>`;
}

export function dersSonu(onceki, sonraki, yol, bolum) {
  const hedef = sonraki ? `${yol}/${sonraki.id}` : bolum ? `#/bolum/${bolum.slug}` : '#/';
  const ad = sonraki?.baslik || bolum?.kisa || 'Yol haritama dön';
  return `<a class="onceki" href="${onceki ? `${yol}/${onceki.id}` : '#/'}" aria-label="${onceki ? 'Önceki ders' : 'Yol haritası'}">${ikon('geri')}</a>
    <a class="sonraki" href="${hedef}"><span><small>${sonraki ? 'Sıradaki' : bolum ? 'Sonraki bölüm' : 'Bitti'}</small>${esc(ad)}</span>
    ${ikon(sonraki?.id === 'defter' ? 'defter' : 'ok')}</a>`;
}

function takvimiKur(kutu, dersler) {
  const simgeler = ['instagram', 'icerik', 'musteri', 'buyut', 'plan'];
  kutu.innerHTML = simgeler.map((ad, hafta) => {
    const ders = dersler[hafta + 1];
    const gun = hafta * 7 + 1;
    const sayilar = Array.from({ length: Math.min(7, 31 - gun) }, (_, i) => `<i>${gun + i}</i>`).join('');
    return `<a href="#/bolum/plan/${ders.id}" aria-label="${esc(ders.baslik)}">${etiket(ad)}
      <span>${esc(ders.baslik.split(' · ').at(-1))}<span class="gunler">${sayilar}</span></span>${ikon('sag')}</a>`;
  }).join('');
}

function hesapKur(kutu) {
  const siparis = kutu.dataset.hesapla === 'siparis';
  const tl = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 2 });
  kutu.innerHTML = `<div class="ornek-hesap">
    <label>${siparis ? 'Harcama (TL)' : 'Günlük tutar (TL)'}
      <input type="text" inputmode="decimal" maxlength="10" value="${siparis ? 300 : 100}"></label>
    <label>${siparis ? 'Sipariş sayısı' : 'Gün sayısı'}
      <input type="text" inputmode="numeric" maxlength="6" value="${siparis ? 6 : 3}"></label>
    </div><output aria-live="polite"></output>`;
  const [para, adet] = kutu.querySelectorAll('input');
  const sonuc = kutu.querySelector('output');
  const hesapla = () => {
    const tutar = Number(para.value.trim().replace(',', '.'));
    const sayi = Number(adet.value);
    if (!/^\d+([.,]\d{1,2})?$/.test(para.value.trim()) || !/^\d+$/.test(adet.value.trim()) || !sayi) {
      sonuc.textContent = 'Tutarı ve sıfırdan büyük bir tam sayı gir.';
      return;
    }
    const toplam = siparis ? tutar / sayi : tutar * sayi;
    sonuc.innerHTML = `<span>${siparis ? 'Sipariş başına reklam gideri' : 'Ek ücretler hariç toplam'}</span><b>${tl.format(toplam)} TL</b>`;
  };
  kutu.addEventListener('input', hesapla);
  hesapla();
}

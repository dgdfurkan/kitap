import { esc } from './atolye.js?v=2';
import { etiket, ikon } from './cizimler.js?v=2';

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

export function kisayol(simge, baslik, adres, ipucu = '') {
  return `<a class="kisayol" href="${adres}">${ikon(simge)}
    <span>${esc(baslik)}${ipucu ? `<small>${esc(ipucu)}</small>` : ''}</span>${ikon('sag')}</a>`;
}

// Her başlığı kaydırarak okunabilen ayrı bir sayfaya dönüştür.
export function derslereAyir(kok, slug) {
  const elemanlar = [...kok.children];
  const konular = [];
  let konu;
  const ekle = (id, baslik) => {
    const alan = document.createElement('section');
    alan.className = 'ders-panel';
    alan.setAttribute('aria-label', baslik);
    alan.dataset.konu = id;
    kok.append(alan);
    konu = { id, baslik, alan };
    konular.push(konu);
  };
  if (girisler[slug] || !kok.querySelector('h2[id]')) ekle('giris', girisler[slug] || 'Başlangıç');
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
  // İlk başlıktan önce gelen açıklamayı da kitabın içinde tut.
  if (konular.length) konular[0].alan.prepend(...kok.querySelectorAll(':scope > :not(.ders-panel)'));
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
  return konular;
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

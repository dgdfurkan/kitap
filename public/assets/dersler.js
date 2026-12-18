import { esc } from './atolye.js?v=2';
import { etiket, ikon } from './cizimler.js?v=2';

const girisler = {
  baslarken: 'Sayfayı nasıl çevireceksin?',
  'yapay-zeka': 'Dükkan bilgilerini gir',
  icerik: 'İlk çekimin',
  video: '8 saniyelik bir örnek',
  musteri: 'Randevu örneği',
  buyut: 'İki videoyu karşılaştır',
  reklam: 'İlk deneme',
  plan: 'Bu ay neler yapacaksın?',
};

function kitapKullanimi(kok) {
  const giris = kok.querySelector('[data-baslangic]');
  if (!giris) return;
  giris.outerHTML = `<div class="cevirim-resmi" aria-hidden="true">
    <svg viewBox="0 0 260 116" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round">
      <path d="M32 18q52-15 98 2 46-17 98-2v83q-53-11-98 3-45-14-98-3Z" fill="var(--yuzey-2)"/>
      <path d="M37 13Q85 0 130 20q45-20 93-7v82q-44-12-93 9-49-21-93-9Z M130 20v84" fill="var(--yuzey)"/>
      <path d="M53 33q24-5 49 2M53 46q28-5 60 4M53 59q28-5 60 4M53 72q21-4 37 0M149 36q29-8 57-3M149 49q30-8 57-3M149 62q19-5 40-5" opacity=".36"/>
      <path d="M180 11v31l9-7 9 7V10" stroke="none" fill="var(--ozel)"/>
      <g class="kivrilan"><path d="M130 20q45-20 93-7v64l-20 15q-36-3-73 12Z" fill="var(--yuzey)"/>
        <path d="M203 92l2-17 18 2Z" fill="var(--yuzey-3)"/>
        <path d="M149 36q29-8 57-3M149 49q30-8 57-3M149 62q19-5 40-5" opacity=".4"/></g>
      <path d="M169 75Q132 60 88 75m9-14L87 75l16 5" stroke="var(--ozel)" stroke-width="3"/>
    </svg></div>
    <p>Parmağını sayfanın ortasından <strong>sola sürükle.</strong> Geri dönmek için sağa sürükle. Alttaki okları da kullanabilirsin.</p>
    <div class="telefon-sec"><strong>Telefonun hangisi?</strong>
      <div role="group" aria-label="Telefon türü">
      <button type="button" data-telefon="ios">iPhone</button>
      <button type="button" data-telefon="android">Android</button></div>
      <small>Samsung, Xiaomi veya Oppo kullanıyorsan Android’i seç.</small>
    </div>
    <p class="ince-not">Örnek telefondaki <b class="mavi-isaret">mavi işarete</b> bak. Kendi telefonunda aynı yere dokun. Kitaba dönüp <b>İleri</b> düğmesiyle bir sonraki adımı gör.</p>`;
  const kullanim = kok.querySelector('[data-kullanim]');
  const bilgi = (simge, metin) => `<div class="tarif"><span aria-hidden="true">${simge}</span><p>${metin}</p></div>`;
  kullanim.outerHTML = [
    bilgi(ikon('ayrac'), '<b>Ayraç koy.</b> Üstteki ayraç simgesine dokun. İçi dolunca bu sayfa kaydedilir.'),
    bilgi('30', '<b>Sayfayı bul.</b> Alttaki numaraya dokun. Ayracını seç ya da 30 yazıp <b>Git</b> düğmesine dokun.'),
    bilgi(ikon('kitaplik'), '<b>Kaldığın yerden devam et.</b> Kitaplıkta kapağa dokun. Son okuduğun sayfa açılır.'),
    bilgi('Aa', '<b>Yazıyı büyüt.</b> Üstteki <b>Aa</b> düğmesine dokun. Rahat okuduğun boyu seç.'),
    bilgi(ikon('tik'), '<b>Yaptığın işi işaretle.</b> İşin yanındaki boş kutuya dokun. İlk denemeyi şimdi yap.'),
  ].join('');
}

// Konu adresi değişmez. Bir konunun kaç yaprak tutacağını ekran ölçüsü belirler.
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
  if (elemanlar[0]?.matches('.okuma-filmi')) {
    const film = elemanlar.shift();
    ekle('film', film.querySelector('h2').textContent);
    konu.alan.append(film);
  }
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
  kitapKullanimi(kok);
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

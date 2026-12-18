import { esc, geminiAdresi } from './atolye.js?v=2';
import { derslereAyir } from './dersler.js?v=2.2';
import { ikon } from './cizimler.js?v=2';

// Görevleri bölümün sırasına göre değil, değişmeyen konu kimliğine göre yerleştir.
export const gorevYerleri = {
  'baslarken-1': 'b-rehberi-telefonunun-ana-ekranina-ekle',
  'baslarken-2': 'b-rehberi-nasil-kullanacaksin',
  'baslarken-3': 'b-yaziyi-kopyalayip-baska-yere-yapistir',
  'gemini-1': 'giris',
  'gemini-2': 'b-gemini-de-projeni-ac',
  'gemini-3': 'b-gemini-de-projeni-ac',
  'gemini-4': 'b-bilgilerini-kontrol-et',
  'gemini-5': 'b-bilgilerini-kontrol-et',
  'instagram-1': 'b-1-hesabi-ac',
  'instagram-2': 'b-2-kullanici-adini-sec',
  'instagram-3': 'b-3-profesyonel-hesaba-gec',
  'instagram-4': 'b-4-profilini-doldur',
  'instagram-5': 'b-4-profilini-doldur',
  'instagram-6': 'b-5-adres-ve-iletisim',
  'instagram-7': 'b-6-hesabini-koru',
  'icerik-1': 'b-sesini-kullanmak-ister-misin',
  'icerik-2': 'b-telefonu-nasil-tutacaksin',
  'icerik-3': 'b-ilk-videonu-paylas',
  'icerik-4': 'b-ertesi-gun-ne-paylasacaksin',
  'icerik-5': 'b-ertesi-gun-ne-paylasacaksin',
  'video-1': 'b-kendi-cekimini-hazirla',
  'video-2': 'b-kendi-cekimini-hazirla',
  'video-3': 'b-goruntuyu-gemini-ye-ekle',
  'video-4': 'b-konusma-net-duyuluyor-mu',
  'musteri-1': 'b-fiyat-soran-musteriye-cevap-ver',
  'musteri-2': 'b-sik-kullandigin-cevabi-kaydet',
  'musteri-3': 'b-yeni-musterilerin-mesajlarini-bul',
  'musteri-4': 'b-bildirimleri-ac',
  'buyut-1': 'b-videonun-istatistiklerini-ac',
  'buyut-2': 'b-haftalik-not-tut',
  'buyut-3': 'b-bir-sonraki-cekimi-planla',
  'buyut-4': 'b-paylasim-saatini-dene',
  'reklam-1': 'b-para-harcamadan-once-dene',
  'reklam-2': 'b-bir-sonraki-paylasimi-hazirla',
  'reklam-3': 'b-reklami-kimler-gorsun',
  'reklam-4': 'b-toplam-ucreti-hesapla',
  'reklam-5': 'b-siparisleri-say',
  'plan-1': 'b-1-7-gunler-profilini-hazirla',
  'plan-2': 'b-29-ve-30-gun-gelecek-ayi-planla',
};

const instagram = 'https://www.instagram.com/';
const baglar = {
  'baslarken-1': ['Ana ekrana ekle', 'ekle'],
  'baslarken-2': ['Yazı boyutunu seç', 'ayar'],
  'gemini-2': ['Gemini’yi aç', 'gemini'],
  'instagram-1': ['Instagram’ı aç', instagram],
  'instagram-2': ['Profilini düzenle', instagram + 'accounts/edit/'],
  'instagram-3': ['Instagram’ı aç', instagram],
  'instagram-4': ['Profilini düzenle', instagram + 'accounts/edit/'],
  'instagram-6': ['Profilini düzenle', instagram + 'accounts/edit/'],
  'instagram-7': ['Instagram’ı aç', instagram],
  'icerik-3': ['Instagram’ı aç', instagram],
  'icerik-5': ['Instagram’ı aç', instagram],
  'video-1': ['Çekim örneklerini aç', '#/videolar'],
  'video-3': ['Gemini’yi aç', 'gemini'],
  'musteri-3': ['Mesajlarına bak', instagram + 'direct/inbox/'],
  'buyut-1': ['Instagram’ı aç', instagram],
  'reklam-1': ['Sonuçları karşılaştır', '#/bolum/buyut'],
  'plan-1': ['Instagram profilini hazırla', '#/bolum/instagram'],
  'plan-2': ['Çekim örneği seç', '#/videolar'],
};

function isBaglantisi([ad, yol]) {
  if (['ekle', 'ayar'].includes(yol)) return `<button type="button" data-is="${yol}">${ad} ${ikon('sag')}</button>`;
  const dis = !yol.startsWith('#');
  const adres = yol === 'gemini' ? geminiAdresi() : yol;
  return `<a href="${esc(adres)}" ${dis ? 'target="_blank" rel="noopener noreferrer"' : ''} ${yol === 'gemini' ? 'data-gemini' : ''}>${ad} ${ikon(dis ? 'dis' : 'sag')}</a>`;
}

function isleriYerlestir(bolum, konular) {
  for (const kutu of bolum.querySelectorAll('.gorevler input[data-gorev]')) {
    const id = kutu.dataset.gorev;
    const sayfa = konular.find((k) => k.id === gorevYerleri[id]);
    if (!sayfa) continue;
    const { alan, baslik } = sayfa;
    let satir = alan.querySelector('.uygulama');
    if (!satir) {
      satir = document.createElement('aside');
      satir.className = 'uygulama';
      satir.innerHTML = '<strong>Sıra sende</strong>';
      alan.append(satir);
    }
    if (baglar[id]) satir.insertAdjacentHTML('beforeend', isBaglantisi(baglar[id]));
    satir.append(kutu.closest('label').cloneNode(true));
    kutu.closest('li').insertAdjacentHTML('beforeend',
      `<a href="${alan.dataset.adres}" aria-label="${esc(baslik)}, sayfa ${alan.dataset.sayfa}">s. ${alan.dataset.sayfa} ${ikon('sag')}</a>`);
  }
}

function cilt(kitap) {
  const resim = kitap.id === 'esnaf-yapay-zeka'
    ? `<img width="600" height="900" src="${new URL('./kapak.svg', import.meta.url).href}" alt="${esc(kitap.baslik)}">`
    : `<span class="diger-cilt">${esc(kitap.baslik)}</span>`;
  return `<span class="cilt">${resim}</span>`;
}

export function rafCiz(liste, kitapId) {
  return `<section class="kitaplik">
    <header><h1>Kitaplık</h1><button class="ust__dugme" type="button" id="raf-duzeni" aria-label="Liste görünümü" aria-pressed="false">${ikon('liste')}</button></header>
    <div class="raflar">${liste.map((k) => {
      const bag = k.id === kitapId ? '' : '/oku/' + k.id;
      const no = k.yer?.sayfa || 0;
      const oran = no ? Math.max(1, Math.round(no * 100 / k.yer.toplam)) : 0;
      return `<a href="${bag}${no ? '#/devam' : '#/kapak'}" class="raftaki">
        ${cilt(k)}<span><strong>${esc(k.baslik)}</strong>
        <span class="raf-alt">${no ? `<b>%${oran}</b><span>Sayfa ${no}</span>` : '<b>Yeni</b><span>Kitabı aç</span>'}${ikon('sag')}</span>
        ${no ? `<progress value="${oran}" max="100" aria-label="Okunan kısım"></progress>` : ''}</span></a>`;
    }).join('')}</div>
  </section>`;
}

const onSoz = `<h2>Ön söz</h2>
  <p>Her sabah aynı sokaktan geçen biri seni tanır. Fırından ekmeğin ne zaman çıktığını da bilir, terzinin kaçta kapattığını da. Peki ya mahalleye dün taşınan biri seni nasıl bulacak?</p>
  <p>Bu kitabı, o komşunun da dükkanından haberi olsun diye yazdık. Kapının bir fotoğrafı, açık olduğun saatler ve işini gösteren kısa bir video ona yol gösterebilir.</p>
  <p>İlk gün dükkanını birkaç cümleyle anlatacaksın. Ardından adresini ve çalışma saatlerini Instagram profiline ekleyeceğiz.</p>
  <p>Bir konuyu beş dakikada okuyabilirsin. Asıl vakti denemeye ayır. Bir işi bitirince kitabı kapat, yarın kaldığın yerden devam et.</p>
  <p class="imza">İşin rast gitsin.</p>`;

const aralar = {
  baslarken: ['Artık hazırsın.', 'İlk işin, dükkanını seni hiç tanımayan birine anlatmak.'],
  'yapay-zeka': ['İkinci günün sonu', 'Yarın bir müşteri gibi kendi Instagram hesabına bakacaksın.'],
  instagram: ['Profiline bir de dışarıdan bak.', 'Bir yakınına göster. Dükkanının nerede olduğunu hemen bulabildi mi?'],
  icerik: ['Bugünlük bu kadar.', 'İlk çekimini sakla. Yarın aynı görüntüye kendi sesini eklemeyi dene.'],
  video: ['Sesi bir kez daha dinle.', 'Söylediğin cümleyi dükkanda da böyle söyler miydin?'],
  musteri: ['Bir soruyu not et.', 'Bugün en çok hangi soruyu duydun? Yarın paylaşımında onu cevapla.'],
  buyut: ['Defterini kapatabilirsin.', 'Gelecek hafta aynı gün, kaç kişinin sana yazdığına tekrar bak.'],
  reklam: ['Acele etme.', 'Para harcamadan önce bir paylaşım daha dene. Sonuçlarını not al.'],
  plan: ['Bir ayın sonunda', 'En çok işine yarayan alışkanlığı seç. Gelecek ay onu sürdür.'],
  sorular: ['Son bir sayfa', 'Sık döneceğin bir yer varsa ayracını koy.'],
};

function mola([baslik, metin]) {
  return `<div class="mola-metni"><svg viewBox="0 0 116 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round">
    <path d="M1 16h41c8 0 12 7 16 12 4-5 8-12 16-12h41M58 28V4m0 15c0-10-8-13-17-13 4 8 9 13 17 13 8 0 13-5 17-13-9 0-17 3-17 13Z"/>
    <path d="m58 1 3 4-3 4-3-4Z" fill="currentColor"/></svg>
    <h2>${esc(baslik)}</h2><p>${esc(metin)}</p></div>`;
}

export function dizinSatiri(adres, baslik, no) {
  return `<a href="${esc(adres)}"><span>${esc(baslik)}</span><i></i><b>${no}</b></a>`;
}

export function sayfalariDiz(sahne, kitap) {
  sahne.innerHTML = `<section class="on-kapak" data-adres="#/kapak" data-sayfa="0" aria-label="Kapak">
      <h1><a href="#/icindekiler" aria-label="${esc(kitap.baslik)} kitabını aç">${cilt(kitap)}</a></h1>
      <div class="kapak-baglari"><a class="oku-ipucu" href="#/icindekiler">Kitabı aç ${ikon('ok')}</a>
        <a class="devam-ipucu" href="#/devam" hidden></a></div>
    </section>`;
  const sayfalar = [sahne.firstElementChild];
  const sayfala = (alan, adres, baslik, ust) => {
    const no = sayfalar.length;
    alan.classList.add('yaprak');
    alan.dataset.sayfa = no;
    alan.dataset.adres = adres;
    alan.setAttribute('aria-label', baslik);
    alan.insertAdjacentHTML('afterbegin', `<div class="sayfa-ustu">${esc(ust)}</div>`);
    alan.insertAdjacentHTML('beforeend', `<footer class="folyo" aria-label="Sayfa ${no}">${no}</footer>`);
    sayfalar.push(alan);
    return no;
  };
  const ekle = (adres, ad, tur, html) => {
    const alan = document.createElement('section');
    alan.className = tur;
    alan.innerHTML = html;
    sahne.append(alan);
    sayfala(alan, adres, ad, kitap.baslik);
    return alan;
  };
  const dizin = ekle('#/icindekiler', 'İçindekiler', 'dizin', '<h2>İçindekiler</h2>');
  ekle('#/on-soz', 'Ön söz', 'on-soz', onSoz);
  let satirlar = dizinSatiri('#/on-soz', 'Ön söz', 2);
  for (const b of kitap.bolumler) {
    const bolum = document.createElement('article');
    bolum.dataset.bolum = b.slug;
    bolum.className = 'icerik';
    bolum.setAttribute('aria-label', b.baslik);
    bolum.innerHTML = b.html;
    const konular = derslereAyir(bolum, b.slug);
    satirlar += dizinSatiri('#/bolum/' + b.slug, b.kisa, sayfalar.length);
    for (const { id, baslik, alan } of konular) {
      if (id !== 'defter' && id !== 'film') alan.insertAdjacentHTML('afterbegin', `<h2>${esc(baslik)}</h2>`);
      if (b.slug === 'baslarken' && (id === 'giris' || id === 'b-rehberi-nasil-kullanacaksin')) {
        alan.classList.add('tanitim');
        if (id !== 'giris') alan.querySelector('h2').textContent = 'Kaldığın yeri bul';
      }
      if (id === 'b-rehberi-telefonunun-ana-ekranina-ekle') alan.querySelector('h2').textContent = 'Kitabı ana ekrana ekle';
      sayfala(alan, `#/bolum/${b.slug}/${id}`, alan.querySelector('h2')?.textContent || baslik, `${b.etiket} · ${b.kisa}`);
      if (b.slug === 'yapay-zeka' && id === 'giris') {
        const son = document.createElement('section');
        son.className = 'mola';
        son.innerHTML = mola(['Birinci günün sonu', 'Dükkan bilgilerini kaydettiysen bugünlük bu kadar. Yarın bu bilgilerle ilk yazını hazırlayacaksın.']);
        alan.after(son);
        sayfala(son, '#/bolum/yapay-zeka/ilk-gun', 'Birinci günün sonu', b.kisa);
      }
    }
    isleriYerlestir(bolum, konular);
    sahne.append(bolum);
    const ara = aralar[b.slug];
    if (ara) ekle('#/bolum/' + b.slug + '/ara', ara[0], 'mola', mola(ara));
  }
  satirlar += dizinSatiri('#/son', 'Son söz', sayfalar.length);
  dizin.insertAdjacentHTML('beforeend', satirlar);
  ekle('#/son', 'Son söz', 'on-soz son-soz', `<h2>Son söz</h2>
    <p>Bir gün müşterin kapıdan girip “Dün paylaştığın üründen kaldı mı?” diye sorduğunda, o paylaşımı bir kenara not et. Bir sonraki çekimin için iyi bir ipucun var.</p>
    <p>Haftaya yine bir müşterinin sorusunu seç. Cevabını işinin başında, her zamanki gibi anlat.</p>
    <p class="imza">Bereketli işler.</p>
    <a class="kitap-don" href="#/kitaplik">${ikon('kitaplik')} Kitaplığa dön</a>`);
  return sayfalar;
}

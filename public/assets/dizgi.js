import { esc, panoyaYaz } from './atolye.js?v=2';
import { ikon } from './cizimler.js?v=2';

// Bir adres konuyu, "~" sonrasındaki sayı o konudaki metin parçasını belirtir.
// Örneğin daha geniş ekranda üç parça aynı sayfaya sığabilir.
export function adresiBul(sayfalar, adres) {
  if (typeof adres !== 'string' || !adres) return;
  const [konu, parca] = adres.split('~');
  const adaylar = sayfalar.filter(s => s.dataset.adres.split('~')[0] === konu);
  if (!adaylar.length) return sayfalar.find(s => s.dataset.adres.startsWith(konu + '/'));
  return adaylar.filter(s => Number(s.dataset.ilk || 0) <= Number(parca || 0)).at(-1) || adaylar[0];
}

export function telefonTuru(tarayici, dokunus = 0) {
  if (/Android/i.test(tarayici)) return 'android';
  if (/iPhone|iPad|iPod/i.test(tarayici) || (/Macintosh/.test(tarayici) && dokunus > 1)) return 'ios';
  return null;
}

export function telefonSec(sahne, tur) {
  // Bilgisayarda her iki anlatım da okunabilir. Okur kendi telefonunu seçebilir.
  for (const el of sahne.querySelectorAll('[data-cihaz]')) el.hidden = !!tur && el.dataset.cihaz !== tur;
  for (const el of document.querySelectorAll('[data-telefon]')) {
    el.setAttribute('aria-pressed', String(el.dataset.telefon === tur));
  }
}

function ogeBoyu(el, alan) {
  const boy = Math.ceil(el.getBoundingClientRect().height);
  if (!boy || !el.matches('.ekran')) return boy;
  // Üstteki metin uzadığında telefon çizimini ezmek yerine örneği
  // sonraki sayfaya al. Yatay ekranda denetimler çizimin yanındadır.
  const metin = el.querySelector('.ekran__yan');
  const kontrol = el.querySelector('.ekran__kontrol');
  const yanyana = getComputedStyle(metin).gridRowStart === '1';
  const gereken = metin.offsetHeight + kontrol.offsetHeight + (yanyana ? 6 : 196);
  return Math.max(boy, Math.min(gereken, alan));
}

// Tüm ölçümler tek seferde alınır. Sayfalara ayırırken tarayıcıdan her
// satır için yeniden yerleşim istenmez. Ara başlık sonraki satırla kalır.
export function grupla(olculer, boy, ara) {
  const gruplar = [];
  let grup, kalan = 0;
  for (const [i, oge] of olculer.entries()) {
    const ek = oge.birlikte && olculer[i + 1] ? ara + olculer[i + 1].boy : 0;
    if (!grup || oge.boy > kalan || (oge.boy + ek <= boy && oge.boy + ek > kalan)) {
      grup = [];
      gruplar.push(grup);
      kalan = boy;
    }
    grup.push(oge);
    kalan -= oge.boy + ara;
  }
  // İçindekiler ve listelerde tek satırı son sayfada yalnız bırakma.
  const son = gruplar.at(-1), onceki = gruplar.at(-2);
  if (son?.length === 1 && onceki?.length > 2 && son[0].satir && onceki.at(-1).satir &&
      onceki.at(-1).boy + ara + son[0].boy <= boy) son.unshift(onceki.pop());
  return gruplar;
}

function bol(liste) {
  const satirlar = [...liste.children].map((satir, i) => {
    const parca = liste.cloneNode(false);
    if (parca.matches('ol')) {
      parca.start = i + 1;
      parca.style.counterReset = 'sira ' + i;
    }
    parca.append(satir);
    return parca;
  });
  liste.replaceWith(...satirlar);
}

function calismaAc(el, ad, simge, aciklama = '') {
  const alan = document.createElement('div');
  alan.className = 'uygulama-ac';
  alan.innerHTML = `<button class="arac-ac" type="button" aria-haspopup="dialog">
    ${ikon(simge)}<span>${esc(ad)}${aciklama ? `<small>${esc(aciklama)}</small>` : ''}</span>${ikon('sag')}</button>
    <dialog class="calisma" aria-label="${esc(ad)}">
      <header><button type="button">${ikon('sol')} Kitaba dön</button><span class="calisma-bilgi" role="status"></span></header>
    </dialog>`;
  el.replaceWith(alan);
  const dialog = alan.querySelector('dialog');
  dialog.append(el);
  alan.querySelector('button').onclick = () => {
    dialog.showModal();
    dialog.scrollTop = 0;
  };
  dialog.querySelector('header button').onclick = () => dialog.close();
  dialog.addEventListener('click', e => {
    if (e.target === dialog || e.target.closest('a[href^="#/"]')) dialog.close();
  });
}

function hazirla(sahne, bildir) {
  for (const el of sahne.querySelectorAll('.yaprak > :is(ol,ul,.kisa-ders,[data-takvim])')) bol(el);
  for (const el of sahne.querySelectorAll('[data-atolye] .ilk-secim')) el.parentElement.replaceWith(...el.children);
  for (const grup of sahne.querySelectorAll('.gorevler')) {
    const liste = grup.querySelector('ul');
    grup.after(liste);
    bol(liste);
  }
  for (const el of sahne.querySelectorAll('.uygulama')) {
    // Verilen işin bağlantısı ile onay kutusunu aynı yaprakta tut.
    const satirlar = [];
    let satir = el.cloneNode(false);
    for (const oge of [...el.children]) {
      satir.append(oge);
      if (oge.matches('label')) {
        satirlar.push(satir);
        satir = el.cloneNode(false);
      }
    }
    if (satir.childElementCount) satirlar.push(satir);
    el.replaceWith(...satirlar);
  }
  for (const el of sahne.querySelectorAll('.yaprak > [data-proje]')) calismaAc(el, 'Dükkan bilgilerini yaz', 'dukkan', 'Dükkanının adını, yaptığın işi ve çalışma saatlerini ekle.');
  for (const el of sahne.querySelectorAll('.yaprak > [data-profil]')) calismaAc(el, 'Profilini hazırla', 'profil', 'Fotoğrafını ve tanıtım yazını birlikte gör.');
  for (const el of sahne.querySelectorAll('.yaprak > [data-kullanici]')) calismaAc(el, 'Kullanıcı adı bul', 'kalem', 'Dükkanının adını yazıp önerilere bak.');
  for (const el of sahne.querySelectorAll('.yaprak > .komut')) {
    if (el.closest('[data-bolum]').dataset.bolum === 'baslarken') {
      const yazi = el.querySelector('.komut__metin');
      const kutu = document.createElement('div');
      kutu.className = 'kopya-dene';
      kutu.innerHTML = `<q>${esc(yazi.textContent)}</q><button type="button">${ikon('kopya')} Kopyala</button>`;
      kutu.querySelector('button').onclick = async () => {
        const oldu = await panoyaYaz(yazi.textContent, kutu.querySelector('q'));
        bildir(oldu ? 'Kopyalandı. Şimdi not aldığın uygulamayı aç.' : 'Seçili yazıya basılı tut ve Kopyala’ya dokun.');
      };
      el.replaceWith(kutu);
    } else {
      calismaAc(el, el.querySelector('.komut__etiket').textContent, 'yazilar', 'Hazır yazıyı aç');
    }
  }
}

export function dizgiyiKur(sahne, konular, bildir) {
  hazirla(sahne, bildir);
  const kapak = konular[0];
  const duzen = konular.slice(1).map(el => {
    const ust = el.querySelector('.sayfa-ustu');
    const alt = el.querySelector('.folyo');
    const ogeler = [...el.children].filter(c => c !== ust && c !== alt);
    return { el, ust, alt, ogeler, adres: el.dataset.adres };
  });
  const gecici = [];
  return () => {
    for (const el of gecici) el.remove();
    gecici.length = 0;
    for (const { el, alt, ogeler } of duzen) {
      el.hidden = false;
      el.classList.remove('yeni-yaprak', 'kisa-baslik');
      // Ekran döndüğünde tek başına duran video yeniden yüklenmesin.
      if (ogeler.some(oge => oge.parentElement !== el)) alt.before(...ogeler);
    }
    const ornek = duzen[1].el;
    const css = getComputedStyle(ornek);
    const ara = parseFloat(css.rowGap);
    const boy = Math.floor(ornek.clientHeight - parseFloat(css.paddingTop) - parseFloat(css.paddingBottom)
      - duzen[1].ust.getBoundingClientRect().height - ara) - 2;
    sahne.style.setProperty('--alan', boy + 'px');
    const olculer = duzen.map(({ el: sayfa, ogeler }) => {
      const liste = ogeler.map((el, i) => ({
        el, i, boy: ogeBoyu(el, boy),
        birlikte: el.matches('h2,h3,.gorevler'),
        satir: el.matches('ul,ol,a,[data-takvim],.kisa-ders'),
      })).filter(o => !o.el.hidden && o.boy > 0);
      const gruplar = sayfa.matches('.dizin') ? grupla(liste, boy + ara, 0) : grupla(liste, boy, ara);
      // Çok kısa ekranlarda başlığı tek başına ayrı bir yaprağa bırakma.
      // İlk satır üst bilgiye geçer ve içeriğin yüksekliği değişmez.
      if (gruplar.length > 1 && gruplar[0].length === 1 && gruplar[0][0].el.matches('h2')) {
        const baslik = gruplar.shift();
        gruplar[0].unshift(...baslik);
        gruplar[0][0].ustte = true;
      }
      return gruplar;
    });
    const sayfalar = [kapak];
    kapak.hidden = true;
    duzen.forEach(({ el, ust, alt, adres }, i) => {
      let onceki = el;
      el.hidden = true;
      olculer[i].forEach((grup, n) => {
        const s = n ? el.cloneNode(false) : el;
        if (n) {
          const bas = ust.cloneNode(false);
          bas.textContent = el.getAttribute('aria-label');
          s.append(bas, ...grup.map(o => o.el), alt.cloneNode(false));
          onceki.after(s);
          gecici.push(s);
        }
        s.classList.toggle('kisa-baslik', !!grup[0].ustte);
        onceki = s;
        s.dataset.ilk = n ? grup[0].i : 0;
        s.dataset.adres = adres + (n ? '~' + grup[0].i : '');
        s.dataset.temel = adres;
        s.dataset.sayfa = sayfalar.length;
        const numara = s.querySelector('.folyo');
        numara.textContent = sayfalar.length;
        numara.setAttribute('aria-label', 'Sayfa ' + sayfalar.length);
        sayfalar.push(s);
      });
    });
    for (const a of sahne.querySelectorAll('.dizin a, .gorevler__liste a')) {
      const s = adresiBul(sayfalar, a.hash);
      if (!s) continue;
      const no = s.dataset.sayfa;
      if (a.closest('.dizin')) a.querySelector('b').textContent = no;
      else {
        a.setAttribute('aria-label', s.getAttribute('aria-label') + ', sayfa ' + no);
        a.firstChild.textContent = 's. ' + no + ' ';
      }
    }
    return sayfalar;
  };
}

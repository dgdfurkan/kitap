import { esc, geminiAdresi, istekHazirla, kayitliProje, kopyalaVeAc, panoyaYaz } from './atolye.js?v=2';

function kullaniciAdi(ad) {
  return ad.toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[^a-z0-9]/g, '').slice(0, 30);
}

// Aynı hesap, profil sayfasında, düzenleme ekranında ve alt menüde aynı fotoğrafı kullanır.
// Deseni her telefonun kendi SVG'sinde tut. Gizli bir dersin SVG'sine başvurmak
// bazı tarayıcılarda boş bir profil fotoğrafına yol açabiliyor.
function fotograflariBagla(sahne) {
  const firin = new URL('./esnaf.webp', import.meta.url).href;
  const resimler = [];
  for (const [i, svg] of sahne.querySelectorAll('.ekran__cam > svg').entries()) {
    const yerler = svg.querySelectorAll('[data-ig-resim="firin"]');
    if (!yerler.length) continue;
    const id = 'profil-resmi-' + i;
    const desen = document.createElementNS(svg.namespaceURI, 'pattern');
    desen.id = id;
    desen.setAttribute('patternUnits', 'userSpaceOnUse');
    desen.setAttribute('width', 100);
    desen.setAttribute('height', 100);
    const resim = document.createElementNS(svg.namespaceURI, 'image');
    const zemin = document.createElementNS(svg.namespaceURI, 'rect');
    zemin.setAttribute('width', 100);
    zemin.setAttribute('height', 100);
    zemin.setAttribute('fill', '#284bac');
    const harf = document.createElementNS(svg.namespaceURI, 'text');
    harf.setAttribute('fill', 'white');
    harf.setAttribute('font-size', 50);
    harf.setAttribute('font-weight', 700);
    harf.setAttribute('text-anchor', 'middle');
    harf.setAttribute('x', 50);
    harf.setAttribute('y', 67);
    desen.append(zemin, resim, harf);
    svg.prepend(desen);
    for (const yer of yerler) {
      const daire = document.createElementNS(svg.namespaceURI, 'circle');
      daire.setAttribute('cx', 50);
      daire.setAttribute('cy', 50);
      daire.setAttribute('r', 50);
      daire.setAttribute('fill', 'url(#' + id + ')');
      yer.replaceChildren(daire);
    }
    resimler.push({ resim, harf });
  }
  let sonKaynak = null;
  const profil = sahne.querySelector('.ig-resim');
  const vitrinler = sahne.querySelectorAll('[data-ig-vitrin]');
  return (url, ornek, ad) => {
    for (const el of vitrinler) {
      el.setAttribute('display', (el.dataset.igVitrin === 'firin') === ornek ? 'inline' : 'none');
    }
    const basHarf = ornek || url ? '' : Array.from(ad)[0]?.toLocaleUpperCase('tr');
    const kaynak = url || (ornek ? firin : '');
    if (sonKaynak === (kaynak || basHarf)) return;
    sonKaynak = kaynak || basHarf;
    if (!url) {
      const simge = document.createElement('span');
      simge.className = ornek ? 'kare' : 'ig-harf';
      simge.textContent = basHarf;
      profil.replaceChildren(simge);
    }
    for (const { resim, harf } of resimler) {
      harf.textContent = basHarf;
      if (!kaynak) {
        resim.removeAttribute('href');
        continue;
      }
      // Örnek fotoğraf, dört sütun ve üç satırlık görselin sol üst karesidir.
      resim.setAttribute('width', url ? 100 : 400);
      resim.setAttribute('height', url ? 100 : 300);
      resim.setAttribute('preserveAspectRatio', url ? 'xMidYMid slice' : 'none');
      resim.setAttribute('href', kaynak);
    }
  };
}

function ekranYazilari(sahne) {
  const olcu = document.createElement('canvas').getContext('2d');
  const metinler = [...sahne.querySelectorAll('[data-ig-alan]')];
  return (bilgi) => {
    for (const el of metinler) {
      const deger = bilgi[el.dataset.igAlan] || '';
      const harfler = Array.from(deger.slice(0, 128));
      // Kapalı telefonda getComputedTextLength sıfır dönebilir. SVG'nin kendi
      // ölçülerinde kısalt, yazının tamamını düzenleme alanında koru.
      olcu.font = (el.getAttribute('font-weight') || 400) + ' ' + el.getAttribute('font-size') + 'px "DM Sans", system-ui, sans-serif';
      let kisa = harfler.join('');
      while (harfler.length && olcu.measureText(kisa).width > Number(el.dataset.genislik)) {
        harfler.pop();
        kisa = harfler.join('') + '…';
      }
      el.textContent = kisa;
      el.setAttribute('aria-label', deger);
    }
  };
}

function adlariKur(kutu, proje, bildir, adDegisti, secildi) {
  kutu.innerHTML = `<label>Dükkanının adı
    <input type="text" maxlength="100" placeholder="Örnek: Mahalle Fırını" value="${esc(proje.ad)}"></label>
    <div class="ad-onerileri" aria-live="polite"></div>
    <p class="yardim">Bir ada dokunup kopyala. Uygunluğunu Instagram’da kontrol et.</p>`;
  const girdi = kutu.querySelector('input');
  const liste = kutu.querySelector('.ad-onerileri');
  const onerileriGoster = () => {
    const kelimeler = girdi.value.split(/\s+/).map(kullaniciAdi).filter(Boolean);
    const temel = kullaniciAdi(girdi.value);
    const nokta = kelimeler.join('.').slice(0, 30).replace(/\.$/, '');
    liste.replaceChildren();
    if (!temel) {
      liste.textContent = 'Öneriler burada görünecek.';
      return;
    }
    for (const ad of new Set([temel, nokta, temel.slice(0, 27) + '.tr'])) {
      const dugme = document.createElement('button');
      dugme.type = 'button';
      dugme.innerHTML = '<b>' + ad + '</b><span>Kopyala</span>';
      dugme.onclick = async () => {
        secildi(ad);
        for (const secenek of liste.children) secenek.setAttribute('aria-pressed', String(secenek === dugme));
        bildir(await panoyaYaz(ad, dugme.querySelector('b')) ?
          'Kopyalandı. Instagram’da Kullanıcı adı alanına yapıştır.' : 'Seçili ada basılı tutup kopyala.');
      };
      liste.append(dugme);
    }
  };
  girdi.oninput = () => {
    onerileriGoster();
    adDegisti(girdi.value);
  };
  onerileriGoster();
  return (yeniAd) => {
    girdi.value = yeniAd;
    onerileriGoster();
  };
}

function biyografiyiKur(sahne, proje, bildir, temizlikler) {
  const kutu = sahne.querySelector('[data-profil]');
  const ekranaYaz = ekranYazilari(sahne);
  const ornekAd = sahne.querySelector('[data-ig-alan="ad"]')?.textContent || 'Mahalle Fırını';
  const ornekKullanici = sahne.querySelector('[data-ig-alan="kullanici"]')?.textContent || kullaniciAdi(ornekAd);
  let ornek = !proje.ad;
  const ad = proje.ad || ornekAd;
  const ornekMetin = 'Her sabah sıcak simit ve ekmek\nBostanlı, iskele karşısı\nPazar hariç 07.00–18.00';
  const taslak = () => ornek ? ornekMetin : [proje.is, proje.adres, proje.saat, proje.iletisim].filter(Boolean).join('\n');
  kutu.innerHTML = `<b class="profil-baslik">${ornek ? 'Örnek profil' : 'Profilin nasıl görünecek?'}</b>
    <div class="ig-ornek">
      <div class="ig-resim"><span class="kare"></span></div>
      <div><b></b><small></small></div>
      <div class="ig-yazi"></div>
    </div>
    <label class="dosya"><span>Fotoğrafımı dene</span><input type="file" accept="image/*" aria-label="Daire içinde bir fotoğraf dene"></label>
    <p class="yardim">Fotoğrafı bu bölümde deneyebilirsin. Instagram’da aynı fotoğrafı ayrıca seç.</p>
    ${ornek ? '<a class="proje-link" href="#/bolum/yapay-zeka">Kendi dükkan bilgilerimi gir →</a>' : ''}
    <label>Profilde görünecek ad<input name="gorunen" maxlength="100" value="${esc(ad)}"></label>
    <label>Biyografin<textarea rows="5" name="biyografi">${esc(taslak())}</textarea></label>
    <p class="yardim" role="status"></p>
    <button class="islem" type="button" data-instagram-ac>Biyografiyi kopyala ve Instagram’ı aç ↗</button>
    <button class="sade" type="button" data-bio-kopyala>Sadece biyografiyi kopyala</button>
    <p class="yardim"><b>Profili düzenle → Biyografi</b> yolunu izle. Yazıyı yapıştırıp kaydet.</p>
    <details><summary>Gemini’ye yeniden yazdır</summary>
      <details><summary>Metni gör</summary><div class="duz-metin"></div></details>
      <button class="islem" type="button" data-bio-gemini>Kopyala ve Gemini’yi aç ↗</button>
      <p class="yardim">Yazıyı Gemini’ye yapıştırıp gönder. Yanıtı buradaki biyografi alanına kopyala.</p>
    </details>`;
  const fotograflariGuncelle = fotograflariBagla(sahne);
  const isim = kutu.querySelector('[name=gorunen]');
  const metin = kutu.querySelector('textarea');
  const durum = kutu.querySelector('[role=status]');
  const ac = kutu.querySelector('[data-instagram-ac]');
  const kopyala = kutu.querySelector('[data-bio-kopyala]');
  const talimat = kutu.querySelector('.duz-metin');
  const dosya = kutu.querySelector('[type=file]');
  let secilen = '';
  let url = '';
  let yuklenen = '';
  let taslakDegisti = false;
  const temizle = () => {
    if (url) URL.revokeObjectURL(url);
    if (yuklenen) URL.revokeObjectURL(yuklenen);
    yuklenen = url = '';
  };
  temizlikler.push(temizle);
  dosya.onchange = () => {
    const secim = dosya.files[0];
    if (!secim) return;
    dosya.value = '';
    if (!secim.type.startsWith('image/')) return bildir('Bir fotoğraf seç.');
    if (yuklenen) URL.revokeObjectURL(yuklenen);
    const yeni = URL.createObjectURL(secim);
    yuklenen = yeni;
    const resim = new Image();
    resim.alt = 'Seçtiğin profil fotoğrafı';
    resim.onload = () => {
      if (yeni !== yuklenen) return;
      yuklenen = '';
      const eski = url;
      url = yeni;
      kutu.querySelector('.ig-resim').replaceChildren(resim);
      guncelle();
      if (eski) URL.revokeObjectURL(eski);
    };
    resim.onerror = () => {
      if (yeni !== yuklenen) return;
      URL.revokeObjectURL(yeni);
      yuklenen = '';
      bildir('Fotoğraf açılamadı. Başka bir fotoğraf dene.');
    };
    resim.src = yeni;
  };

  const onerileriGuncelle = adlariKur(sahne.querySelector('[data-kullanici]'), proje, bildir, (deger) => {
    isim.value = deger.trim() || proje.ad || ornekAd;
    secilen = '';
    guncelle();
  }, (deger) => {
    secilen = deger;
    guncelle();
  });

  function guncelle() {
    const ad = isim.value.trim() || proje.ad || ornekAd;
    const ilk = kullaniciAdi(ad);
    const firin = ilk === kullaniciAdi(ornekAd);
    const kullanici = secilen || (firin ? ornekKullanici : ilk);
    if (ornek && !taslakDegisti) metin.value = firin ? taslak() : '';
    const [bio1, bio2, ...son] = metin.value.split(/\r?\n/);
    ekranaYaz({ ad, ilk, kullanici, kategori: firin ? 'Fırın' : 'Yerel işletme', bio1, bio2, bio3: son.join(' · ') });
    fotograflariGuncelle(url, firin, ad);
    kutu.querySelector('.profil-baslik').textContent = ornek && firin && !url ? 'Örnek profil' : 'Profilin nasıl görünecek?';
    kutu.querySelector('.ig-ornek b').textContent = ad;
    kutu.querySelector('.ig-ornek small').textContent = kullanici ? '@' + kullanici : '';
    kutu.querySelector('.ig-yazi').textContent = metin.value;
    const sayi = Array.from(metin.value.trim()).length;
    const kalan = 150 - sayi;
    durum.textContent = kalan < 0 ? (sayi - 150) + ' karakter fazla. Bir satırı kısalt.' : sayi + ' / 150 karakter';
    ac.disabled = kopyala.disabled = !sayi || kalan < 0;
    talimat.textContent = istekHazirla('Aşağıdaki taslaktan tek bir Instagram biyografisi yaz. Boşluklar ve satır sonları dahil en fazla 150 karakter kullan. Ne yaptığımı, varsa semti ve çalışma saatlerini üç kısa satırda anlat. Telefon numarası, etiket veya emoji ekleme.\n' + ad + '\n' + metin.value.trim());
  }
  sahne.addEventListener('proje-kaydi', () => {
    proje = kayitliProje();
    ornek = !proje.ad;
    isim.value = proje.ad || ornekAd;
    secilen = '';
    onerileriGuncelle(proje.ad || '');
    if (!taslakDegisti || ornek) {
      metin.value = taslak();
      taslakDegisti = false;
    }
    const bag = kutu.querySelector('.proje-link');
    if (bag) bag.hidden = !ornek;
    guncelle();
  });
  metin.oninput = () => {
    taslakDegisti = true;
    guncelle();
  };
  isim.oninput = () => {
    secilen = '';
    onerileriGuncelle(isim.value);
    guncelle();
  };
  guncelle();
  document.fonts?.ready.then(() => { if (kutu.isConnected) guncelle(); });
  ac.onclick = () => kopyalaVeAc(metin.value.trim(), metin, 'https://www.instagram.com/accounts/edit/', bildir);
  kopyala.onclick = async () => bildir(await panoyaYaz(metin.value.trim(), metin) ?
    'Biyografin kopyalandı. Instagram’da Profili düzenle’ye dokun.' : 'Seçili yazıya basılı tutup kopyala.');
  kutu.querySelector('[data-bio-gemini]').onclick = async () => {
    talimat.parentElement.open = true;
    await kopyalaVeAc(talimat.textContent, talimat, geminiAdresi(), bildir);
    if (!getSelection()?.toString()) talimat.parentElement.open = false;
  };
}

export function profiliKur(sahne, bildir, temizlikler) {
  const menu = sahne.querySelector('[data-instagram]');
  if (!menu) return;
  const proje = kayitliProje();
  menu.innerHTML = `<a href="#/bolum/instagram/b-1-hesabi-ac">İlk hesabım</a>
    <a href="#/bolum/instagram/b-kisisel-hesabim-var">İkinci hesap</a>
    <a href="#/bolum/instagram/b-2-kullanici-adini-sec">Hesabım var</a>`;
  biyografiyiKur(sahne, proje, bildir, temizlikler);
}

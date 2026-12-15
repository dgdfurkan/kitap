import { esc, geminiAdresi, istekHazirla, kayitliProje, kopyalaVeAc, panoyaYaz } from './atolye.js';

function kullaniciAdi(ad) {
  return ad.toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[^a-z0-9]/g, '').slice(0, 30);
}

function adlariKur(kutu, proje, bildir) {
  kutu.innerHTML = `<label>Dükkanının adı
    <input type="text" maxlength="100" placeholder="Örnek: Mahalle Fırını" value="${esc(proje.ad)}"></label>
    <div class="ad-onerileri" aria-live="polite"></div>
    <p class="yardim">Beğendiğin ada dokunup kopyala. Kullanıp kullanamayacağını Instagram’da göreceksin.</p>`;
  const girdi = kutu.querySelector('input');
  const liste = kutu.querySelector('.ad-onerileri');
  girdi.oninput = () => {
    const kelimeler = girdi.value.split(/\s+/).map(kullaniciAdi).filter(Boolean);
    const temel = kullaniciAdi(girdi.value);
    const nokta = kelimeler.join('.').slice(0, 30).replace(/\.$/, '');
    liste.replaceChildren();
    if (!temel) {
      liste.textContent = 'Adını yazınca burada birkaç öneri göreceksin.';
      return;
    }
    for (const ad of new Set([temel, nokta, temel.slice(0, 27) + '.tr'])) {
      const dugme = document.createElement('button');
      dugme.type = 'button';
      dugme.innerHTML = '<b>' + ad + '</b><span>Kopyala</span>';
      dugme.onclick = async () => bildir(await panoyaYaz(ad, dugme.querySelector('b')) ?
        'Kopyalandı. Instagram’da Kullanıcı adı alanına yapıştır.' : 'Seçili ada basılı tutup kopyala.');
      liste.append(dugme);
    }
  };
  girdi.oninput();
}

function biyografiyiKur(kutu, proje, bildir, temizlikler) {
  const ornek = !proje.ad;
  const ad = proje.ad || 'Mahalle Fırını';
  const taslak = ornek ? 'Her sabah sıcak simit ve ekmek\nBostanlı, iskele karşısı\nPazar hariç 07.00–18.00'
    : [proje.is, proje.adres, proje.saat, proje.iletisim].filter(Boolean).join('\n');
  kutu.innerHTML = `<b>${ornek ? 'Örnek profil' : 'Profilin nasıl görünecek?'}</b>
    <div class="ig-ornek">
      <div class="ig-resim"><span class="kare"></span></div>
      <div><b></b><small></small></div>
      <div class="ig-yazi"></div>
    </div>
    <label class="dosya"><span>Fotoğrafımı dene</span><input type="file" accept="image/*" aria-label="Daire içinde bir fotoğraf dene"></label>
    <p class="yardim">Fotoğrafın yalnızca burada görünür. Instagram’da aynı fotoğrafı tekrar seç.</p>
    ${ornek ? '<a class="proje-link" href="#/bolum/yapay-zeka">Kendi dükkan bilgilerimi gir →</a>' : ''}
    <label>Profilde görünecek ad<input name="gorunen" maxlength="64" value="${esc(ad)}"></label>
    <label>Biyografin<textarea rows="5" name="biyografi">${esc(taslak)}</textarea></label>
    <p class="yardim" role="status"></p>
    <button class="islem" type="button" data-instagram-ac>Biyografiyi kopyala ve Instagram’ı aç ↗</button>
    <button class="sade" type="button" data-bio-kopyala>Sadece biyografiyi kopyala</button>
    <p class="yardim">Dükkan hesabında <b>Profili düzenle → Biyografi</b> yolunu izle. Eski yazıyı seçip sil. Yeni yazıyı yapıştır ve kaydet.</p>
    <details><summary>Gemini’ye yeniden yazdır</summary>
      <p>Gemini’ye gidecek metin</p><div class="duz-metin"></div>
      <button class="islem" type="button" data-bio-gemini>Kopyala ve Gemini’yi aç ↗</button>
      <p class="yardim">Mesaj kutusuna basılı tut, yapıştır ve gönder. Yanıtı kopyalayıp yukarıdaki biyografi alanına yapıştır. Uzunluğunu birlikte kontrol edelim.</p>
    </details>`;
  const isim = kutu.querySelector('[name=gorunen]');
  const metin = kutu.querySelector('textarea');
  const durum = kutu.querySelector('[role=status]');
  const ac = kutu.querySelector('[data-instagram-ac]');
  const kopyala = kutu.querySelector('[data-bio-kopyala]');
  const talimat = kutu.querySelector('.duz-metin');
  const dosya = kutu.querySelector('[type=file]');
  let url;
  const temizle = () => { if (url) URL.revokeObjectURL(url); };
  temizlikler.push(temizle);
  dosya.onchange = () => {
    const secim = dosya.files[0];
    if (!secim) return;
    dosya.value = '';
    if (!secim.type.startsWith('image/')) return bildir('Bir fotoğraf seç.');
    temizle();
    const resim = new Image();
    resim.alt = 'Seçtiğin profil fotoğrafı';
    resim.onerror = () => {
      if (!resim.isConnected) return;
      temizle();
      resim.parentElement.innerHTML = '<span class="kare"></span>';
      bildir('Fotoğraf açılamadı. Başka bir fotoğraf dene.');
    };
    url = URL.createObjectURL(secim);
    resim.src = url;
    kutu.querySelector('.ig-resim').replaceChildren(resim);
  };
  function guncelle() {
    const ad = isim.value.trim();
    kutu.querySelector('.ig-ornek b').textContent = ad;
    kutu.querySelector('.ig-ornek small').textContent = kullaniciAdi(ad) ? '@' + kullaniciAdi(ad) : '';
    kutu.querySelector('.ig-yazi').textContent = metin.value;
    const sayi = Array.from(metin.value.trim()).length;
    const kalan = 150 - sayi;
    durum.textContent = kalan < 0 ? (sayi - 150) + ' karakter fazla. Bir satırı kısalt.' : sayi + ' / 150 karakter';
    ac.disabled = kopyala.disabled = !sayi || kalan < 0;
    talimat.textContent = istekHazirla('Aşağıdaki taslaktan tek bir Instagram biyografisi yaz. Boşluklar ve satır sonları dahil en fazla 150 karakter kullan. Ne yaptığımı, varsa semti ve çalışma saatlerini üç kısa satırda anlat. Telefon numarası, etiket veya emoji ekleme.\n' + ad + '\n' + metin.value.trim());
  }
  metin.oninput = isim.oninput = guncelle;
  guncelle();
  ac.onclick = () => kopyalaVeAc(metin.value.trim(), metin, 'https://www.instagram.com/accounts/edit/', bildir);
  kopyala.onclick = async () => bildir(await panoyaYaz(metin.value.trim(), metin) ?
    'Biyografin kopyalandı. Instagram’da Profili düzenle’ye dokun.' : 'Seçili yazıya basılı tutup kopyala.');
  kutu.querySelector('[data-bio-gemini]').onclick = () => kopyalaVeAc(talimat.textContent, talimat, geminiAdresi(), bildir);
}

export function profiliKur(sahne, bildir, temizlikler) {
  const menu = sahne.querySelector('[data-instagram]');
  if (!menu) return;
  const proje = kayitliProje();
  menu.innerHTML = `<a href="#/bolum/instagram/b-1-hesabi-ac">İlk kez hesap açacağım <span>→</span></a>
    <a href="#/bolum/instagram/b-kisisel-hesabim-var">Sadece kişisel hesabım var <span>→</span></a>
    <a href="#/bolum/instagram/b-2-kullanici-adini-sec">Dükkan hesabım var <span>→</span></a>
    <a href="#/bolum/instagram/b-4-profilini-doldur">Biyografimi düzenleyeceğim <span>→</span></a>`;
  adlariKur(sahne.querySelector('[data-kullanici]'), proje, bildir);
  biyografiyiKur(sahne.querySelector('[data-profil]'), proje, bildir, temizlikler);
}

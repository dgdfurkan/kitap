import { etiket, ikon } from './cizimler.js';
import { sablonlar } from './sablonlar.js';

export const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[c]);

const projeAnahtari = () => `dukkan:${location.pathname}:${document.body.dataset.hesap || 'demo'}`;
const alanlar = [
  ['ad', 'Dükkanının adı', 'Mahalle Fırını'],
  ['is', 'Ne satıyorsun, hangi hizmeti veriyorsun?', 'Her sabah sıcak simit, ekmek ve açma'],
  ['adres', 'Semt ve yol tarifi', 'İzmir, Bostanlı. İskele karşısında.'],
  ['saat', 'Ne zaman açıksın?', 'Pazar hariç her gün 07.00–18.00'],
  ['musteri', 'En çok kim geliyor?', 'Sabah işe gidenler ve öğrenciler'],
  ['fark', 'Seni özel yapan ne?', 'Her sabah taş fırında pişiriyoruz.'],
  ['iletisim', 'Nasıl sipariş alıyorsun?', 'Instagram mesajıyla, bir gün önceden'],
  ['uslup', 'Müşterine nasıl seslenirsin?', 'Samimi, kısa, siz diye hitap ederim.'],
];

export function kayitliProje() {
  try {
    return JSON.parse(localStorage.getItem(projeAnahtari())) || {};
  } catch {
    return {};
  }
}

function dukkanBilgisi(bilgiler) {
  const adlar = ['Dükkan', 'Ürün ve hizmetler', 'Adres', 'Çalışma saatleri', 'Müşteriler', 'Bizi farklı kılan özellik', 'Sipariş yöntemi', 'Hitap şekli'];
  return alanlar.map(([key], i) => bilgiler[key] && adlar[i] + ' — ' + bilgiler[key]).filter(Boolean).join('\n');
}

function projeMetni(bilgiler) {
  const satirlar = dukkanBilgisi(bilgiler);
  if (!satirlar.length) return '';
  return ['Dükkanımın Instagram hesabı için yazı hazırlarken bu bilgileri kullan.', satirlar,
    'Sadece verdiğim bilgileri kullan. Fiyat, stok, indirim, adres veya çalışma saati uydurma.', yanitKurali].join('\n');
}

const yanitKurali = 'Doğal ve anlaşılır Türkçe kullan. Şapkalı a kullanma. Sadece istediğim metni yaz. Başına veya sonuna açıklama, selamlama, onay, başlık, tırnak işareti ya da öneri ekleme. “Tabii”, “İşte” veya “Hazırladım” gibi sözlerle başlama.';

export function istekHazirla(istek) {
  return [dukkanBilgisi(kayitliProje()), istek, 'Eksik bilgileri uydurma. Yalnızca verdiğim bilgileri kullan.', yanitKurali].filter(Boolean).join('\n\n');
}

// Paylaşıma açık sohbetleri ve üçüncü taraf yönlendirmelerini kaydetme.
function sohbetAdresi(deger) {
  if (!deger) return '';
  try {
    const url = new URL(deger);
    if (url.origin !== 'https://gemini.google.com' || url.username || url.password ||
      !/^\/(?:u\/\d+\/)?(?:app|gem|notebook|notebooks)\/[\w-]+(?:\/[\w-]+)*\/?$/.test(url.pathname)) return '';
    return url.origin + url.pathname;
  } catch {
    return '';
  }
}

export function geminiAdresi() {
  return sohbetAdresi(kayitliProje().sohbet) || 'https://gemini.google.com/app';
}

export async function kopyalaVeAc(metin, alan, adres, bildir) {
  // Telefonda açılır pencere iznini kaybetmeden, dokunma sırasında sekmeyi aç.
  const kopyalandi = panoyaYaz(metin, alan);
  const sekme = window.open('about:blank', '_blank');
  if (sekme) sekme.opener = null;
  if (!await kopyalandi) {
    sekme?.close();
    bildir('Otomatik kopyalama çalışmadı. Seçili yazıya basılı tutup Kopyala’ya dokun.');
    return;
  }
  if (sekme && !sekme.closed) sekme.location.replace(adres);
  else location.assign(adres);
  bildir('Kopyalandı. Açılan sayfada yazı alanına basılı tutup Yapıştır’a dokun.');
}

export async function panoyaYaz(metin, alan) {
  try {
    await navigator.clipboard.writeText(metin);
    return true;
  } catch {
    if (alan.matches('input, textarea')) {
      alan.focus();
      alan.select();
      try { return document.execCommand('copy'); } catch { return false; }
    }
    const secim = getSelection();
    const aralik = document.createRange();
    aralik.selectNodeContents(alan);
    secim.removeAllRanges();
    secim.addRange(aralik);
    try {
      if (!document.execCommand('copy')) return false;
    } catch {
      return false;
    }
    secim.removeAllRanges();
    return true;
  }
}

function projeyiKur(kutu, bildir) {
  const proje = kayitliProje();
  const alan = ([key, label, ipucu]) => `<label>${label}
    <input type="text" name="${key}" autocomplete="off" maxlength="160"
      placeholder="${esc(ipucu)}" value="${esc(proje[key])}" ${['ad','is'].includes(key) ? 'required' : ''}></label>`;
  kutu.innerHTML = `<form>
    ${alanlar.slice(0, 2).map(alan).join('')}
    <details><summary>Semt, çalışma saatleri ve diğer bilgiler</summary>
      ${alanlar.slice(2).map(alan).join('')}</details>
    <details><summary>Gemini sohbetimi bağla${proje.sohbet ? ' ✓' : ''}</summary>
      <p class="yardim">Sohbetinin veya Gem’inin adresini tarayıcıdan kopyala. Paylaşım bağlantısı oluşturma.</p>
      <label>Sohbet adresi (isteğe bağlı)<input name="sohbet" type="text" inputmode="url" autocomplete="off" autocapitalize="none" placeholder="https://gemini.google.com/app/…" value="${esc(proje.sohbet || '')}"></label>
      <p class="yardim">Boş bırakırsan Gemini’nin ana sayfası açılır.</p>
    </details>
    <p class="yardim">Şifre veya müşteri bilgisi yazma.</p>
    <button class="islem" type="submit">Bilgilerimi kaydet</button>
    <button class="sade" type="button" data-sil ${proje.ad ? '' : 'hidden'}>Bilgilerimi sil</button>
    <div class="proje-sonuc" ${proje.ad ? '' : 'hidden'}>
      <p role="status"></p>
      <details><summary>Hazır yazıyı gör</summary><div class="duz-metin">${esc(projeMetni(proje))}</div></details>
      <button class="islem" type="button" data-gonder>Kopyala ve Gemini’yi aç ↗</button>
      <p class="yardim">Mesaj alanına basılı tut, Yapıştır’a dokun ve gönder.</p>
      <button class="sade" type="button" data-kopyala>Sadece kopyala</button>
      <a class="islem ikincil" href="#/bolum/instagram">Instagram hesabıma geç →</a>
    </div>
  </form>`;
  const form = kutu.querySelector('form');
  const sonuc = kutu.querySelector('.proje-sonuc');
  const metin = sonuc.querySelector('.duz-metin');
  const sil = form.querySelector('[data-sil]');
  form.oninput = () => { sonuc.hidden = true; };
  form.onsubmit = (event) => {
    event.preventDefault();
    const bilgiler = {};
    for (const [key] of alanlar) bilgiler[key] = form.elements.namedItem(key).value.trim();
    const baglanti = form.elements.namedItem('sohbet');
    bilgiler.sohbet = sohbetAdresi(baglanti.value.trim());
    if (baglanti.value.trim() && !bilgiler.sohbet) {
      baglanti.closest('details').open = true;
      baglanti.focus();
      return bildir('Kendi Gemini sohbetinin adresini yapıştır veya bu alanı boş bırak.');
    }
    if (!bilgiler.ad || !bilgiler.is) return bildir('Dükkanının adını ve yaptığın işi yaz.');
    metin.textContent = projeMetni(bilgiler);
    sonuc.hidden = false;
    const mesaj = sonuc.querySelector('[role=status]');
    try {
      localStorage.setItem(projeAnahtari(), JSON.stringify(bilgiler));
      baglanti.closest('details').querySelector('summary').textContent = 'Gemini sohbetimi bağla' + (bilgiler.sohbet ? ' ✓' : '');
      mesaj.textContent = bilgiler.sohbet ? 'Kaydedildi. Gemini düğmesi artık kendi sohbetini açacak.' : 'Bilgilerin kaydedildi. Dilersen şimdi Gemini’ye aktar.';
      sil.hidden = false;
    } catch {
      mesaj.textContent = 'Bu tarayıcı kayda izin vermedi. Yazın hazır, şimdi kopyalayabilirsin.';
    }
    sonuc.scrollIntoView({ block: 'center' });
  };
  form.querySelector('[data-gonder]').onclick = async () => {
    sonuc.querySelector('details').open = true;
    await kopyalaVeAc(metin.textContent, metin, geminiAdresi(), bildir);
    if (!getSelection()?.toString()) sonuc.querySelector('details').open = false;
  };
  form.querySelector('[data-kopyala]').onclick = async () => {
    sonuc.querySelector('details').open = true;
    if (await panoyaYaz(metin.textContent, metin)) {
      sonuc.querySelector('details').open = false;
      bildir('Kopyalandı. Şimdi Gemini’ye yapıştırabilirsin.');
    } else bildir('Seçili yazıya basılı tutup Kopyala’ya dokun.');
  };
  sil.onclick = () => {
    if (!confirm('Bu tarayıcıdaki dükkan bilgilerin silinsin mi?')) return;
    try {
      localStorage.removeItem(projeAnahtari());
      projeyiKur(kutu, bildir);
      bildir('Dükkan bilgileri bu tarayıcıdan silindi.');
    } catch {
      bildir('Tarayıcının kayıtlarına erişilemedi.');
    }
  };
}

function kare(no) {
  const ek = no > 12;
  const index = ek ? no - 13 : no - 1;
  const sutun = ek ? 3 : 4;
  const x = index % sutun * 100 / (sutun - 1);
  const y = Math.floor(index / sutun) * (ek ? 100 : 50);
  return `<span class="kare${ek ? ' kare-ek' : ''}" aria-hidden="true" style="background-position:${x}% ${y}%"></span>`;
}

function atolyeBaglantisi() {
  return `<div class="ilk-secim">
    <a class="kisayol" href="#/video/urun">${ikon('kamera')}<span>Ürünü göstereceğim<small>Pencere yanında, yakından bir fotoğraf çek.</small></span>${ikon('sag')}</a>
    <a class="kisayol" href="#/video/usta">${ikon('kisi')}<span>Kameraya konuşacağım<small>Telefonu göz hizanda tut. Bir cümle söyle.</small></span>${ikon('sag')}</a>
    <a class="kisayol" href="#/videolar">${ikon('video')}<span>Tüm şablonlar<small>${sablonlar.length} çekim örneği</small></span>${ikon('sag')}</a>
  </div>`;
}

function seslendir(dugme, metin, bildir) {
  if (!('speechSynthesis' in window)) return bildir('Sesli okuma için telefonunun metin okuma ayarını aç.');
  const caliyor = dugme.getAttribute('aria-pressed') === 'true';
  speechSynthesis.cancel();
  if (caliyor) {
    dugme.setAttribute('aria-pressed', 'false');
    return;
  }
  const ses = new SpeechSynthesisUtterance(metin);
  ses.lang = 'tr-TR';
  ses.rate = 0.94;
  ses.onend = () => dugme.setAttribute('aria-pressed', 'false');
  ses.onerror = (e) => {
    ses.onend();
    if (!['interrupted', 'canceled'].includes(e.error)) bildir('Ses açılamadı. Telefonunda Türkçe ses seçeneğini kontrol et.');
  };
  dugme.setAttribute('aria-pressed', 'true');
  speechSynthesis.speak(ses);
}

const dinle = `<button type="button" class="ses" aria-pressed="false"><span>${ikon('dinle')} Dinle</span><span>${ikon('dur')} Durdur</span></button>`;

function dersiKur(kutu, bildir) {
  const adimlar = [...kutu.querySelectorAll('[data-kare]')];
  kutu.classList.add('kisa-ders');
  const simgeler = {
    icerik: ['icerik', 'video', 'musteri'], musteri: ['plan', 'musteri', 'defter'],
    buyut: ['video', 'buyut', 'icerik'], reklam: ['reklam', 'baslarken', 'defter'],
  };
  const yol = simgeler[kutu.closest('[data-bolum]').dataset.bolum];
  adimlar.forEach((adim, i) => adim.insertAdjacentHTML('afterbegin', etiket(yol?.[i])));
  kutu.insertAdjacentHTML('beforeend', `<div class="ders-kontrol">
    ${dinle}<button type="button" class="sade" data-geri aria-label="Önceki kart">${ikon('geri')}</button>
    <span aria-live="polite"></span><button type="button" class="islem" data-ileri>İleri →</button></div>`);
  const geri = kutu.querySelector('[data-geri]');
  const ileri = kutu.querySelector('[data-ileri]');
  const ses = kutu.querySelector('.ses');
  let sira = 0;
  function goster(index) {
    sira = index;
    window.speechSynthesis?.cancel();
    ses.setAttribute('aria-pressed', 'false');
    adimlar.forEach((el, i) => { el.hidden = i !== index; });
    geri.disabled = index === 0;
    ileri.textContent = index === adimlar.length - 1 ? 'Başa dön' : 'İleri →';
    kutu.querySelector('[aria-live]').textContent = `${index + 1} / ${adimlar.length}`;
  }
  geri.onclick = () => goster(sira - 1);
  ileri.onclick = () => goster((sira + 1) % adimlar.length);
  ses.onclick = () => seslendir(ses, adimlar[sira].innerText, bildir);
  goster(0);
}

function ornegiKur(kutu, bildir) {
  const plan = [
    ['0–2 sn', 'Simit', 'Simidi yakından göster. Susamlar net görünsün.', 2],
    ['2–5 sn', 'Fırın', 'Tepsinin fırından çıktığı anı çek. Telefonu sabit tut.', 1],
    ['5–8 sn', 'Kapı', 'Müşterinin göreceği girişi göster. Kapı ve tabela aynı karede olsun.', 0],
  ];
  kutu.innerHTML = `<div class="ornek-kareler">${plan.map(([sure, ad, , no], i) =>
    `<button type="button" data-no="${i}"><span class="firin firin-${no}"></span><b>${ad}</b><small>${sure}</small></button>`).join('')}</div>
    <p class="ornek-not" aria-live="polite"></p><button class="islem" type="button">${ikon('oynat')} Örneği oynat</button>`;
  const dugmeler = [...kutu.querySelectorAll('[data-no]')];
  const oynat = kutu.querySelector('.islem');
  oynat.insertAdjacentHTML('afterend', `<div class="firin-video" hidden>
    <video playsinline muted preload="none" aria-label="Simit, tepsi ve fırının girişinden oluşan örnek" src="${kutu.dataset.ornek}"></video>
    <span></span>
  </div>`);
  const oynatici = kutu.querySelector('.firin-video');
  const video = oynatici.querySelector('video');
  const altyazi = oynatici.querySelector('span');
  const sozler = ['Sıcak simit isteyen var mı?', 'İlk tepsi fırından çıktı.', 'Bir simit de sana ayıralım mı?'];
  let aktif = -1;
  function sec(i) {
    if (aktif === i) return;
    aktif = i;
    dugmeler.forEach((d, n) => d.setAttribute('aria-pressed', String(n === i)));
    kutu.querySelector('.ornek-not').textContent = plan[i][2];
    altyazi.textContent = sozler[i];
  }
  function dur() {
    video.pause();
    oynat.innerHTML = ikon('oynat') + ' Örneği oynat';
  }
  dugmeler.forEach((d, i) => {
    d.onclick = () => {
      dur();
      sec(i);
      if (!oynatici.hidden) video.currentTime = [0, 2, 5][i];
    };
  });
  video.ontimeupdate = () => sec(video.currentTime < 2 ? 0 : video.currentTime < 5 ? 1 : 2);
  video.onpause = dur;
  video.onended = dur;
  oynat.onclick = async () => {
    if (!video.paused) return dur();
    oynatici.hidden = false;
    video.currentTime = 0;
    try {
      await video.play();
      oynat.innerHTML = ikon('dur') + ' Durdur';
      oynatici.scrollIntoView({ block: 'center' });
    } catch (e) {
      if (e.name !== 'AbortError') bildir('Video açılamadı. Üstteki üç kareye sırayla dokun.');
    }
  };
  sec(0);
  return dur;
}

export function dersleriKur(sahne, bildir, temizlikler) {
  const proje = sahne.querySelector('[data-proje]');
  if (proje) projeyiKur(proje, bildir);
  for (const ders of sahne.querySelectorAll('[data-ders]')) dersiKur(ders, bildir);
  for (const ornek of sahne.querySelectorAll('[data-ornek]')) temizlikler.push(ornegiKur(ornek, bildir));
  for (const el of sahne.querySelectorAll('[data-atolye]')) el.innerHTML = atolyeBaglantisi();
  temizlikler.push(() => window.speechSynthesis?.cancel());
}

function malzeme(sablon) {
  const video = sablon.cekimler.some((c) => c.video);
  if (video) return sablon.cekimler.length === 1 ? 'Kısa video' : 'Video + fotoğraf';
  return sablon.cekimler.length === 1 ? 'Tek fotoğraf' : 'İki fotoğraf';
}

function galeriyiKur(sahne) {
  const turler = ['Hepsi', 'Tek fotoğraf', 'İki fotoğraf', 'Kısa video', 'Video + fotoğraf'];
  sahne.innerHTML = `<section class="arac-sayfa atolye">
    <a class="geri" href="#/">← Yol haritası</a>
    <h1>Video şablonları</h1>
    <p class="arac-sayfa__giris">Elindeki fotoğrafa veya videoya uygun bir örnek seç.</p>
    <div class="filtreler" role="group" aria-label="Çekim türü">${turler.map((tur, i) =>
      `<button type="button" aria-pressed="${!i}">${tur}</button>`).join('')}</div>
    <div class="galeri">${sablonlar.map((s) => `<a href="#/video/${s.id}" data-tur="${malzeme(s)}">
      ${kare(s.kare)}<span><b>${s.ad}</b><small>${malzeme(s)}</small></span></a>`).join('')}</div>
    <a class="islem ikincil" href="#/bolum/video/b-goruntuyu-gemini-ye-ekle">Gemini’de nasıl yapacağım?</a>
    </section>`;
  const dugmeler = sahne.querySelectorAll('.filtreler button');
  for (const dugme of dugmeler) {
    dugme.onclick = () => {
      for (const d of dugmeler) d.setAttribute('aria-pressed', String(d === dugme));
      for (const kart of sahne.querySelectorAll('[data-tur]')) {
        kart.hidden = dugme !== dugmeler[0] && kart.dataset.tur !== dugme.textContent;
      }
    };
  }
}

function dosyaAlani(cekim, index) {
  const tur = cekim.video ? 'Video' : 'Fotoğraf';
  return `<div class="cekim">
    <div class="cekim-resmi">${kare(cekim.kare)}</div>
    <div><b>${index + 1}. ${cekim.ad}</b><p>${cekim.ipucu}</p>
      <label class="dosya"><span>${tur} seç</span><input type="file" accept="${cekim.video ? 'video' : 'image'}/*" aria-label="${cekim.ad}"></label>
      <button type="button" class="sade" hidden>Kaldır</button></div>
    <small role="status">Örnek görüntü</small>
  </div>`;
}

function dosyalariBagla(sahne, sablon) {
  const temizle = [];
  sahne.querySelectorAll('.cekim').forEach((satir, i) => {
    const cekim = sablon.cekimler[i];
    const alan = satir.querySelector('input');
    const resim = satir.querySelector('.cekim-resmi');
    const kaldir = satir.querySelector('button');
    const not = satir.querySelector('small');
    let adres;
    function bosalt() {
      if (adres) URL.revokeObjectURL(adres);
      adres = null;
      kaldir.hidden = true;
      alan.value = '';
      resim.innerHTML = kare(cekim.kare);
      not.textContent = 'Örnek görüntü';
    }
    temizle.push(bosalt);
    kaldir.onclick = bosalt;
    alan.onchange = () => {
      const dosya = alan.files[0];
      if (!dosya) return;
      bosalt();
      if (!dosya.type.startsWith(cekim.video ? 'video/' : 'image/')) {
        not.textContent = cekim.video ? 'Bir video seç.' : 'Bir fotoğraf seç.';
        return;
      }
      const medya = document.createElement(cekim.video ? 'video' : 'img');
      if (cekim.video) {
        medya.controls = true;
        medya.playsInline = true;
        medya.preload = 'metadata';
        medya.onloadedmetadata = () => {
          const sure = Math.round(medya.duration);
          not.textContent = `Videon · ${sure} sn${sure > 8 ? ' · En iyi 8 saniyeyi seçerek kısalt.' : ''}`;
        };
      } else {
        medya.alt = cekim.ad;
        medya.onload = () => {
          not.textContent = medya.naturalWidth > medya.naturalHeight ? 'Yatay fotoğraf · Dikey çekersen ekranı daha iyi doldurur.' : 'Fotoğrafın hazır.';
        };
      }
      medya.onerror = () => {
        if (!medya.isConnected) return;
        bosalt();
        not.textContent = 'Bu dosya gösterilemedi. Başka bir çekim seç.';
      };
      adres = URL.createObjectURL(dosya);
      medya.src = adres;
      resim.replaceChildren(medya);
      kaldir.hidden = false;
      not.textContent = 'Görüntü açılıyor…';
    };
  });
  return () => temizle.forEach((fn) => fn());
}

function muzikAraligi(kutu) {
  const link = kutu.querySelector('[type=url]');
  const baslangic = kutu.querySelector('[type=number]');
  const sonuc = kutu.querySelector('output');
  let id;
  function goster() {
    if (!id) return;
    const bas = Math.max(0, Math.floor(Number(baslangic.value)));
    const zaman = (sn) => Math.floor(sn / 60) + ':' + String(sn % 60).padStart(2, '0');
    if (!Number.isSafeInteger(bas) || bas > 86400) {
      sonuc.textContent = 'Başlangıcı saniye olarak yaz.';
      return;
    }
    const a = document.createElement('a');
    a.href = `https://www.youtube.com/watch?v=${id}&t=${bas}s`;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.textContent = `${zaman(bas)} – ${zaman(bas + 8)} · YouTube’da bu noktadan dinle ↗`;
    sonuc.replaceChildren(a);
  }
  link.oninput = () => {
    id = null;
    sonuc.textContent = '';
    if (!link.value.trim()) return;
    try {
      const url = new URL(link.value.trim());
      const host = url.hostname.replace(/^(www|m|music)\./, '');
      const parca = url.pathname.split('/');
      const aday = host === 'youtu.be' ? parca[1] : host === 'youtube.com' &&
        (parca[1] === 'watch' ? url.searchParams.get('v') : ['shorts', 'embed'].includes(parca[1]) && parca[2]);
      if (!aday || !/^[\w-]{11}$/.test(aday)) throw new Error();
      id = aday;
      const sure = url.searchParams.get('t') || url.searchParams.get('start') || '0';
      const zaman = sure.match(/^(?:(\d+)h)?(?:(\d+)m)?(\d*)s?$/);
      baslangic.value = zaman ? (+zaman[1] || 0) * 3600 + (+zaman[2] || 0) * 60 + Number(zaman[3]) : 0;
      goster();
    } catch {
      sonuc.textContent = 'YouTube’da Paylaş → Bağlantıyı kopyala yolunu dene.';
    }
  };
  baslangic.oninput = goster;
}

// Prova yalnızca seçilen dosyaların geçici adreslerini kullanır.
// Bunların ömrünü dosyalariBagla yönetir.
function provaKur(sahne, soz, bildir) {
  const kutu = sahne.querySelector('.prova');
  const oynat = kutu.querySelector('button');
  const ekran = kutu.querySelector('.firin-video');
  const yazi = ekran.querySelector('span');
  const sayac = kutu.querySelector('progress');
  const secilenler = [...sahne.querySelectorAll('.cekim-resmi')];
  let zamanlayici;
  function dur() {
    cancelAnimationFrame(zamanlayici);
    zamanlayici = null;
    ekran.querySelector('video')?.pause();
    ekran.querySelectorAll('video, img').forEach((el) => el.remove());
    ekran.hidden = true;
    sayac.hidden = true;
    oynat.innerHTML = ikon('oynat') + ' 8 saniye prova yap';
  }
  function hazirla() {
    dur();
    kutu.hidden = !secilenler.every((el) => el.querySelector('img, video'));
  }
  oynat.onclick = () => {
    if (zamanlayici) return dur();
    const kareler = secilenler.map((el) => el.querySelector('img, video'));
    if (kareler.includes(null)) return hazirla();
    const gecis = kareler[0].tagName === 'VIDEO' ? 5000 : 3000;
    const goster = (kaynak) => {
      const medya = kaynak.cloneNode(false);
      medya.controls = false;
      medya.muted = true;
      ekran.querySelector('video')?.pause();
      ekran.replaceChildren(medya, yazi);
      if (medya.tagName === 'VIDEO') {
        medya.play().catch((e) => {
          if (medya.isConnected && e.name !== 'AbortError') {
            dur();
            bildir('Prova açılamadı. Çekim adımında videonu kontrol et.');
          }
        });
      }
    };
    yazi.textContent = soz.value.trim();
    oynat.innerHTML = ikon('dur') + ' Provayı durdur';
    ekran.hidden = false;
    sayac.hidden = false;
    sayac.value = 0;
    goster(kareler[0]);
    kutu.scrollIntoView({ block: 'center' });
    const basla = performance.now();
    let ikinci = false;
    const ilerle = (simdi) => {
      const sure = simdi - basla;
      if (sure >= 8000) return dur();
      if (kareler[1] && !ikinci && sure >= gecis) {
        ikinci = true;
        goster(kareler[1]);
      }
      sayac.value = sure;
      zamanlayici = requestAnimationFrame(ilerle);
    };
    zamanlayici = requestAnimationFrame(ilerle);
  };
  return { hazirla, dur };
}

export function atolyeCiz(sahne, id, bildir, temizlikler) {
  const sablon = sablonlar.find((s) => s.id === id);
  if (!sablon) return galeriyiKur(sahne);
  const bilgiler = kayitliProje();
  const secimler = ['Yalnızca doğal ortam sesi', 'Hafif, sözsüz akustik gitar', 'Canlı, sözsüz ritim', 'Sessiz arka plan'];
  sahne.innerHTML = `<section class="arac-sayfa atolye">
    <a class="geri" href="#/videolar">← Tüm şablonlar</a>
    <h1>${sablon.ad}</h1>
    <div class="adimlar" role="group" aria-label="Hazırlık adımları">
      <button type="button">1. Çekim</button><button type="button">2. Ses</button><button type="button">3. Hazırla</button>
    </div>
    <section class="asama">
      <h2>Ne çekeceksin?</h2>
      ${sablon.cekimler.map(dosyaAlani).join('')}
      ${sablon.konusan ? `<blockquote class="son-soz">“${esc(sablon.soz)}”</blockquote>` : ''}
      <p class="yardim">Dosyan cihazında kalır. Sayfadan ayrılınca önizleme kapanır.</p>
      <details><summary>Telefonla çek</summary><p>${sablon.telefon}</p></details>
      <button class="islem" type="button" data-devam>Konuşmayı hazırla →</button>
    </section>
    <section class="asama" hidden>
      <h2>${sablon.konusan ? 'Kameraya ne söyleyeceksin?' : 'Dış ses ne söylesin?'}</h2>
      <label>Bu cümleyi kendine göre değiştir
        <textarea rows="3" maxlength="180">${esc(sablon.soz)}</textarea>
      </label>
      <div class="ses-satiri">${dinle}<span class="kelimeler" role="status"></span></div>
      <label>Arka planda ne duyulsun?
        <select>${secimler.map((s) => `<option>${s}</option>`).join('')}</select>
      </label>
      <details class="muzik"><summary>YouTube’dan müzik aralığı seç</summary>
        <p class="yardim">8 saniyelik kısmı dinle. Kullanma iznin varsa müziği videona ayrıca ekleyebilirsin.</p>
        <label>YouTube bağlantısı<input type="url" placeholder="https://youtu.be/…"></label>
        <label>Başlangıç (saniye)<input type="number" min="0" step="1" value="0"></label>
        <output aria-live="polite"></output>
      </details>
      <button class="islem" type="button" data-devam>Çekim planımı hazırla →</button>
    </section>
    <section class="asama" hidden>
      <h2>Çekim planın hazır</h2>
      <p class="akis">${sablon.akis}</p>
      <blockquote class="son-soz"></blockquote>
      <div class="prova" hidden>
        <button type="button" class="islem ikincil"></button>
        <div class="firin-video" hidden><span></span></div>
        <progress max="8000" aria-label="Prova süresi" hidden></progress>
        <p class="yardim">Görüntüler sessiz oynar. Süre dolmadan cümleni söylemeyi dene.</p>
      </div>
      <p class="muzik-notu" hidden></p>
      <p class="yardim">${bilgiler.ad ? `Dükkan bilgileri eklendi · ${esc(bilgiler.ad)}` : 'İstersen dükkan bilgilerini 1. bölümden ekleyebilirsin.'}</p>
      <details class="metin-ayrinti"><summary>Gemini’ye göndereceğin metni gör</summary><div class="duz-metin"></div></details>
      <button class="islem" type="button" data-video-ac>Kopyala ve Gemini’yi aç ↗</button>
      <button class="sade" type="button" data-kopyala>Sadece metni kopyala</button>
      <ol class="son-adimlar">
        <li>Gemini’de <b>Menü → Videolar</b> bölümünü aç.</li>
        <li>Gemini’de kendi çekimlerini şu sırayla ekle. <b>${sablon.cekimler.map((c) => c.ad).join(' → ')}</b></li>
        <li>Mesaj alanına basılı tut. <b>Yapıştır</b> ve gönder.</li>
      </ol>
      <a class="ders-link" href="#/bolum/video/b-goruntuyu-gemini-ye-ekle">Telefonda adımları göster</a>
      <details><summary>Video seçeneği yoksa</summary><p>${sablon.telefon}</p></details>
    </section>
  </section>`;

  const soz = sahne.querySelector('textarea');
  const sayac = sahne.querySelector('.kelimeler');
  const muzik = sahne.querySelector('select');
  const metin = sahne.querySelector('.duz-metin');
  const ses = sahne.querySelector('.ses');
  const dugmeler = [...sahne.querySelectorAll('.adimlar button')];
  const asamalar = [...sahne.querySelectorAll('.asama')];
  const prova = provaKur(sahne, soz, bildir);
  const adim = (index) => {
    prova.dur();
    if (index === 2 && !soz.value.trim()) {
      bildir('Önce bir cümle yaz.');
      index = 1;
    }
    if (index === 2) {
      prova.hazirla();
      asamalar[2].querySelector('.son-soz').textContent = `“${soz.value.trim()}”`;
      const aralik = sahne.querySelector('.muzik output a');
      const muzikNotu = sahne.querySelector('.muzik-notu');
      muzikNotu.hidden = !aralik;
      muzikNotu.replaceChildren();
      if (aralik) muzikNotu.append('Müzik notun · ', aralik.cloneNode(true));
      const rol = sablon.konusan ? 'Kameraya bakan usta, kendi kaydındaki gibi konuşsun' : 'Tek bir yetişkin dış ses konuşsun. Görüntüdeki kişileri konuşturma';
      metin.textContent = [
        'Eklediğim çekimlerden Instagram Reels için 8 saniyelik, dikey (9:16) doğal bir video hazırla.',
        bilgiler.ad && `Bağlam: ${bilgiler.ad}. ${bilgiler.is} ${bilgiler.adres || ''}`,
        'Dosya sırası: ' + sablon.cekimler.map((c) => c.ad).join(', ') + '.',
        sablon.akis,
        `${rol}. Türkçe, sakin ve anlaşılır biçimde yalnızca şunu söyle: “${soz.value.trim()}”`,
        `Arka plan: ${muzik.value}. Konuşma net duyulsun.`,
        'Ürünü, tabelayı ve mekanı koru. Yeni kişi, fiyat, logo, altyazı veya ek yazı ekleme.',
      ].filter(Boolean).join('\n');
    }
    window.speechSynthesis?.cancel();
    ses.setAttribute('aria-pressed', 'false');
    dugmeler.forEach((d, i) => d.setAttribute('aria-pressed', String(i === index)));
    asamalar.forEach((el, i) => { el.hidden = i !== index; });
    for (const video of sahne.querySelectorAll('video')) video.pause();
    window.scrollTo(0, 0);
  };
  dugmeler.forEach((d, i) => { d.onclick = () => adim(i); });
  sahne.querySelectorAll('[data-devam]').forEach((d, i) => { d.onclick = () => adim(i + 1); });
  soz.oninput = () => {
    if (sablon.konusan) asamalar[0].querySelector('.son-soz').textContent = `“${soz.value.trim()}”`;
    const n = soz.value.trim().split(/\s+/).filter(Boolean).length;
    sayac.textContent = n > 14 ? `${n} kelime · 8 saniye için biraz kısalt.` : `${n} kelime · 8 saniye`;
  };
  soz.oninput();
  ses.onclick = () => seslendir(ses, soz.value, bildir);
  sahne.querySelector('[data-video-ac]').onclick = async () => {
    metin.parentElement.open = true;
    await kopyalaVeAc(metin.textContent, metin, geminiAdresi(), bildir);
    if (!getSelection()?.toString()) metin.parentElement.open = false;
  };
  sahne.querySelector('[data-kopyala]').onclick = async () => {
    const detay = metin.parentElement;
    detay.open = true;
    if (await panoyaYaz(metin.textContent, metin)) {
      detay.open = false;
      bildir('Yazın kopyalandı. Şimdi Gemini’de aynı çekimleri seç.');
    } else bildir('Seçili metne basılı tutup Kopyala’ya dokun.');
  };
  muzikAraligi(sahne.querySelector('.muzik'));
  temizlikler.push(prova.dur, dosyalariBagla(sahne, sablon), () => window.speechSynthesis?.cancel());
  adim(0);
}

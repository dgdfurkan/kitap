import { esc } from './atolye.js?v=2';

// Alıntıyı yalnızca aynı sayfada ve aynı metin bulunduğunda yeniden vurgula.
// İçeriği bölerek işaretlemek bağlantıların ve sözlük düğmelerinin davranışını korur.
const metinler = '.yaprak > p, .yaprak > ul > li, .yaprak > ol > li, .yaprak blockquote p, .yaprak .ekran__metin, .kisa-ders p, .yaprak > h3';
function vurgula(alan, not) {
  const parcalar = document.createTreeWalker(alan, NodeFilter.SHOW_TEXT);
  const isler = [];
  let konum = 0;
  for (let s; (s = parcalar.nextNode());) {
    const bas = Math.max(0, not.bas - konum);
    const son = Math.min(s.length, not.bas + not.alinti.length - konum);
    if (bas < son) isler.push({ s, bas, son });
    konum += s.length;
  }
  for (const { s, bas, son } of isler) {
    const aralik = document.createRange();
    aralik.setStart(s, bas);
    aralik.setEnd(s, son);
    const isaret = document.createElement('mark');
    isaret.dataset.vurgu = not.id;
    isaret.title = not.metin || 'Not ekle';
    if (not.metin) isaret.className = 'notlu';
    aralik.surroundContents(isaret);
  }
}

export function notlariKur(kok, anahtar, yerel, pencere, bildir, sayfaBul) {
  const liste = yerel(anahtar) || [];
  const menu = document.getElementById('secim');
  const alanlar = [...kok.querySelectorAll(metinler)];
  const konu = new Map(alanlar.map(el => [el, el.closest('.yaprak').dataset.adres]));
  const bloklar = adres => alanlar.filter(el => konu.get(el) === adres);
  const sayfa = not => alanlar.find(el => [...el.querySelectorAll('mark[data-vurgu]')].some(m => m.dataset.vurgu === not.id))?.closest('.yaprak') || sayfaBul(not.adres);
  function boya(not) {
    const adaylar = bloklar(not.adres);
    const uyuyor = (b) => b?.textContent.slice(not.bas, not.bas + not.alinti.length) === not.alinti;
    const alan = uyuyor(adaylar[not.sira]) ? adaylar[not.sira] : adaylar.find(uyuyor);
    if (alan) vurgula(alan, not);
  }
  liste.forEach(boya);

  let secim;
  function sec() {
    menu.hidden = true;
    const secili = getSelection();
    if (!secili?.rangeCount || secili.isCollapsed || document.querySelector('dialog[open]')) return;
    const r = secili.getRangeAt(0);
    const alan = r.startContainer.parentElement?.closest(metinler);
    if (!alan || !alan.contains(r.endContainer) || !r.toString().trim()) return;
    const adres = konu.get(alan);
    if (!adres) return;
    const once = document.createRange();
    once.selectNodeContents(alan);
    once.setEnd(r.startContainer, r.startOffset);
    const bas = once.toString().length;
    const alinti = alan.textContent.substring(bas, bas + r.toString().length);
    const sira = bloklar(adres).indexOf(alan);
    const eski = liste.find((n) => n.adres === adres && n.sira === sira && n.bas < bas + alinti.length && n.bas + n.alinti.length > bas);
    secim = eski || { id: String(Date.now()), adres, sira, bas, alinti, metin: '' };
    menu.querySelector('[data-vurgula]').textContent = eski ? 'Vurguyu kaldır' : 'Vurgula';
    menu.querySelector('[data-not]').textContent = eski?.metin ? 'Notu düzenle' : 'Not ekle';
    menu.hidden = false;
    const rect = r.getBoundingClientRect();
    menu.style.top = Math.max(65, Math.min(innerHeight - 111, rect.bottom + 14)) + 'px';
  }
  document.addEventListener('selectionchange', sec);
  menu.addEventListener('pointerdown', (e) => e.preventDefault());
  document.addEventListener('scroll', () => { menu.hidden = true; }, { passive: true });
  function kaydet(not, sil = false) {
    const i = liste.indexOf(not);
    if (i !== -1) liste.splice(i, 1);
    for (const m of kok.querySelectorAll('mark[data-vurgu]')) {
      if (m.dataset.vurgu === not.id) m.replaceWith(...m.childNodes);
    }
    if (!sil) {
      liste.push(not);
      boya(not);
    }
    yerel(anahtar, liste);
    if (!yerel(anahtar)) bildir('Bu tarayıcı notlarını kaydedemedi.');
  }
  function duzenle(not) {
    const varMi = liste.includes(not);
    const ic = pencere(varMi ? 'Vurgu ve not' : 'Not ekle', `<blockquote>${esc(not.alinti)}</blockquote>
      <form method="dialog"><textarea rows="4" maxlength="1600" placeholder="Notunu buraya yaz" aria-label="Notun" autofocus>${esc(not.metin)}</textarea>
      <div class="not-islem">${varMi ? '<button type="button" data-sil>Vurguyu sil</button>' : ''}
      <button type="submit">Kaydet</button></div></form>`);
    ic.querySelector('form').onsubmit = () => {
      not.metin = ic.querySelector('textarea').value.trim();
      kaydet(not);
    };
    if (varMi) ic.querySelector('[data-sil]').onclick = () => {
      kaydet(not, true);
      ic.closest('dialog').close();
    };
  }
  menu.onclick = (e) => {
    menu.hidden = true;
    getSelection().removeAllRanges();
    if (e.target.hasAttribute('data-not')) duzenle(secim);
    else if (e.target.hasAttribute('data-vurgula')) kaydet(secim, liste.includes(secim));
  };
  kok.addEventListener('click', (e) => {
    const id = e.target.closest('mark[data-vurgu]')?.dataset.vurgu;
    if (id && getSelection().isCollapsed) {
      e.preventDefault();
      duzenle(liste.find((n) => n.id === id));
    }
  });
  return () => {
    const ic = pencere('Notlarım ve vurgularım', `<p>Kitapta bir cümle seçip <b>Vurgula</b> veya <b>Not ekle</b> seçeneğine dokun. Notların bu tarayıcıda saklanır.</p>
      ${liste.map((n, i) => `<section class="alinti"><q>${esc(n.alinti)}</q>
        <p>${esc(n.metin)}</p><div>${sayfa(n) ? `<a href="${esc(sayfa(n).dataset.adres)}">Sayfa ${sayfa(n).dataset.sayfa}</a>` : ''}
        <button type="button" data-duzenle="${i}">Düzenle</button></div></section>`).join('')}`);
    ic.onclick = (e) => {
      const i = e.target.dataset.duzenle;
      if (i === undefined) return;
      ic.closest('dialog').close();
      duzenle(liste[i]);
    };
  };
}

// Sayfa çizilmeden önce yazı boyutunu ve temayı uygular; açılışta göz kırpması olmaz.
(() => {
  const kok = document.documentElement;
  let olcek = '1';
  let tema = 'kagit';
  try {
    olcek = localStorage.getItem('rehber-olcek') || olcek;
    const secim = localStorage.getItem('rehber-tema');
    if (['kagit', 'gece', 'gunduz'].includes(secim)) tema = secim;
  } catch {
    /* localStorage kapalıysa varsayılanlar kalır */
  }
  // Eski sürümden kalan ölçekler en yakın seçeneğe çekilir.
  if (!['0.92', '1', '1.1', '1.2'].includes(olcek)) olcek = Number(olcek) >= 1.15 ? '1.2' : Number(olcek) > 1.02 ? '1.1' : '1';
  kok.style.setProperty('--olcek', olcek);
  kok.dataset.tema = tema;
})();

// Sayfa çizilmeden önce yazı boyutunu ve temayı uygular; açılışta göz kırpması olmaz.
(() => {
  const kok = document.documentElement;
  let olcek = '1';
  let tema = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'gece' : 'gunduz';
  try {
    olcek = localStorage.getItem('rehber-olcek') || olcek;
    tema = localStorage.getItem('rehber-tema') || tema;
  } catch {
    /* localStorage kapalıysa varsayılanlar kalır */
  }
  // Eski sürümden kalan ölçekler en yakın seçeneğe çekilir.
  if (!['0.92', '1', '1.1', '1.2'].includes(olcek)) olcek = Number(olcek) >= 1.15 ? '1.2' : Number(olcek) > 1.02 ? '1.1' : '1';
  kok.style.setProperty('--olcek', olcek);
  kok.dataset.tema = tema;
})();

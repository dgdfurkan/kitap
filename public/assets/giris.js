// Şifreyi göster / gizle: e-postadan bakıp yazan okur ne yazdığını görebilsin.
const dugme = document.querySelector('[data-sifre-goster]');
if (dugme) {
  const alan = document.getElementById(dugme.getAttribute('aria-controls'));
  dugme.addEventListener('click', () => {
    const gizli = alan.type === 'password';
    alan.type = gizli ? 'text' : 'password';
    dugme.textContent = gizli ? 'Gizle' : 'Göster';
    dugme.setAttribute('aria-pressed', String(gizli));
    alan.focus();
  });
}

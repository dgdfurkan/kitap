// Anahtarı URL'den hemen kaldır. Bağlantı kontrolü başarısız olursa şifreyle giriş açık kalır.
const anahtar = location.hash.slice(1);
history.replaceState(null, '', location.pathname);

async function ac() {
  if (!/^[\w-]{43}$/.test(anahtar)) return location.replace('/giris?baglanti=1');
  try {
    const yanit = await fetch('/api/ac', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ anahtar }),
    });
    if (yanit.status === 401) return location.replace('/giris?baglanti=1');
    if (!yanit.ok) throw new Error();
    location.replace((await yanit.json()).adres);
  } catch {
    document.querySelector('h1').textContent = 'Kitabın açılamadı.';
    document.querySelector('p').textContent = 'Bağlantını kontrol edip e-postadaki düğmeyi tekrar dene.';
  }
}
ac();

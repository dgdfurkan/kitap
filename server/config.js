import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

// config.json okunur; canlıya çıkarken gizli değerler ortam değişkeniyle verilir.
export function loadConfig(root) {
  const raw = JSON.parse(fs.readFileSync(path.join(root, 'config.json'), 'utf8'));
  const port = Number(process.env.PORT || raw.port || 3000);
  const siteUrl = String(process.env.SITE_ADRESI || raw.siteAdresi || `http://localhost:${port}`).replace(/\/+$/, '');
  const dataDir = path.join(root, 'data');
  fs.mkdirSync(dataDir, { recursive: true });

  const mail = {
    mode: process.env.POSTA_MODU || raw.posta?.mod || 'test',
    from: raw.posta?.gonderen || 'Rehber <rehber@ornek.com>',
    replyTo: raw.posta?.cevapAdresi || null,
    resendKey: process.env.RESEND_API_KEY || null,
  };
  if (!['test', 'resend'].includes(mail.mode)) throw new Error(`posta.mod "test" ya da "resend" olmalı, "${mail.mode}" geldi.`);
  if (mail.mode === 'resend' && !mail.resendKey) throw new Error('posta.mod "resend" iken RESEND_API_KEY ortam değişkeni gerekli.');

  return {
    root,
    dataDir,
    port,
    siteUrl,
    brand: raw.marka || 'Rehber',
    defaultBook: raw.varsayilanKitap,
    price: raw.satis?.fiyat ?? '',
    testSales: raw.satis?.testModu !== false,
    mail,
    adminKey: process.env.YONETIM_ANAHTARI || readOrCreateAdminKey(dataDir),
    secureCookies: siteUrl.startsWith('https://'),
  };
}

function readOrCreateAdminKey(dir) {
  const file = path.join(dir, 'yonetim-anahtari.txt');
  if (fs.existsSync(file)) return fs.readFileSync(file, 'utf8').trim();
  const key = crypto.randomBytes(12).toString('base64url');
  fs.writeFileSync(file, `${key}\n`, { mode: 0o600 });
  return key;
}

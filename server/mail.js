import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { esc, firstName } from './util.js';

// Satın alma sonrası giden e-posta: giriş linki + şifre.
export function composeAccessMail({ config, reader, password, loginUrl, bookTitle }) {
  const name = firstName(reader.name);
  const subject = 'Rehberin hazır: giriş linkin ve şifren';
  const preheader = 'Aşağıdaki düğmeye bas, şifreni yaz, okumaya başla.';

  const text = [
    `Merhaba ${name},`,
    '',
    `${bookTitle} artık senin. Giriş için iki şey lazım: link ve şifre.`,
    '',
    `Giriş linkin: ${loginUrl}`,
    `Şifren: ${password}`,
    '',
    '1. Linke bas.',
    '2. Açılan sayfada şifreni yaz. Büyük-küçük harf ve tireler önemli değil.',
    '3. Okumaya başla. Bir kere girdiğinde telefonun seni hatırlar.',
    '',
    'Rehber her ay güncellenir. Yeni sürüm geldiğinde aynı link ve aynı şifreyle girersin.',
    'Şifren sana özel, lütfen başkasıyla paylaşma.',
    '',
    'Takıldığın bir yer olursa bu e-postaya cevap yazman yeterli.',
    '',
    config.brand,
  ].join('\n');

  const p = 'margin:0 0 16px;font:16px/1.6 Arial,Helvetica,sans-serif;color:#3D352D;';
  const small = 'margin:0 0 10px;font:14px/1.55 Arial,Helvetica,sans-serif;color:#6B6157;';
  const step = (n, body) => `<tr>
<td width="34" valign="top" style="padding:0 0 12px;"><div style="width:26px;height:26px;border-radius:13px;background:#1F1B16;color:#F4EEE2;font:bold 14px/26px Arial,Helvetica,sans-serif;text-align:center;">${n}</div></td>
<td valign="top" style="padding:3px 0 12px;font:16px/1.45 Arial,Helvetica,sans-serif;color:#3D352D;">${body}</td>
</tr>`;

  const html = `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>${esc(subject)}</title>
</head>
<body style="margin:0;padding:0;background:#F4EEE2;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F4EEE2;">
<tr><td align="center" style="padding:32px 14px 40px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
<tr><td style="padding:0 6px 18px;">
<table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td style="width:34px;height:34px;border-radius:17px;background:#B4351F;color:#FFF4E6;font:bold 17px/34px Georgia,serif;text-align:center;">${esc(config.brand.charAt(0))}</td>
<td style="padding-left:10px;font:bold 18px Georgia,'Times New Roman',serif;color:#1F1B16;">${esc(config.brand)}</td>
</tr></table>
</td></tr>
<tr><td style="background:#FFFCF6;border:1px solid #E3D8C4;border-radius:18px;padding:34px 30px 28px;">
<p style="${p}color:#6B6157;">Merhaba ${esc(name)},</p>
<h1 style="margin:0 0 14px;font:bold 30px/1.15 Georgia,'Times New Roman',serif;color:#1F1B16;">Rehberin hazır. Hemen başlayabilirsin.</h1>
<p style="${p}"><b>${esc(bookTitle)}</b> artık senin. Giriş için iki şey lazım: aşağıdaki düğme ve şifren.</p>

<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:22px 0 8px;">
<tr><td style="background:#F4EEE2;border:2px dashed #B4351F;border-radius:14px;padding:18px 16px;text-align:center;">
<div style="font:bold 12px/1 Arial,Helvetica,sans-serif;letter-spacing:2px;text-transform:uppercase;color:#8E2614;">Şifren</div>
<div style="margin-top:10px;font:bold 28px/1.2 'Courier New',Courier,monospace;color:#1F1B16;letter-spacing:1px;">${esc(password)}</div>
<div style="margin-top:8px;font:13px/1.4 Arial,Helvetica,sans-serif;color:#6B6157;">Büyük-küçük harf ve tireler önemli değil.</div>
</td></tr>
</table>

<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:22px 0 26px;">
<tr><td align="center">
<a href="${esc(loginUrl)}" style="display:inline-block;background:#B4351F;color:#FFFFFF;font:bold 19px/1 Arial,Helvetica,sans-serif;text-decoration:none;padding:19px 38px;border-radius:40px;">Rehberi aç</a>
</td></tr>
</table>

<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 10px;">
${step(1, '<b>Rehberi aç</b> düğmesine bas.')}
${step(2, 'Açılan sayfada şifreni yaz.')}
${step(3, 'Okumaya başla. Bir kere girdiğinde telefonun seni hatırlar.')}
</table>

<p style="${small}">Düğme çalışmazsa bu adresi tarayıcına yapıştır:<br><a href="${esc(loginUrl)}" style="color:#B4351F;word-break:break-all;">${esc(loginUrl)}</a></p>
<hr style="border:0;border-top:1px solid #E3D8C4;margin:22px 0;">
<p style="${small}"><b style="color:#1F1B16;">Rehber her ay güncellenir.</b> Yeni sürüm geldiğinde aynı link ve aynı şifreyle girersin.</p>
<p style="${small}">Şifren sana özel, lütfen başkasıyla paylaşma.</p>
<p style="${small}margin:0;">Takıldığın bir yer olursa bu e-postaya cevap yazman yeterli.</p>
</td></tr>
<tr><td style="padding:20px 10px 0;text-align:center;font:12px/1.6 Arial,Helvetica,sans-serif;color:#8A7E70;">
Bu e-postayı ${esc(config.brand)} üzerinden rehber satın aldığın için aldın.
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;

  return { from: config.mail.from, to: reader.email, toName: reader.name, replyTo: config.mail.replyTo, subject, text, html };
}

// "test" modunda e-postalar data/posta klasörüne yazılır ve /posta sayfasında görünür.
// "resend" modunda Resend API ile gerçekten gönderilir (RESEND_API_KEY gerekir).
export function createMailer(config) {
  const dir = path.join(config.dataDir, 'posta');
  const validId = (id) => /^[a-z0-9]+-[a-f0-9]{6}$/.test(String(id));

  return {
    mode: config.mail.mode,

    async send(mail) {
      const record = { id: `${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`, at: new Date().toISOString(), ...mail };
      if (config.mail.mode === 'resend') {
        await sendWithResend(mail, config.mail.resendKey);
        return { id: record.id };
      }
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, `${record.id}.json`), JSON.stringify(record, null, 2));
      fs.writeFileSync(path.join(dir, `${record.id}.eml`), toEml(record));
      return record;
    },

    list() {
      if (!fs.existsSync(dir)) return [];
      return fs
        .readdirSync(dir)
        .filter((f) => f.endsWith('.json'))
        .map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')))
        .sort((a, b) => b.at.localeCompare(a.at));
    },

    get(id) {
      if (!validId(id)) return null;
      const file = path.join(dir, `${id}.json`);
      return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
    },

    emlPath(id) {
      if (!validId(id)) return null;
      const file = path.join(dir, `${id}.eml`);
      return fs.existsSync(file) ? file : null;
    },
  };
}

async function sendWithResend(mail, key) {
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: mail.from,
      to: [mail.to],
      reply_to: mail.replyTo || undefined,
      subject: mail.subject,
      html: mail.html,
      text: mail.text,
    }),
  });
  if (!response.ok) throw new Error(`E-posta gönderilemedi (Resend ${response.status}): ${await response.text()}`);
}

const encodeWord = (s) => (/^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${Buffer.from(s, 'utf8').toString('base64')}?=`);

function encodeAddress(address, name) {
  const m = String(address).match(/^(.*)<(.+)>\s*$/);
  if (m) return `${encodeWord(m[1].trim())} <${m[2].trim()}>`;
  return name ? `${encodeWord(name)} <${address}>` : address;
}

const base64Lines = (s) => Buffer.from(s, 'utf8').toString('base64').replace(/.{76}/g, '$&\r\n');

// Mail uygulamasında çift tıklayıp açılabilen standart .eml dosyası.
function toEml(m) {
  const boundary = `rehber-${crypto.randomBytes(8).toString('hex')}`;
  return [
    `From: ${encodeAddress(m.from)}`,
    `To: ${encodeAddress(m.to, m.toName)}`,
    m.replyTo ? `Reply-To: ${m.replyTo}` : null,
    `Subject: ${encodeWord(m.subject)}`,
    `Date: ${new Date(m.at).toUTCString()}`,
    `Message-ID: <${m.id}@rehber.local>`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    '',
    `--${boundary}`,
    'Content-Type: text/plain; charset=utf-8',
    'Content-Transfer-Encoding: base64',
    '',
    base64Lines(m.text),
    `--${boundary}`,
    'Content-Type: text/html; charset=utf-8',
    'Content-Transfer-Encoding: base64',
    '',
    base64Lines(m.html),
    `--${boundary}--`,
    '',
  ]
    .filter((line) => line !== null)
    .join('\r\n');
}

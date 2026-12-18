import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { esc, firstName } from './util.js';

// Şifre yalnızca bağlantı kullanıldıktan sonra başka cihazdan giriş yapmak için gerekli.
export function composeAccessMail({ config, reader, password, loginUrl, bookTitle }) {
  const name = firstName(reader.name);
  const subject = `Kitabın hazır | ${bookTitle}`;
  const home = `${config.siteUrl}/giris`;
  const help = 'Bu bağlantı 24 saat boyunca bir kez kullanılabilir. E-postayı başkalarıyla paylaşma.';
  const backup = 'Başka bir cihazdan okumak istersen veya bağlantının süresi dolarsa e-posta adresin ve aşağıdaki şifreyle giriş yap.';
  const text = [
    `Merhaba ${name},`, `${bookTitle} kitaplığına eklendi.`,
    `Kitabımı aç\n${loginUrl}`, help, backup, home, password, 'Keyifli okumalar.',
  ].join('\n\n');
  const html = `<!doctype html>
<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="background:#f5f1e8;color:#25251e;margin:0;padding:28px 12px;font:17px/1.55 Arial,sans-serif">
<div style="max-width:480px;margin:auto;background:#fffdf7;padding:32px 24px;border-top:5px solid #bc4927">
<p style="color:#974329;font-size:14px">${esc(config.brand)}</p>
<h1 style="font:700 34px/1.17 Georgia,serif">Kitabın hazır.</h1>
<p>Merhaba ${esc(name)},</p>
<p><b>${esc(bookTitle)}</b> kitaplığına eklendi. Kapağa dokun. Sayfayı çevirmek için parmağını sola sürükle veya sağ oka dokun.</p>
<p style="margin:28px 0"><a href="${esc(loginUrl)}" style="display:inline-block;padding:14px 28px;background:#154644;color:#fff;text-decoration:none;font-weight:bold;border-radius:8px">Kitabımı aç</a></p>
<p style="font-size:15px;color:#565349">${help}</p>
<p style="border-top:1px solid #decdb5;padding-top:20px;font-size:15px">${backup}</p>
<p style="font:700 18px monospace">${esc(password)}</p>
<a href="${esc(home)}" style="color:#154644">Şifreyle giriş yap</a>
</div></body></html>`;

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

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadConfig } from './config.js';
import { createStore } from './store.js';
import { createLibrary, bookForReader } from './book.js';
import { composeAccessMail, createMailer } from './mail.js';
import * as auth from './auth.js';
import * as pages from './pages.js';
import { isEmail, normalizeEmail } from './util.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const config = loadConfig(ROOT);
const store = createStore(config.dataDir);
const library = createLibrary(path.join(ROOT, 'kitaplar'));
const mailer = createMailer(config);

const SESSION_DAYS = 180;
const ipLimiter = auth.createLimiter({ max: 20, windowMs: 15 * 60 * 1000 });
const accountLimiter = auth.createLimiter({ max: 8, windowMs: 15 * 60 * 1000 });
const recentOrders = new Map();
const adminSessions = new Map();

const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' blob: data:",
  "media-src 'self' blob:",
  "frame-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join('; ');

const BASE_HEADERS = {
  'Content-Security-Policy': CSP,
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'same-origin',
};

const MIME = {
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.vtt': 'text/vtt; charset=utf-8',
  '.webm': 'video/webm',
  '.webmanifest': 'application/manifest+json',
  '.woff2': 'font/woff2',
};

class HttpError extends Error {
  constructor(status, message = '') {
    super(message);
    this.status = status;
  }
}

// ---------------------------------------------------------------- yardımcılar

function send(res, status, body, type = 'text/html; charset=utf-8', headers = {}) {
  res.writeHead(status, { 'Content-Type': type, ...BASE_HEADERS, ...headers });
  res.end(body);
}

const html = (res, status, body, headers = {}) => send(res, status, body, 'text/html; charset=utf-8', { 'Cache-Control': 'no-store', ...headers });
const json = (res, status, data) => send(res, status, JSON.stringify(data), 'application/json; charset=utf-8', { 'Cache-Control': 'no-store' });

function redirect(res, location, headers = {}) {
  res.writeHead(303, { Location: location, 'Cache-Control': 'no-store', ...headers });
  res.end();
}

function parseCookies(req) {
  const out = {};
  for (const part of String(req.headers.cookie || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

function cookie(name, value, { maxAge, path: cookiePath = '/' } = {}) {
  const parts = [`${name}=${encodeURIComponent(value)}`, `Path=${cookiePath}`, 'HttpOnly', 'SameSite=Lax'];
  if (config.secureCookies) parts.push('Secure');
  if (maxAge !== undefined) parts.push(`Max-Age=${maxAge}`);
  return parts.join('; ');
}

async function readBody(req, limit = 32 * 1024) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw new HttpError(413, 'İstek çok büyük.');
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  if (String(req.headers['content-type']).includes('application/json')) {
    try {
      return raw ? JSON.parse(raw) : {};
    } catch {
      throw new HttpError(400, 'Geçersiz JSON.');
    }
  }
  return Object.fromEntries(new URLSearchParams(raw));
}

const clientIp = (req) => req.socket.remoteAddress || 'bilinmiyor';
const isLoopback = (req) => ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);

// Başka siteden gönderilen formları reddet.
function sameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin || origin === 'null') return !origin;
  try {
    return new URL(origin).host === req.headers.host;
  } catch {
    return false;
  }
}

function sendFile(req, res, file, headers = {}) {
  let stat;
  try {
    stat = fs.statSync(file);
  } catch {
    throw new HttpError(404);
  }
  if (!stat.isFile()) throw new HttpError(404);
  const type = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
  const etag = `W/"${stat.size.toString(16)}-${Math.floor(stat.mtimeMs).toString(16)}"`;
  const base = { 'Content-Type': type, 'Accept-Ranges': 'bytes', ETag: etag, 'X-Content-Type-Options': 'nosniff', ...headers };

  if (req.headers['if-none-match'] === etag && !req.headers.range) {
    res.writeHead(304, base);
    return res.end();
  }

  // Safari ve iPhone, videoyu parça parça (Range) ister; bu olmadan video oynamaz.
  const range = req.headers.range;
  if (range) {
    const m = /^bytes=(\d*)-(\d*)$/.exec(range);
    let start;
    let end;
    if (m && (m[1] || m[2])) {
      if (m[1] === '') {
        start = Math.max(0, stat.size - Number(m[2]));
        end = stat.size - 1;
      } else {
        start = Number(m[1]);
        end = m[2] === '' ? stat.size - 1 : Math.min(Number(m[2]), stat.size - 1);
      }
    }
    if (start === undefined || start > end || start >= stat.size) {
      res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` });
      return res.end();
    }
    res.writeHead(206, { ...base, 'Content-Range': `bytes ${start}-${end}/${stat.size}`, 'Content-Length': end - start + 1 });
    if (req.method === 'HEAD') return res.end();
    return fs.createReadStream(file, { start, end }).pipe(res);
  }

  res.writeHead(200, { ...base, 'Content-Length': stat.size });
  if (req.method === 'HEAD') return res.end();
  return fs.createReadStream(file).pipe(res);
}

function insidePublic(rel) {
  const file = path.join(PUBLIC_DIR, rel);
  return file.startsWith(PUBLIC_DIR + path.sep) ? file : null;
}

// ---------------------------------------------------------------- oturum ve okur

function currentSession(req) {
  const token = parseCookies(req).oturum;
  if (!token) return null;
  const key = auth.hashToken(token);
  const session = store.data.sessions[key];
  if (!session) return null;
  if (session.expiresAt < Date.now()) {
    delete store.data.sessions[key];
    store.save();
    return null;
  }
  const reader = store.data.readers.find((r) => r.id === session.readerId);
  if (!reader) return null;
  if (Date.now() - (session.seenAt || 0) > 10 * 60 * 1000) {
    session.seenAt = Date.now();
    store.save();
  }
  return { key, session, reader };
}

function startSession(req, reader) {
  const token = auth.newToken();
  store.data.sessions[auth.hashToken(token)] = {
    readerId: reader.id,
    createdAt: Date.now(),
    seenAt: Date.now(),
    expiresAt: Date.now() + SESSION_DAYS * 864e5,
    // İkinci aşamada cihaz sınırı için kullanılacak; şimdilik sadece kayıt.
    userAgent: String(req.headers['user-agent'] || '').slice(0, 200),
  };
  reader.lastLoginAt = Date.now();
  store.save();
  return cookie('oturum', token, { maxAge: SESSION_DAYS * 86400 });
}

const findReaderByEmail = (email) => store.data.readers.find((r) => r.email === email);

function upsertReader({ name, email, source }) {
  let reader = findReaderByEmail(email);
  if (!reader) {
    reader = { id: auth.newToken(9), name, email, books: [config.defaultBook], createdAt: Date.now(), source };
    store.data.readers.push(reader);
  } else {
    reader.name = name || reader.name;
    if (!reader.books.includes(config.defaultBook)) reader.books.push(config.defaultBook);
  }
  return reader;
}

// Tek kullanımlık bağlantının kendisi yalnız alıcıya giden e-postada yer alır.
async function issueAccess(reader) {
  const password = auth.generatePassword();
  reader.passwordHash = await auth.hashPassword(password);
  delete reader.loginKey;
  const access = auth.newToken();
  const book = library.load(config.defaultBook);
  reader.access = { digest: auth.hashToken(access), until: Date.now() + 864e5, bookId: book.id };
  for (const [key, s] of Object.entries(store.data.sessions)) if (s.readerId === reader.id) delete store.data.sessions[key];
  store.save();

  const mail = composeAccessMail({
    config,
    reader,
    password,
    loginUrl: `${config.siteUrl}/ac#${access}`,
    bookTitle: book?.title || config.brand,
  });
  return mailer.send(mail);
}

function progressFor(readerId, book) {
  const perReader = (store.data.progress[readerId] ??= {});
  return (perReader[book.id] ??= {
    gorevler: {},
    anketler: {},
    acilan: {},
    okunan: {},
    son: null,
    ilkSurum: book.current.no,
    surumGoruldu: null,
  });
}

function bookForRequest(reader, id) {
  if (!reader.books.includes(id)) throw new HttpError(403, 'Bu rehbere erişimin yok.');
  const book = library.load(id);
  if (!book) throw new HttpError(404);
  return book;
}

function isAdmin(req) {
  const token = parseCookies(req).yonetim;
  const expires = token && adminSessions.get(auth.hashToken(token));
  return Boolean(expires && expires > Date.now());
}

function pollStats(book) {
  const stats = [...book.polls].map(([id, poll]) => ({ id, question: poll.question, options: poll.options.map((label) => ({ label, count: 0 })), total: 0 }));
  for (const perReader of Object.values(store.data.progress)) {
    const answers = perReader[book.id]?.anketler || {};
    for (const s of stats) {
      const choice = answers[s.id];
      if (Number.isInteger(choice) && s.options[choice]) {
        s.options[choice].count += 1;
        s.total += 1;
      }
    }
  }
  return stats;
}

// ---------------------------------------------------------------- yönlendirme

async function handle(req, res) {
  const url = new URL(req.url, 'http://yerel');
  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    throw new HttpError(400);
  }
  const method = req.method === 'HEAD' ? 'GET' : req.method;
  if (method === 'POST' && !sameOrigin(req)) throw new HttpError(403, 'Bu istek başka bir siteden geldi.');

  // Statik dosyalar
  if (method === 'GET' && pathname.startsWith('/assets/')) {
    const file = insidePublic(pathname.slice(1));
    if (!file) throw new HttpError(404);
    return sendFile(req, res, file, { 'Cache-Control': 'no-cache' });
  }
  if (method === 'GET' && ['/favicon.svg', '/apple-touch-icon.png', '/manifest.webmanifest', '/icon-192.png', '/icon-512.png'].includes(pathname)) {
    return sendFile(req, res, insidePublic(pathname.slice(1)), { 'Cache-Control': 'public, max-age=86400' });
  }

  // Satış sayfası
  if (method === 'GET' && pathname === '/') {
    return html(res, 200, pages.landing({ config, book: library.load(config.defaultBook) }));
  }

  // Satın alma (ilk aşamada sadece deneme modu)
  if (pathname === '/satin-al') {
    const book = library.load(config.defaultBook);
    if (!config.testSales) return html(res, 200, pages.salesClosed({ config }));
    if (method === 'GET') return html(res, 200, pages.checkout({ config, book }));
    if (method === 'POST') {
      const body = await readBody(req);
      const values = { ad: String(body.ad || '').trim().replace(/\s+/g, ' ').slice(0, 80), eposta: normalizeEmail(body.eposta) };
      const errors = {};
      if (values.ad.length < 2) errors.ad = 'Adını yaz, e-postada sana adınla hitap edeceğiz.';
      if (!isEmail(values.eposta)) errors.eposta = 'Bu e-posta adresi eksik ya da hatalı görünüyor.';
      if (Object.keys(errors).length) return html(res, 400, pages.checkout({ config, book, values, errors }));

      const reader = upsertReader({ name: values.ad, email: values.eposta, source: 'deneme-satis' });
      const mail = await issueAccess(reader);
      const orderId = auth.newToken(9);
      recentOrders.set(orderId, { name: reader.name, email: reader.email, mailId: mail.id, at: Date.now() });
      for (const [id, o] of recentOrders) if (Date.now() - o.at > 3600e3) recentOrders.delete(id);
      return redirect(res, `/tesekkurler?s=${orderId}`);
    }
  }

  if (method === 'GET' && pathname === '/tesekkurler') {
    return html(res, 200, pages.thanks({ config, order: recentOrders.get(url.searchParams.get('s')) }));
  }

  // GET yalnızca kabuğu verir. Posta önizlemesi bağlantıyı tüketmez.
  if (method === 'GET' && pathname === '/ac') return html(res, 200, pages.openBook());
  if (method === 'POST' && pathname === '/api/ac') {
    const ip = clientIp(req);
    if (ipLimiter.blocked(ip)) return json(res, 429, { hata: 'Biraz bekleyip tekrar dene.' });
    if (!req.headers['content-type']?.startsWith('application/json')) throw new HttpError(400);
    const body = await readBody(req, 512);
    const digest = auth.hashToken(body?.anahtar);
    const reader = store.data.readers.find((r) => r.access?.digest === digest);
    if (!reader || reader.access.until <= Date.now()) {
      ipLimiter.fail(ip);
      return json(res, 401, { hata: 'Bu bağlantı kullanılmış veya süresi dolmuş.' });
    }
    const book = bookForRequest(reader, reader.access.bookId);
    delete reader.access;
    res.setHeader('Set-Cookie', startSession(req, reader));
    return json(res, 200, { adres: `/oku/${book.id}#/kapak` });
  }

  // Giriş / çıkış
  if (pathname === '/giris') {
    if (method === 'GET') {
      if (currentSession(req)) return redirect(res, '/oku');
      const k = url.searchParams.get('k');
      const reader = k ? store.data.readers.find((r) => r.loginKey === k) : null;
      const notice = url.searchParams.has('cikis')
        ? 'Çıkış yaptın. Tekrar görüşmek üzere.'
        : k && !reader
          ? 'Bu giriş linki artık geçerli değil. E-posta adresin ve en son gelen şifrenle giriş yap.'
          : url.searchParams.has('baglanti')
            ? 'Bu bağlantı daha önce kullanılmış veya süresi dolmuş. E-postandaki şifreyle kitabını açabilirsin.'
            : '';
      return html(res, 200, pages.login({ config, reader, k: reader ? k : '', notice }));
    }
    if (method === 'POST') {
      const body = await readBody(req);
      const ip = clientIp(req);
      if (ipLimiter.blocked(ip)) return html(res, 429, pages.tooManyAttempts({ config }));

      const viaLink = typeof body.k === 'string' && body.k.length > 0;
      const reader = viaLink ? store.data.readers.find((r) => r.loginKey === body.k) : findReaderByEmail(normalizeEmail(body.eposta));
      if (reader && accountLimiter.blocked(reader.id)) return html(res, 429, pages.tooManyAttempts({ config }));

      const ok = await auth.verifyPassword(body.sifre, reader?.passwordHash);
      if (!ok) {
        ipLimiter.fail(ip);
        if (reader) accountLimiter.fail(reader.id);
        const error = viaLink && reader ? 'Şifre tutmadı. E-postadaki şifreye tekrar bak.' : 'E-posta ya da şifre tutmadı. Tekrar dene.';
        return html(res, 401, pages.login({ config, reader: viaLink ? reader : null, k: viaLink && reader ? body.k : '', email: body.eposta || '', error }));
      }
      accountLimiter.reset(reader.id);
      return redirect(res, '/oku', { 'Set-Cookie': startSession(req, reader) });
    }
  }

  if (method === 'POST' && pathname === '/cikis') {
    const current = currentSession(req);
    if (current) {
      delete store.data.sessions[current.key];
      store.save();
    }
    return redirect(res, '/giris?cikis=1', { 'Set-Cookie': cookie('oturum', '', { maxAge: 0 }) });
  }

  // Okuyucu
  if (method === 'GET' && (pathname === '/oku' || pathname.startsWith('/oku/'))) {
    const current = currentSession(req);
    if (!current) return redirect(res, '/giris');
    const id = pathname.split('/')[2];
    if (!id) return redirect(res, `/oku/${current.reader.books[0]}`);
    const book = bookForRequest(current.reader, id);
    const shelf = current.reader.books.map((id) => library.load(id)).filter(Boolean)
      .map(({ id, title }) => ({ id, baslik: title, yer: store.data.progress[current.reader.id]?.[id]?.yer }));
    return html(res, 200, pages.reader({ reader: current.reader, book, shelf }));
  }

  // API
  const apiMatch = pathname.match(/^\/api\/(kitap|ilerleme)\/([a-z0-9-]+)$/);
  if (apiMatch) {
    const current = currentSession(req);
    if (!current) return json(res, 401, { hata: 'Giriş gerekli.' });
    const book = bookForRequest(current.reader, apiMatch[2]);

    if (apiMatch[1] === 'kitap' && method === 'GET') return json(res, 200, bookForReader(book));

    if (apiMatch[1] === 'ilerleme') {
      const progress = progressFor(current.reader.id, book);
      if (method === 'GET') return json(res, 200, progress);
      if (method === 'POST') {
        const patch = await readBody(req);
        if (patch.gorev && book.taskIds.has(patch.gorev.id)) {
          if (patch.gorev.deger) progress.gorevler[patch.gorev.id] = Date.now();
          else delete progress.gorevler[patch.gorev.id];
        }
        if (patch.anket && book.polls.has(patch.anket.id)) {
          const choice = Number(patch.anket.secim);
          if (Number.isInteger(choice) && choice >= 0 && choice < book.polls.get(patch.anket.id).options.length) progress.anketler[patch.anket.id] = choice;
        }
        if (book.chapterSlugs.has(patch.acildi)) {
          progress.acilan[patch.acildi] ??= Date.now();
          progress.son = patch.acildi;
        }
        if (book.chapterSlugs.has(patch.okundu)) progress.okunan[patch.okundu] ??= Date.now();
        if (patch.yer) {
          const { adres, sayfa, toplam, oran } = patch.yer;
          if (typeof adres === 'string' && /^#\/(?:kapak|on-soz|icindekiler|son|bolum\/[\w-]+\/[\w-]+)(?:~\d{1,4})?$/.test(adres)
            && Number.isInteger(sayfa) && Number.isInteger(toplam) && sayfa >= 0 && sayfa <= toplam && toplam <= 10000
            && Number.isFinite(oran) && oran >= 0 && oran <= 1) {
            progress.yer = { adres, sayfa, toplam, oran, zaman: Date.now() };
          }
        }
        if (patch.surumGoruldu === book.current.no) progress.surumGoruldu = book.current.no;
        store.save();
        return json(res, 200, progress);
      }
    }
  }

  // Korumalı medya: sadece giriş yapmış ve bu kitaba erişimi olan okur görür.
  const mediaMatch = pathname.match(/^\/medya\/([a-z0-9-]+)\/([A-Za-z0-9][A-Za-z0-9._-]*)$/);
  if (mediaMatch && method === 'GET') {
    const current = currentSession(req);
    if (!current) throw new HttpError(401);
    const book = bookForRequest(current.reader, mediaMatch[1]);
    return sendFile(req, res, path.join(book.mediaDir, mediaMatch[2]), { 'Cache-Control': 'private, no-cache' });
  }

  // Test posta kutusu: sadece deneme modunda ve bu bilgisayardan.
  if (pathname === '/posta' || pathname.startsWith('/posta/')) {
    if (config.mail.mode !== 'test' || !isLoopback(req)) throw new HttpError(404);
    if (method === 'GET' && pathname === '/posta') {
      const mails = mailer.list();
      const selected = mailer.get(url.searchParams.get('m')) || null;
      return html(res, 200, pages.inbox({ config, mails, selected }));
    }
    const bodyMatch = pathname.match(/^\/posta\/([a-z0-9-]+)\/govde$/);
    if (method === 'GET' && bodyMatch) {
      const mail = mailer.get(bodyMatch[1]);
      if (!mail) throw new HttpError(404);
      return send(res, 200, pages.mailBodyForInbox(mail), 'text/html; charset=utf-8', {
        'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data: https:; frame-ancestors 'self'",
        'Cache-Control': 'no-store',
      });
    }
    const emlMatch = pathname.match(/^\/posta\/([a-z0-9-]+)\.eml$/);
    if (method === 'GET' && emlMatch) {
      const file = mailer.emlPath(emlMatch[1]);
      if (!file) throw new HttpError(404);
      res.writeHead(200, { 'Content-Type': 'message/rfc822', 'Content-Disposition': `attachment; filename="rehber-${emlMatch[1]}.eml"`, ...BASE_HEADERS });
      return fs.createReadStream(file).pipe(res);
    }
  }

  // Yönetim
  if (pathname === '/yonetim' && method === 'GET') {
    if (!isAdmin(req)) return html(res, 200, pages.adminLogin({ config }));
    const book = library.load(config.defaultBook);
    const readers = store.data.readers.map((r) => ({
      ...r,
      sessions: Object.values(store.data.sessions).filter((s) => s.readerId === r.id && s.expiresAt > Date.now()).length,
      done: Object.keys(store.data.progress[r.id]?.[book.id]?.gorevler || {}).filter((id) => book.taskIds.has(id)).length,
    }));
    readers.sort((a, b) => b.createdAt - a.createdAt);
    return html(res, 200, pages.admin({ config, readers, book, pollStats: pollStats(book), message: url.searchParams.get('mesaj') || '' }));
  }
  if (pathname === '/yonetim/giris' && method === 'POST') {
    const body = await readBody(req);
    const ip = `yonetim:${clientIp(req)}`;
    if (ipLimiter.blocked(ip)) return html(res, 429, pages.tooManyAttempts({ config }));
    if (!auth.safeEqual(String(body.anahtar || ''), config.adminKey)) {
      ipLimiter.fail(ip);
      return html(res, 401, pages.adminLogin({ config, error: 'Anahtar tutmadı.' }));
    }
    const token = auth.newToken();
    adminSessions.set(auth.hashToken(token), Date.now() + 12 * 3600e3);
    return redirect(res, '/yonetim', { 'Set-Cookie': cookie('yonetim', token, { maxAge: 12 * 3600, path: '/yonetim' }) });
  }
  if (pathname.startsWith('/yonetim/okur') && method === 'POST') {
    if (!isAdmin(req)) throw new HttpError(403);
    const body = await readBody(req);
    if (pathname === '/yonetim/okur') {
      const name = String(body.ad || '').trim().replace(/\s+/g, ' ').slice(0, 80);
      const email = normalizeEmail(body.eposta);
      if (name.length < 2 || !isEmail(email)) return redirect(res, `/yonetim?mesaj=${encodeURIComponent('Ad ya da e-posta hatalı.')}`);
      await issueAccess(upsertReader({ name, email, source: 'yonetim' }));
      return redirect(res, `/yonetim?mesaj=${encodeURIComponent('Okur eklendi, giriş e-postası gönderildi.')}`);
    }
    const resend = pathname.match(/^\/yonetim\/okur\/([A-Za-z0-9_-]+)\/yeni-sifre$/);
    const reader = resend && store.data.readers.find((r) => r.id === resend[1]);
    if (!reader) throw new HttpError(404);
    await issueAccess(reader);
    return redirect(res, `/yonetim?mesaj=${encodeURIComponent('Yeni şifre gönderildi, eski oturumlar kapatıldı.')}`);
  }

  throw new HttpError(404);
}

const ERROR_TEXT = {
  400: ['İstek anlaşılamadı', 'Sayfayı yenileyip tekrar dene.'],
  401: ['Giriş gerekli', 'Bu sayfayı görmek için giriş yapmalısın.'],
  403: ['Erişim yok', 'Bu sayfaya erişimin yok.'],
  404: ['Sayfa bulunamadı', 'Aradığın sayfa burada değil.'],
  413: ['İstek çok büyük', 'Gönderdiğin bilgi beklenenden büyük.'],
  500: ['Bir şeyler ters gitti', 'Biz bakıyoruz. Birkaç dakika sonra tekrar dene.'],
};

const server = http.createServer(async (req, res) => {
  try {
    await handle(req, res);
  } catch (err) {
    const status = err instanceof HttpError ? err.status : 500;
    if (status === 500) console.error(err);
    if (res.headersSent) return res.end();
    const [title, text] = ERROR_TEXT[status] || ERROR_TEXT[500];
    const message = (err instanceof HttpError && err.message) || text;
    if (req.url.startsWith('/api/')) return json(res, status, { hata: message });
    html(res, status, pages.errorPage({ config, status, title, text: message }));
  }
});

server.listen(config.port, () => {
  const book = library.load(config.defaultBook);
  console.log(`\n  ${config.brand} hazır: ${config.siteUrl}`);
  console.log(`  Kitap: ${book.title} (${book.current.ad}, ${book.chapters.length} bölüm, ${book.taskIds.size} görev)`);
  console.log(`  Posta modu: ${config.mail.mode}${config.mail.mode === 'test' ? ` → ${config.siteUrl}/posta` : ''}`);
  console.log(`  Yönetim: ${config.siteUrl}/yonetim (anahtar: data/yonetim-anahtari.txt)\n`);
});

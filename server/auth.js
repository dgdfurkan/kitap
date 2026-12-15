import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { WORDS } from './words.js';

const scrypt = promisify(crypto.scrypt);

// "kiraz-4827-defne" biçiminde, telefondan kolay yazılan şifre.
export function generatePassword() {
  const pick = () => WORDS[crypto.randomInt(WORDS.length)];
  const first = pick();
  let last = pick();
  while (last === first) last = pick();
  return `${first}-${crypto.randomInt(1000, 10000)}-${last}`;
}

// Büyük/küçük harf, Türkçe İ/ı, boşluk ve tire farkı yok sayılır: "Kiraz 4827 Defne" de kabul edilir.
export function normalizePassword(input) {
  return String(input ?? '')
    .replace(/[İIı]/g, 'i')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]/g, '');
}

export async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = await scrypt(normalizePassword(password), salt, 32);
  return `scrypt$${salt.toString('base64url')}$${hash.toString('base64url')}`;
}

export async function verifyPassword(password, stored) {
  const [scheme, salt, hash] = String(stored ?? '').split('$');
  if (scheme !== 'scrypt' || !salt || !hash) {
    // Olmayan okur için de aynı süre harcansın; yanıt süresinden e-posta tahmini yapılamasın.
    await scrypt('x', 'yok-yok-yok-yok', 32);
    return false;
  }
  const expected = Buffer.from(hash, 'base64url');
  const actual = await scrypt(normalizePassword(password), Buffer.from(salt, 'base64url'), expected.length);
  return crypto.timingSafeEqual(expected, actual);
}

export const newToken = (bytes = 32) => crypto.randomBytes(bytes).toString('base64url');

export const hashToken = (token) => crypto.createHash('sha256').update(String(token)).digest('base64url');

export const safeEqual = (a, b) => crypto.timingSafeEqual(Buffer.from(hashToken(a)), Buffer.from(hashToken(b)));

// Kaba kuvvet denemelerine karşı basit sınır: pencere içinde en fazla `max` hatalı deneme.
export function createLimiter({ max, windowMs }) {
  const hits = new Map();
  const live = (key) => {
    const hit = hits.get(key);
    if (hit && Date.now() - hit.start > windowMs) {
      hits.delete(key);
      return null;
    }
    return hit;
  };
  setInterval(() => {
    for (const key of hits.keys()) live(key);
  }, windowMs).unref();

  return {
    blocked: (key) => (live(key)?.count ?? 0) >= max,
    fail(key) {
      const hit = live(key);
      if (hit) hit.count += 1;
      else hits.set(key, { start: Date.now(), count: 1 });
    },
    reset: (key) => hits.delete(key),
  };
}

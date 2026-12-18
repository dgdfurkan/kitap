// Okuyucunun simgeleri ve konuya özel, ölçeklenebilir çizimleri.
const yollar = {
  kitaplik: 'M3 3h4v18H3zM10 3h3v18h-3zM15 5l3-1 4 16-3 1z',
  ayrac: 'M5 3h14v18l-7-4-7 4z',
  paylas: 'M5 10H3v11h18V10h-2M12 15V2m-4 4 4-4 4 4',
  ara: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0M16 16l5 5',
  yol: 'M5 6h.01M19 18h.01M8 6h8a3 3 0 0 1 0 6H8a3 3 0 0 0 0 6h8 M8 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM22 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  sag: 'm9 5 7 7-7 7',
  sol: 'm15 5-7 7 7 7',
  ok: 'M4 12h16m-7-7 7 7-7 7',
  geri: 'M20 12H4m7 7-7-7 7-7',
  alt: 'm5 9 7 7 7-7',
  dis: 'M7 17 18 6M6 6h12v12',
  liste: 'M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1',
  gece: 'M20.5 14a9 9 0 1 1-10.6-10.6A7.5 7.5 0 0 0 20.5 14Z',
  gunduz: 'M16.5 12a4.5 4.5 0 1 1-9 0 4.5 4.5 0 1 1 9 0ZM12 1.5v2M19.5 4.5l-1.4 1.4M22.5 12h-2M19.5 19.5l-1.4-1.4M12 22.5v-2M4.5 19.5l1.4-1.4M1.5 12h2M4.5 4.5l1.4 1.4',
  dukkan: 'M4 10v10h16V10M2 8l3-5h14l3 5v1a3.33 3.33 0 0 1-6.67 0 3.33 3.33 0 0 1-6.66 0A3.33 3.33 0 0 1 2 9zM10 20v-5h4v5',
  defter: 'M6 3h13a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM3 7h4M3 12h4M3 17h4M10 12l2 2 4-5',
  kalem: 'm4 16 12-12a2.7 2.7 0 0 1 4 4L8 20l-5 1zM14 6l4 4',
  profil: 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM6 20a6 6 0 0 1 12 0',
  video: 'M3 10h18v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 10 2 6l18-4 1 4zM7 5l4 3M14 4l4 2.5M10 14l4 1.5-4 2z',
  yazilar: 'M3 6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3h-8l-6 3v-4a3 3 0 0 1-1-2zM8 9h8M8 13h5',
  kitap: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  kopya: 'M8 10a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2zM15 5V3H5a2 2 0 0 0-2 2v10h2',
  dinle: 'M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14',
  tik: 'm5 12 4.5 4.5L19 7',
  dur: 'M6 5h4v14H6zM14 5h4v14h-4z',
  oynat: 'm7 4 12 8-12 8z',
  gorsel: 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM3 18l5-5 3 3 5-6 5 5M10 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z',
  kamera: 'M4 6h4l2-3h4l2 3h4a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2ZM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  kisi: 'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21a8 7 0 0 1 16 0',
};

export function ikon(ad) {
  return `<svg class="ikon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${yollar[ad]}"/></svg>`;
}

// El çizimi etiketler. Kalın beyaz kenar hem açık hem koyu yüzeyde kalır.
const resimler = {
  baslarken: `<g transform="rotate(-7 42 42)"><path d="M5 19h74v51H5z" fill="#72a2fa"/>
    <path d="M9 16q17-5 33 4v47q-14-9-33-4zm33 4q15-9 33-4v47q-17-5-33 4z" fill="#fff"/>
    <path d="M18 29q9-1 16 2M18 39q9-1 16 2M18 49q9-1 14 2M50 49q6-3 15-2" stroke="#6a92d3"/>
    <path d="M54 16q4-2 11-2v24l-5-4-6 5z" fill="#ff956c"/></g>`,
  harita: `<g transform="rotate(-9 43 42)">
    <path d="M9 25l22-7 21 7 22-7v46l-22 7-21-7-22 7z" fill="#b9e8d9"/>
    <path d="M31 18v46l21 7V25z" fill="#f5ffff"/><path d="M13 50l16-6 20 9 21-7M31 36l18 6" stroke="#77c3b5" stroke-width="4"/>
    <path d="M18 61q8-21 20-9t24-14" stroke="#2558d4" fill="none" stroke-dasharray="3 5" stroke-width="3"/>
    <path d="M61 45C57 40 46 30 46 21a15 15 0 0 1 30 0q0 11-15 24z" fill="#ff8965"/><circle cx="61" cy="21" r="5.5" fill="white"/></g>`,
  'yapay-zeka': `<path d="M16 28h52v43H16z" fill="#fff2d9"/><path d="M24 43h18v17H24z" fill="#a6d4ff"/><path d="M50 42h12v29H50z" fill="#95c2ff"/>
    <path d="M20 14h44l9 13v5q-7 12-16 0-7 11-15 0-8 11-15 0-8 11-16 0v-5z" fill="#5982ff"/>
    <path d="m33 15-6 12v5q8 11 15 0V15zm19 0 5 12v5q9 12 16 0v-5l-9-12z" fill="#fdfdff" stroke-width="1.8"/>
    <path d="M11 27h62M11 71h62M29 55l6-7M55 57h.3" fill="none"/>`,
  instagram: `<g transform="rotate(-9 43 43)">
    <rect x="12" y="13" width="59" height="59" rx="17" fill="#ffa5bd"/>
    <path d="M14 55q24-16 54 0v3q-4 12-17 12H29Q17 69 14 55Z" fill="#ffbe8b" stroke="none"/>
    <circle cx="41.5" cy="43" r="17" fill="#fff"/><circle cx="41.5" cy="43" r="10.5" fill="#d1b2fa"/>
    <circle cx="57" cy="27" r="3.5" fill="#fff"/><path d="M36 41q1-4 5-4" stroke="white" fill="none"/>
    </g><path d="M64 5v10M59 10h10M74 20h5m-2.5-2.5v5"/>`,
  icerik: `<g transform="rotate(-7 42 42)">
    <rect x="20" y="8" width="42" height="68" rx="9" fill="#79afea"/><rect x="25" y="14" width="32" height="51" rx="5" fill="#ecf8ff"/>
    <path d="M38 70h6"/><rect x="31" y="25" width="45" height="30" rx="8" fill="#ff8868"/>
    <path d="m49 33 11 7-11 7z" fill="white"/></g><path d="m8 19 4 4M5 32h7M10 44l4-3"/>`,
  video: `<g transform="rotate(6 42 42)"><rect x="11" y="30" width="61" height="40" rx="6" fill="#b5a2ff"/>
    <path d="M11 38h61"/><path d="M12 29 8 17 66 3l3 12z" fill="#e4daff"/>
    <path d="m15 15 11 10m5-14 11 10m5-14 11 10" stroke-width="5"/>
    <path d="M26 51v6m8-11v16m8-20v24m8-19v14m8-10v5" stroke-width="3.7" stroke="#fff"/></g>`,
  musteri: `<g transform="rotate(-5 40 40)"><path d="M33 23H21Q8 23 8 36v14q0 10 12 12l-3 12 18-11h15q10 0 10-11V36" fill="#7bd9b9"/>
    <path d="M41 11h21q13 0 13 12v12q0 9-8 11l3 10-16-9H41q-13 0-13-12V23q0-12 13-12Z" fill="#d8f7ee"/>
    <path d="M40 29h.1m10 0h.1m10 0h.1" stroke-width="5"/></g>`,
  buyut: `<path d="M13 40h13v29H13z" fill="#b5d4ff"/><path d="M34 31h13v38H34z" fill="#779bff"/><path d="M55 21h13v48H55z" fill="#4471df"/>
    <path d="m10 29 17-13 12 4L59 6m-10 0h10v10M8 69h67" fill="none" stroke-width="3"/>
    <path d="m48 53 5 6 10-13" stroke="white" fill="none" stroke-width="4"/>`,
  reklam: `<g transform="rotate(-12 42 42)"><path d="m20 46 6 24h13l-4-21" fill="#93c6ff"/>
    <path d="M17 27h19L62 12v52L36 48H17C3 48 3 27 17 27Z" fill="#ffb77e"/>
    <path d="M18 27h17v21H18z" fill="#ffe3b5"/><rect x="57" y="10" width="8" height="55" rx="4" fill="#fff"/>
    <path d="m72 24 5-4M73 36h7m-8 12 5 4"/></g>`,
  plan: `<g transform="rotate(-6 42 42)"><rect x="11" y="14" width="61" height="58" rx="9" fill="#fff"/>
    <path d="M11 31v-8q0-9 9-9h43q9 0 9 9v8z" fill="#ff936f"/><path d="M25 8v12M58 8v12" stroke-width="5"/>
    <path d="M23 43h1m10 0h1m10 0h1m10 0h1M23 55h1m10 0h1" stroke-width="5"/>
    <circle cx="61" cy="60" r="16" fill="#7ae1b3"/><path d="m53 60 6 5 10-12" fill="none" stroke-width="3.2"/></g>`,
  sorular: `<path d="M43 10Q11 10 11 38q0 17 15 24l-4 13 19-9q32 0 32-28T43 10z" fill="#a8dbff"/>
    <path d="M33 31q1-9 10-9c13 0 14 14 5 18q-6 2-6 8M42 56v.2" stroke-width="6" fill="none"/>`,
  defter: `<g transform="rotate(-9 42 42)"><rect x="12" y="9" width="51" height="65" rx="6" fill="#8eb7ff"/>
    <rect x="17" y="9" width="46" height="61" rx="5" fill="#fff"/><path d="M9 20h13M9 32h13M9 44h13M9 56h13M30 24h23M30 34h18M30 44h16M30 54h13"/>
    <path d="m43 57 23-35 10 7-23 35-13 6z" fill="#ffb48a"/><path d="m43 57 10 7m9-36 10 7" fill="none"/></g>`,
  bitti: `<path d="m42 6 9 7 12-1 4 12 10 6-3 12 3 12-10 6-4 12-12-1-9 7-9-7-12 1-4-12-10-6 3-12-3-12 10-6 4-12 12 1z" fill="#90e7c1"/><path d="m25 43 12 11 22-24" stroke-width="6" fill="none"/>`,
};
export function etiket(ad) {
  return `<svg class="etiket-resim" viewBox="0 0 84 84" fill="none" stroke="#17335c" stroke-width="2.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${resimler[ad] || resimler.baslarken}</svg>`;
}

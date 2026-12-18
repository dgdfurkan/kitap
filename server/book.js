import fs from 'node:fs';
import path from 'node:path';
import { esc } from './util.js';

// Kitaplar `kitaplar/<kimlik>/` altında durur: kitap.json + bolumler/*.md + medya/.
// Dosyalar değişince bir sonraki istekte yeniden okunur; sunucuyu yeniden başlatmak gerekmez.
export function createLibrary(root, { mediaBase = '/medya' } = {}) {
  const cache = new Map();

  function load(id) {
    if (!/^[a-z0-9-]+$/.test(String(id))) return null;
    const dir = path.join(root, id);
    const manifestFile = path.join(dir, 'kitap.json');
    if (!fs.existsSync(manifestFile)) return null;

    const signature = fileSignature(dir);
    const hit = cache.get(id);
    if (hit && hit.signature === signature) return hit.book;

    const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
    const book = buildBook(id, dir, manifest, mediaBase);
    cache.set(id, { signature, book });
    return book;
  }

  return { load };
}

function fileSignature(dir) {
  const parts = [];
  for (const sub of ['', 'bolumler', 'medya']) {
    const full = path.join(dir, sub);
    if (!fs.existsSync(full)) continue;
    for (const name of fs.readdirSync(full)) {
      const stat = fs.statSync(path.join(full, name));
      if (stat.isFile()) parts.push(`${sub}/${name}:${stat.mtimeMs}:${stat.size}`);
    }
  }
  return parts.sort().join('|');
}

function buildBook(id, dir, manifest, mediaBase) {
  const versions = manifest.surumler;
  if (!Array.isArray(versions) || versions.length === 0) throw new Error(`${id}: kitap.json içinde "surumler" boş olamaz.`);
  const mediaDir = path.join(dir, 'medya');
  const taskIds = new Set();
  const polls = new Map();
  const glossary = new Map(Object.entries(manifest.sozluk || {}).map(([term, text]) => [term.toLocaleLowerCase('tr'), { term, text }]));

  const chapters = manifest.bolumler.map((file, index) => {
    const source = fs.readFileSync(path.join(dir, 'bolumler', file), 'utf8').replace(/\r\n?/g, '\n');
    const { meta, body } = splitFrontMatter(source);
    const ctx = {
      bookId: id,
      mediaDir,
      mediaBase,
      glossary,
      noteTitle: manifest.ustaNotuBasligi || 'Ustanın notu',
      tasks: [],
      polls: new Map(),
      problems: [],
      sections: [],
      headingIds: new Set(),
      media: 0,
      prompts: 0,
    };
    activeCtx = ctx;
    let html = renderBlocks(body.split('\n'), ctx);
    activeCtx = null;
    const words = html.replace(/<template[\s\S]*?<\/template>/g, ' ').replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;

    for (const taskId of ctx.tasks) {
      if (taskIds.has(taskId)) ctx.problems.push(`"${taskId}" görev kimliği iki kere kullanılmış.`);
      taskIds.add(taskId);
    }
    for (const [pollId, poll] of ctx.polls) {
      if (polls.has(pollId)) ctx.problems.push(`"${pollId}" anket kimliği iki kere kullanılmış.`);
      polls.set(pollId, poll);
    }
    if (ctx.problems.length) {
      console.warn(`[kitap] ${id}/${file}:\n  - ${ctx.problems.join('\n  - ')}`);
      html = `<div class="yazar-uyarisi"><b>Yazar için uyarı:</b><ul>${ctx.problems.map((p) => `<li>${esc(p)}</li>`).join('')}</ul></div>${html}`;
    }

    const label = meta.etiket || `Bölüm ${index}`;
    const number = label.match(/(\d+)/);
    return {
      slug: file.replace(/\.md$/, '').replace(/^\d+-/, ''),
      etiket: label,
      numara: number ? Number(number[1]) : null,
      simge: meta.simge || null,
      baslik: meta.baslik || file,
      kisa: meta.kisa || meta.baslik || file,
      sure: meta.sure || '',
      ozet: meta.ozet || '',
      okumaDk: Math.max(2, Math.round(words / 160)),
      medyaSayisi: ctx.media,
      yaziSayisi: ctx.prompts,
      basliklar: ctx.sections,
      surum: meta.surum || versions[0].no,
      html,
      gorevler: ctx.tasks,
      anketler: [...ctx.polls.keys()],
    };
  });

  return {
    id,
    title: manifest.baslik,
    subtitle: manifest.altBaslik || '',
    coverLines: manifest.kapakBasligi || [manifest.baslik],
    versions,
    current: versions[versions.length - 1],
    next: manifest.siradaki || null,
    chapters,
    chapterSlugs: new Set(chapters.map((c) => c.slug)),
    taskIds,
    polls,
    glossary,
    mediaDir,
  };
}

// Okuyucuya giden veri: sadece gösterilecek alanlar.
export function bookForReader(book) {
  return {
    id: book.id,
    baslik: book.title,
    altBaslik: book.subtitle,
    surum: book.current,
    surumler: book.versions,
    siradaki: book.next,
    toplamGorev: book.taskIds.size,
    sozluk: [...book.glossary.values()].map(({ term, text }) => ({ terim: term, anlam: text })),
    bolumler: book.chapters,
  };
}

function splitFrontMatter(source) {
  const match = source.match(/^---\n([\s\S]*?)\n---\n?/);
  const meta = {};
  if (!match) return { meta, body: source };
  for (const line of match[1].split('\n')) {
    const kv = line.match(/^([\p{L}_]+):\s*(.*)$/u);
    if (kv) meta[kv[1]] = kv[2].trim().replace(/^"(.*)"$/, '$1');
  }
  return { meta, body: source.slice(match[0].length) };
}

// ---------------------------------------------------------------------------
// Yazım dili: Markdown'ın sade bir alt kümesi + ":::" ile açılan özel bloklar.
// Ayrıntılı kullanım README.md içinde.
// ---------------------------------------------------------------------------

// Bölüm çizilirken sözlük ve uyarılar için o anki bağlam.
let activeCtx = null;

function inline(text) {
  let s = esc(text);
  // {{Reels}} ya da {{hikayeler|Hikaye}}: dokununca sözlükteki anlamı açılır.
  s = s.replace(/\{\{([^}|]+)(?:\|([^}]+))?\}\}/g, (_, shown, key) => {
    const entry = activeCtx?.glossary.get((key || shown).trim().toLocaleLowerCase('tr'));
    if (!entry) {
      activeCtx?.problems.push(`Sözlükte olmayan kelime: "${(key || shown).trim()}"`);
      return shown;
    }
    return `<span class="terim" role="button" tabindex="0" data-terim="${esc(entry.term)}">${shown}</span>`;
  });
  s = s.replace(/\[\[([^\]]+)\]\]/g, '<kbd>$1</kbd>');
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, href) => {
    if (/^https?:\/\//.test(href)) return `<a href="${href}" target="_blank" rel="noopener">${label}</a>`;
    if (href.startsWith('#')) return `<a href="${href}">${label}</a>`;
    return label;
  });
  s = s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(?<![\p{L}\d*])\*(?!\s)(.+?)(?<!\s)\*(?![\p{L}\d*])/gu, '<em>$1</em>');
  s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
  return s;
}

const LIST_ITEM = /^([-*]|\d+[.)])\s+/;

function renderBlocks(lines, ctx, { lineBreaks = false } = {}) {
  const out = [];
  let paragraph = [];
  const flush = () => {
    if (paragraph.length) out.push(`<p>${paragraph.map(inline).join(lineBreaks ? '<br>' : ' ')}</p>`);
    paragraph = [];
  };

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const t = line.trim();

    if (!t) {
      flush();
      i += 1;
      continue;
    }

    const directive = t.match(/^:::\s*([\p{L}]+)\s*(.*)$/u);
    if (directive) {
      flush();
      const body = [];
      i += 1;
      while (i < lines.length && lines[i].trim() !== ':::') body.push(lines[i++]);
      if (i >= lines.length) ctx.problems.push(`":::${directive[1]}" bloğu kapatılmamış (sonuna ::: satırı ekle).`);
      i += 1;
      out.push(renderDirective(directive[1].toLocaleLowerCase('tr'), parseAttrs(directive[2]), body, ctx));
      continue;
    }

    const heading = t.match(/^(#{2,3})\s+(.*)$/);
    if (heading) {
      flush();
      const level = heading[1].length;
      const plain = heading[2].replace(/\{\{([^}|]+)(?:\|[^}]+)?\}\}/g, '$1').replace(/[*`]|\[\[|\]\]/g, '');
      let hid = `b-${slugify(plain)}`;
      for (let n = 2; ctx.headingIds.has(hid); n += 1) hid = `b-${slugify(plain)}-${n}`;
      ctx.headingIds.add(hid);
      if (level === 2) ctx.sections.push({ id: hid, baslik: plain });
      out.push(`<h${level} id="${hid}">${inline(heading[2])}</h${level}>`);
      i += 1;
      continue;
    }

    if (t.startsWith('>')) {
      flush();
      const quote = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) quote.push(lines[i++].trim().replace(/^>\s?/, ''));
      out.push(`<blockquote>${renderBlocks(quote, ctx, { lineBreaks: true })}</blockquote>`);
      continue;
    }

    if (t.startsWith('|')) {
      flush();
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) rows.push(lines[i++].trim());
      out.push(renderTable(rows));
      continue;
    }

    if (LIST_ITEM.test(t)) {
      flush();
      const ordered = /^\d/.test(t);
      const start = ordered ? Number(t.match(/^\d+/)[0]) : 1;
      const items = [];
      while (i < lines.length) {
        const raw = lines[i];
        const lt = raw.trim();
        const sameKind = ordered ? /^\d+[.)]\s+/.test(lt) : /^[-*]\s+/.test(lt);
        if (sameKind) items.push(lt.replace(LIST_ITEM, ''));
        else if (lt && /^\s{2,}/.test(raw) && items.length) items[items.length - 1] += ` ${lt}`;
        else break;
        i += 1;
      }
      const tag = ordered ? 'ol' : 'ul';
      const startAttr = ordered && start !== 1 ? ` start="${start}" style="counter-reset: adim ${start - 1}"` : '';
      out.push(`<${tag}${startAttr}>${items.map((item) => `<li>${inline(item)}</li>`).join('')}</${tag}>`);
      continue;
    }

    paragraph.push(t);
    i += 1;
  }
  flush();
  return out.join('\n');
}

function renderTable(rows) {
  const cells = (row) => row.replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
  const [head, separator, ...rest] = rows;
  const body = separator && /^[\s|:-]+$/.test(separator) ? rest : rows.slice(1);
  return `<div class="tablo"><table><thead><tr>${cells(head).map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${body
    .map((r) => `<tr>${cells(r).map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`)
    .join('')}</tbody></table></div>`;
}

function parseAttrs(text) {
  const attrs = {};
  for (const m of text.matchAll(/([\p{L}_-]+)="([^"]*)"/gu)) attrs[m[1]] = m[2];
  return attrs;
}

const validId = (id) => typeof id === 'string' && /^[a-z0-9-]+$/.test(id);

function problem(ctx, message) {
  ctx.problems.push(message);
  return '';
}

function renderDirective(type, attrs, body, ctx) {
  switch (type) {
    case 'takvim':
      return '<nav data-takvim aria-label="30 günlük plan"></nav>';
    case 'hesap':
      return `<section data-hesapla="${attrs.tur === 'siparis' ? 'siparis' : 'butce'}" aria-label="Örnek hesap"></section>`;
    case 'mesaj': {
      const [soru, cevap] = body.map((satir) => satir.trim()).filter(Boolean);
      if (!soru || !cevap) return problem(ctx, 'Mesaj örneğinde soru veya cevap eksik.');
      return `<figure class="mesaj-ornek"><figcaption>Örnek konuşma</figcaption>
        <p><b>Müşteri</b>${esc(soru)}</p><p><b>Sen</b>${esc(cevap)}</p></figure>`;
    }
    case 'film': {
      const src = mediaUrl(attrs.kaynak, ctx);
      const poster = mediaUrl(attrs.kapak, ctx);
      const captions = mediaUrl(attrs.altyazi, ctx);
      if (!src || !poster || !captions) return problem(ctx, 'Kullanım videosu, kapağı veya altyazısı eksik.');
      const title = esc(attrs.baslik || 'Kitabı nasıl kullanacaksın?');
      ctx.media++;
      return `<figure class="okuma-filmi">
        <figcaption><h2>${title}</h2><p>Sesli anlatım · ${esc(attrs.sure)}</p></figcaption>
        <div class="film-alani"><div class="film-cerceve">
          <video controls playsinline preload="none" poster="${poster}" src="${src}" aria-label="${title}">
            <track kind="captions" label="Türkçe" srclang="tr" src="${captions}">
          </video>
          <button type="button" class="filmi-baslat" hidden><span>
            <svg aria-hidden="true" viewBox="0 0 24 24"><path fill="currentColor" d="M6 3.8Q6 2 8 3L21 11Q22.5 12 21 13L8 21Q6 22 6 20Z"/></svg>
            <b>İzle</b></span></button>
        </div></div>
      </figure>`;
    }
    case 'baslangic':
      return '<div data-baslangic></div>';
    case 'kullanim':
      return '<div data-kullanim></div>';
    case 'cihaz':
      if (!['ios', 'android'].includes(attrs.tur)) return problem(ctx, 'Telefon türü geçersiz.');
      return `<div data-cihaz="${attrs.tur}">${renderBlocks(body, ctx)}</div>`;
    case 'ders': {
      const cards = body.filter((line) => line.trim()).map((line) => {
        const [image, title, text] = line.split('|').map((part) => part.trim());
        if (!/^(?:[1-9]|1[0-8])$/.test(image) || !title || !text) return problem(ctx, 'Eksik ders kartı.');
        return `<div data-kare="${image}"><div><b>${esc(title)}</b><p>${esc(text)}</p></div></div>`;
      });
      ctx.media += cards.length;
      return `<section data-ders aria-label="Kısa ders">${cards.join('')}</section>`;
    }
    case 'ornek': {
      const src = mediaUrl(attrs.kaynak, ctx);
      if (!src) return problem(ctx, 'Örnek video eksik.');
      ctx.media += 4;
      return `<section data-ornek="${src}" aria-label="Fırından üç çekim"></section>`;
    }
    case 'proje':
      return '<section data-proje aria-label="Dükkan bilgileri"></section>';
    case 'instagram':
      return '<nav class="hizli-yol" data-instagram aria-label="Instagram hesabının durumu"></nav>';
    case 'kullanici':
      return '<section class="profil-islem" data-kullanici aria-label="Kullanıcı adı önerileri"></section>';
    case 'profil':
      return '<section class="profil-islem" data-profil aria-label="Profilini hazırla"></section>';
    case 'atolye':
      return '<div data-atolye></div>';
    case 'video':
    case 'dongu':
    case 'gif':
    case 'gorsel':
      return renderMedia(type, attrs, body, ctx);
    case 'anket':
      return renderPoll(attrs, body, ctx);
    case 'gorevler':
      return renderTasks(attrs, body, ctx);
    case 'yaz':
      return renderPrompt(attrs, body, ctx);
    case 'kutu':
      return renderBox(attrs, body, ctx);
    case 'ekran':
      return renderScreenTour(attrs, body, ctx);
    case 'karsilastir':
    case 'karşılaştır':
      return renderCompare(attrs, body, ctx);
    default:
      return problem(ctx, `Bilinmeyen blok türü: ":::${type}".`);
  }
}

function mediaUrl(file, ctx) {
  if (!file || !/^[a-z0-9][a-z0-9._-]*$/i.test(file)) return null;
  if (!fs.existsSync(path.join(ctx.mediaDir, file))) {
    ctx.problems.push(`Medya dosyası bulunamadı: medya/${file}`);
    return null;
  }
  return `${ctx.mediaBase}/${ctx.bookId}/${encodeURIComponent(file)}`;
}

function renderMedia(type, attrs, body, ctx) {
  const src = mediaUrl(attrs.kaynak, ctx);
  if (!src) return attrs.kaynak ? '' : problem(ctx, `":::${type}" bloğunda kaynak="..." eksik.`);
  const caption = body.map((l) => l.trim()).filter(Boolean).join(' ');
  const ratio = /^\d+:\d+$/.test(attrs.oran || '') ? attrs.oran : null;
  const frameStyle = ratio ? ` style="aspect-ratio: ${ratio.replace(':', ' / ')}"` : '';
  const alt = esc(attrs.alt || caption);

  let inner;
  if (type === 'video') {
    const poster = attrs.kapak ? mediaUrl(attrs.kapak, ctx) : null;
    inner = `<video controls playsinline preload="metadata"${poster ? ` poster="${poster}"` : ''} src="${src}" aria-label="${alt}"></video>`;
  } else if (type === 'dongu') {
    inner = `<video autoplay muted loop playsinline src="${src}" aria-label="${alt}"></video>`;
  } else if (type === 'gorsel' && /\.svg$/i.test(attrs.kaynak)) {
    // Kendi çizdiğimiz SVG'ler sayfaya gömülür; böylece gece modunda renkler de değişir.
    inner = inlineSvg(attrs.kaynak, ctx, `role="img" aria-label="${alt}"`);
  } else {
    inner = `<img src="${src}" alt="${alt}" loading="lazy" decoding="async">`;
  }

  ctx.media += 1;
  return `<figure class="medya medya--${type}"${ratio ? ` data-oran="${ratio}"` : ''}><div class="medya__cerceve"${frameStyle}>${inner}</div>${
    caption ? `<figcaption>${inline(caption)}</figcaption>` : ''
  }</figure>`;
}

function renderPoll(attrs, body, ctx) {
  if (!validId(attrs.id)) return problem(ctx, 'Anket bloğunda id="..." eksik ya da hatalı (küçük harf, rakam ve tire).');
  const question = [];
  const options = [];
  for (const line of body) {
    const t = line.trim();
    if (!t) continue;
    const opt = t.match(/^-\s+(.*)$/);
    if (opt) {
      const [label, reply = ''] = opt[1].split(/\s*=>\s*/);
      options.push({ label, reply });
    } else if (options.length) options[options.length - 1].reply += ` ${t}`;
    else question.push(t);
  }
  if (options.length < 2) return problem(ctx, `"${attrs.id}" anketinde en az iki seçenek olmalı.`);
  ctx.polls.set(attrs.id, { question: question.join(' '), options: options.map((o) => o.label) });

  return `<section class="anket" data-anket="${attrs.id}">
<p class="anket__etiket">Kısa soru</p>
<p class="anket__soru">${inline(question.join(' '))}</p>
<div class="anket__secenekler">${options
    .map(
      (o, n) =>
        `<button type="button" class="anket__secenek" data-secim="${n}" aria-pressed="false"><span class="anket__isaret" aria-hidden="true"></span><span>${inline(o.label)}</span></button>`,
    )
    .join('')}</div>
<div class="anket__yanit" aria-live="polite" hidden></div>
${options.map((o, n) => `<template data-yanit="${n}">${inline(o.reply.trim())}</template>`).join('')}
</section>`;
}

function renderTasks(attrs, body, ctx) {
  if (!validId(attrs.id)) return problem(ctx, 'Görev bloğunda id="..." eksik ya da hatalı.');
  const items = body.map((l) => l.trim()).filter((l) => /^-\s+/.test(l)).map((l) => l.replace(/^-\s+/, ''));
  const ids = items.map((_, n) => `${attrs.id}-${n + 1}`);
  ctx.tasks.push(...ids);
  return `<section class="gorevler" data-gorevler="${attrs.id}">
<h2 class="gorevler__baslik">${esc(attrs.baslik || 'Bugünün işi')}</h2>
<ul class="gorevler__liste">${items
    .map(
      (item, n) =>
        `<li><label class="gorev"><input type="checkbox" data-gorev="${ids[n]}"><span class="gorev__kutu" aria-hidden="true"></span><span class="gorev__metin">${inline(item)}</span></label></li>`,
    )
    .join('')}</ul>
</section>`;
}

function renderPrompt(attrs, body, ctx) {
  const indent = Math.min(...body.filter((l) => l.trim()).map((l) => l.match(/^\s*/)[0].length));
  const text = body
    .map((l) => l.slice(Number.isFinite(indent) ? indent : 0))
    .join('\n')
    .trim();
  ctx.prompts += 1;
  const hasBlanks = /\[[^\]\n]+\]/.test(text);
  const html = esc(text).replace(/\[([^\]\n]+)\]/g, '<mark>[$1]</mark>');
  return `<div class="komut">
<div class="komut__ust"><span class="komut__etiket">${esc(attrs.baslik || 'Yapay zekaya yaz')}</span><button type="button" class="komut__kopyala"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 9h10v11H9zM5 15V4h10" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/></svg><span>Kopyala</span></button></div>
<pre class="komut__metin">${html}</pre>
${hasBlanks ? '<p class="komut__not">Köşeli parantezli yerleri kendine göre değiştir.</p>' : ''}
</div>`;
}

const BOX_TITLES = { hedef: 'Bu bölümde ne yapacaksın', ipucu: 'İpucu', dikkat: 'Dikkat' };

function renderBox(attrs, body, ctx) {
  const kind = ['hedef', 'ipucu', 'dikkat', 'usta'].includes(attrs.tur) ? attrs.tur : 'ipucu';
  const title = attrs.baslik || (kind === 'usta' ? ctx.noteTitle : BOX_TITLES[kind]);
  return `<aside class="kutu kutu--${kind}"><p class="kutu__baslik">${esc(title)}</p>${renderBlocks(body, ctx)}</aside>`;
}

function slugify(text) {
  const map = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' };
  return (
    text
      .toLocaleLowerCase('tr')
      .replace(/[çğıöşüâîû]/g, (c) => map[c])
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'baslik'
  );
}

function inlineSvg(file, ctx, attrs = '') {
  const svg = fs.readFileSync(path.join(ctx.mediaDir, file), 'utf8').replace(/^[\s\S]*?(?=<svg)/, '');
  return svg.replace('<svg', `<svg ${attrs}`);
}

// Liste satırlarını toplar; girintili devam satırları bir önceki maddeye eklenir.
function listItems(body) {
  const items = [];
  for (const raw of body) {
    const t = raw.trim();
    if (!t) continue;
    if (LIST_ITEM.test(t)) items.push(t.replace(LIST_ITEM, ''));
    else if (items.length) items[items.length - 1] += ` ${t}`;
  }
  return items;
}

const ARROW_LEFT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const ARROW_RIGHT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/></svg>';

// Adım adım ekran gösterimi: SVG'deki data-adim="N" bölgeleri sırayla vurgulanır.
// Birden fazla ekran varsa her biri <g data-sahne="..."> içinde durur.
function renderScreenTour(attrs, body, ctx) {
  if (!attrs.kaynak || !/\.svg$/i.test(attrs.kaynak)) return problem(ctx, '":::ekran" bloğunda kaynak="dosya.svg" olmalı.');
  if (!mediaUrl(attrs.kaynak, ctx)) return '';
  const steps = listItems(body);
  if (steps.length < 1) return problem(ctx, `"${attrs.kaynak}" ekran gösteriminde en az bir adım (liste maddesi) olmalı.`);
  const title = attrs.baslik || 'Adım adım';
  const svg = inlineSvg(attrs.kaynak, ctx, `role="img" aria-label="${esc(title)}"`);
  steps.forEach((_, n) => {
    if (!svg.includes(`data-adim="${n + 1}"`)) ctx.problems.push(`${attrs.kaynak} içinde data-adim="${n + 1}" bölgesi yok.`);
  });
  ctx.media += 1;
  return `<figure class="ekran" data-tur="${esc(attrs.kaynak)}"${['ios','android'].includes(attrs.cihaz) ? ` data-cihaz="${attrs.cihaz}"` : ''} data-adim-sayisi="${steps.length}">
<div class="ekran__telefon"><div class="ekran__cam">${svg}</div></div>
<div class="ekran__yan">
<p class="ekran__baslik">${esc(title)}</p>
<ol class="ekran__adimlar" aria-live="polite" aria-atomic="true">${steps
    .map(
      (step, n) =>
        `<li><button type="button" class="ekran__adim" data-adim="${n + 1}"><span class="ekran__no">${n + 1}</span><span class="ekran__metin">${inline(step)}</span></button></li>`,
    )
    .join('')}</ol>
<div class="ekran__kontrol"><button type="button" class="ekran__ok" data-yon="-1" aria-label="Önceki adım">${ARROW_LEFT}</button><span class="ekran__sayac" aria-live="polite">1 / ${steps.length}</span><button type="button" class="ekran__ok" data-yon="1" aria-label="Sonraki adım">${ARROW_RIGHT}</button><button type="button" class="ekran__oynat" aria-label="Otomatik oynatmayı durdur">${PAUSE}</button></div>
</div>
</figure>`;
}

// Yanlış / doğru yan yana. Her taraf isteğe bağlı bir görsel alır: yanlis="a.svg" dogru="b.svg".
function renderCompare(attrs, body, ctx) {
  const sides = { yanlis: [], dogru: [] };
  let current = null;
  for (const line of body) {
    const t = line.trim();
    if (!t) continue;
    const m = t.match(/^(yanlış|yanlis|doğru|dogru)\s*:\s*(.*)$/iu);
    if (m) {
      current = /^y/i.test(m[1]) ? 'yanlis' : 'dogru';
      sides[current].push(m[2]);
    } else if (current) sides[current].push(t);
  }
  if (!sides.yanlis.length || !sides.dogru.length) return problem(ctx, '":::karsilastir" bloğunda hem "yanlış:" hem "doğru:" satırı olmalı.');

  const side = (kind) => {
    const file = attrs[kind] || attrs[kind === 'yanlis' ? 'yanlış' : 'doğru'];
    let visual = '';
    if (file && mediaUrl(file, ctx)) {
      visual = /\.svg$/i.test(file) ? inlineSvg(file, ctx, 'aria-hidden="true" focusable="false"') : `<img src="${mediaUrl(file, ctx)}" alt="" loading="lazy">`;
    }
    const label = kind === 'yanlis' ? attrs.yanlisBaslik || 'Böyle değil' : attrs.dogruBaslik || 'Böyle';
    return `<div class="karsi karsi--${kind}">${visual ? `<div class="karsi__gorsel">${visual}</div>` : ''}<p class="karsi__etiket"><span class="karsi__isaret" aria-hidden="true"></span>${esc(label)}</p><p class="karsi__metin">${inline(sides[kind].join(' '))}</p></div>`;
  };
  if (attrs.yanlis || attrs.dogru) ctx.media += 1;
  return `<div class="karsilastir${attrs.yanlis || attrs.dogru ? ' karsilastir--gorselli' : ''}">${attrs.baslik ? `<p class="karsilastir__baslik">${esc(attrs.baslik)}</p>` : ''}${side('yanlis')}${side('dogru')}</div>`;
}

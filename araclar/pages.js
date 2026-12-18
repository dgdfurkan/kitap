import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bookForReader, createLibrary } from '../server/book.js';
import { landing, reader } from '../server/pages.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = path.join(root, '_site');
const publicDir = path.join(root, 'public');
const readerDir = path.join(output, 'oku');
const settings = JSON.parse(await readFile(path.join(root, 'config.json'), 'utf8'));
const book = createLibrary(path.join(root, 'kitaplar'), { mediaBase: '../medya' }).load(settings.varsayilanKitap);
if (!book) throw new Error('GitHub Pages için varsayılan rehber bulunamadı.');

const manifest = JSON.parse(await readFile(path.join(publicDir, 'manifest.webmanifest'), 'utf8'));
manifest.start_url = './oku/#/kitaplik';
manifest.scope = './';
for (const icon of manifest.icons) icon.src = `.${icon.src}`;

await mkdir(readerDir, { recursive: true });
await Promise.all([
  cp(publicDir, output, {
    recursive: true,
    filter: (source) => source !== path.join(publicDir, 'manifest.webmanifest'),
  }),
  cp(book.mediaDir, path.join(output, 'medya', book.id), { recursive: true }),
  writeFile(path.join(output, 'manifest.webmanifest'), JSON.stringify(manifest, null, 2)),
  writeFile(path.join(output, 'index.html'), landing({ config: { brand: settings.marka }, book, preview: true })),
  writeFile(path.join(readerDir, 'index.html'), reader({ book, preview: true })),
  writeFile(path.join(readerDir, 'kitap.json'), JSON.stringify(bookForReader(book))),
]);

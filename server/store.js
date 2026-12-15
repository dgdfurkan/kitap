import fs from 'node:fs';
import path from 'node:path';

// İlk aşama için tek JSON dosyası. Okur sayısı binleri geçince SQLite'a taşınmalı.
export function createStore(dir) {
  const file = path.join(dir, 'db.json');
  const data = { readers: [], sessions: {}, progress: {} };
  if (fs.existsSync(file)) Object.assign(data, JSON.parse(fs.readFileSync(file, 'utf8')));

  return {
    data,
    save() {
      const tmp = `${file}.${process.pid}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(data));
      fs.renameSync(tmp, file);
    },
  };
}

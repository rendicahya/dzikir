// Downloads the Qur'an recitation clips used by the readings into public/audio/.
// Reciter: Mishary Rashid Alafasy, 64 kbps, from everyayah.com.
// Usage: npm run audio
import fs from 'node:fs/promises';
import path from 'node:path';

const BASE = 'https://everyayah.com/data/Alafasy_64kbps/';
const outDir = path.resolve(import.meta.dirname, '..', 'public', 'audio');

const pad = (n) => String(n).padStart(3, '0');
const ayat = (surah, count) => Array.from({ length: count }, (_, i) => `${pad(surah)}${pad(i + 1)}`);

const files = ['audhubillah', 'bismillah', '002255', ...ayat(112, 4), ...ayat(113, 5), ...ayat(114, 6)];

await fs.mkdir(outDir, { recursive: true });
for (const name of files) {
  const dest = path.join(outDir, `${name}.mp3`);
  try {
    await fs.access(dest);
    continue;
  } catch {}
  const res = await fetch(`${BASE}${name}.mp3`);
  if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`);
  await fs.writeFile(dest, Buffer.from(await res.arrayBuffer()));
  console.log('saved', name);
}

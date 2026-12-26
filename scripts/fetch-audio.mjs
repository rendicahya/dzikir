// Downloads the recitation clips used by the readings into public/audio/.
// - Qur'an verses: Mishary Rashid Alafasy, 64 kbps, from everyayah.com.
// - Other dzikir: Hisnul Muslim audio from hisnmuslim.com (morning/evening adhkar, ids 77–97),
//   trimmed with ffmpeg to drop the spoken notes after each dzikir ("three times", "and in the
//   evening he says …") and re-encoded to 64 kbps / 22.05 kHz like the Qur'an clips.
// - Evening wordings that Hisnul Muslim does not recite: github.com/thenasihun/me-azkar-web,
//   turned down to the level of the Hisnul Muslim clips.
// Usage: npm run audio   (all but the Qur'an clips need ffmpeg on PATH)
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';

const outDir = path.resolve(import.meta.dirname, '..', 'public', 'audio');

const pad = (n) => String(n).padStart(3, '0');
const ayat = (surah, count) => Array.from({ length: count }, (_, i) => `${pad(surah)}${pad(i + 1)}`);
const quran = ['audhubillah', 'bismillah', '002255', ...ayat(112, 4), ...ayat(113, 5), ...ayat(114, 6)];

// [file name, hisnmuslim id, start s, end s (0 = to the end)]; cut points found by listening
// for the pause before each spoken note.
const hisn = [
  ['hm077', 77, 0, 40.9], // Ashbahnaa wa ashbahal mulku lillah (morning wording only)
  ['hm078a', 78, 0, 12.0], // Allahumma bika ashbahnaa
  ['hm078b', 78, 14.9, 0], // Allahumma bika amsainaa (the clip's evening wording)
  ['hm079', 79, 0, 0], // Sayyidul istighfar
  ['hm080', 80, 0, 21.0], // Allahumma innii ashbahtu usyhiduka (morning wording only)
  ['hm082', 82, 0, 27.2], // Allahumma 'aafinii fii badanii
  ['hm084', 84, 0, 0], // Allahumma innii as-alukal 'afwa
  ['hm085', 85, 0, 0], // Allahumma 'aalimal ghaibi
  ['hm086', 86, 0, 9.3], // Bismillahilladzi laa yadhurru
  ['hm087', 87, 0, 10.56], // Radhiitu billaahi rabbaa
  ['hm088', 88, 0, 0], // Yaa hayyu yaa qayyuum
  ['hm090', 90, 0, 0], // Ashbahnaa 'alaa fithratil islam
  ['hm091', 91, 0, 3.5], // Subhaanallaahi wa bihamdih
  ['hm092', 92, 0, 11.6], // Laa ilaaha illallaah wahdahu …
  ['hm094', 94, 0, 12.0], // Subhaanallaahi wa bihamdihi 'adada khalqih
  ['hm095', 95, 0, 9.6], // Allahumma innii as-aluka 'ilman naafi'an
  ['hm096', 96, 0, 4.6], // Astaghfirullaaha wa atuubu ilaih
  ['hm097', 97, 0, 6.0], // A'uudzu bikalimaatillaahit taammaat
];

// [file name, me-azkar-web id]
const meAzkar = [
  ['me20', 20], // Allahumma innii amsaitu usyhiduka
  ['me25', 25], // Amsainaa wa amsal mulku lillah
];

const exists = (p) => fs.access(p).then(() => true, () => false);

async function download(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

await fs.mkdir(outDir, { recursive: true });

for (const name of quran) {
  const dest = path.join(outDir, `${name}.mp3`);
  if (await exists(dest)) continue;
  await fs.writeFile(dest, await download(`https://everyayah.com/data/Alafasy_64kbps/${name}.mp3`));
  console.log('saved', name);
}

const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'hisn-'));
for (const [name, id, from, to] of hisn) {
  const dest = path.join(outDir, `${name}.mp3`);
  if (await exists(dest)) continue;
  const src = path.join(tmp, `${id}.mp3`);
  if (!(await exists(src))) await fs.writeFile(src, await download(`https://www.hisnmuslim.com/audio/ar/${id}.mp3`));
  const args = ['-v', 'error', '-y'];
  if (from) args.push('-ss', String(from));
  if (to) args.push('-to', String(to));
  // Drop the embedded cover art, fade the last 0.15 s so the cut does not click.
  args.push('-i', src, '-map', '0:a', '-af', 'areverse,afade=t=in:d=0.15,areverse');
  args.push('-ar', '22050', '-b:a', '64k', '-map_metadata', '-1', dest);
  execFileSync('ffmpeg', args, { stdio: 'inherit' });
  console.log('saved', name);
}
for (const [name, id] of meAzkar) {
  const dest = path.join(outDir, `${name}.mp3`);
  if (await exists(dest)) continue;
  const src = path.join(tmp, `me-${id}.mp3`);
  await fs.writeFile(src, await download(`https://raw.githubusercontent.com/thenasihun/me-azkar-web/main/assets/${id}.mp3`));
  const args = ['-v', 'error', '-y', '-i', src, '-map', '0:a', '-af', 'volume=-4.4dB'];
  args.push('-ar', '22050', '-b:a', '64k', '-map_metadata', '-1', dest);
  execFileSync('ffmpeg', args, { stdio: 'inherit' });
  console.log('saved', name);
}
await fs.rm(tmp, { recursive: true, force: true });

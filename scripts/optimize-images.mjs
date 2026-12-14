// Generates optimized, responsive images and app icons into public/.
// Source artwork lives in design/ (kept out of the build). Run: npm run images
import sharp from 'sharp';
import { mkdirSync, statSync } from 'node:fs';

const out = 'public/img';
mkdirSync(out, { recursive: true });

const jobs = [
  { name: 'home', widths: [480, 720, 941], avif: 52, webp: 78 },
  // Backgrounds sit behind a content panel, so they tolerate stronger compression.
  { name: 'pagi', widths: [480, 941], avif: 42, webp: 70 },
  { name: 'petang', widths: [480, 941], avif: 42, webp: 70 },
];

const kb = (f) => `${(statSync(f).size / 1024).toFixed(0)} KB`;

for (const { name, widths, avif, webp } of jobs) {
  for (const w of widths) {
    const base = sharp(`design/${name}.png`).resize({ width: w });
    const a = `${out}/${name}-${w}.avif`;
    const b = `${out}/${name}-${w}.webp`;
    await base.clone().avif({ quality: avif, effort: 6 }).toFile(a);
    await base.clone().webp({ quality: webp, effort: 6 }).toFile(b);
    console.log(a, kb(a), '|', b, kb(b));
  }
}

const svg = 'public/favicon.svg';
for (const [file, size] of [['apple-touch-icon.png', 180], ['icon-192.png', 192], ['icon-512.png', 512]]) {
  await sharp(svg, { density: 600 }).resize(size, size).png({ compressionLevel: 9 }).toFile(`public/${file}`);
  console.log(`public/${file}`, kb(`public/${file}`));
}

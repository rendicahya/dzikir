// Generates the PNG app icons in public/ from public/favicon.svg. Run: npm run images
import sharp from 'sharp';
import { statSync } from 'node:fs';

const kb = (f) => `${(statSync(f).size / 1024).toFixed(0)} KB`;

const svg = 'public/favicon.svg';
for (const [file, size] of [['apple-touch-icon.png', 180], ['icon-192.png', 192], ['icon-512.png', 512]]) {
  await sharp(svg, { density: 600 }).resize(size, size).png({ compressionLevel: 9 }).toFile(`public/${file}`);
  console.log(`public/${file}`, kb(`public/${file}`));
}

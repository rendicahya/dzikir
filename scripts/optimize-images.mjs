// Generates the PNG app icons in public/ from public/favicon.svg. Run: npm run images
import sharp from 'sharp';
import { readFileSync, statSync } from 'node:fs';

const kb = (f) => `${(statSync(f).size / 1024).toFixed(0)} KB`;

const svg = readFileSync('public/favicon.svg', 'utf8');
// iOS and Android mask icons themselves, so those get a square, full-bleed background.
const square = svg.replace(/(<rect class="bg"[^>]*?) rx="\d+"/, '$1');
// A maskable icon must keep its art inside the central 80% circle.
const maskable = square.replace('<g id="art">', '<g id="art" transform="translate(256 262) scale(.78) translate(-256 -262)">');

const icons = [
  ['apple-touch-icon.png', 180, square],
  ['icon-192.png', 192, svg],
  ['icon-512.png', 512, svg],
  ['icon-maskable-512.png', 512, maskable],
];
for (const [file, size, source] of icons) {
  await sharp(Buffer.from(source), { density: 300 }).resize(size, size).png({ compressionLevel: 9 }).toFile(`public/${file}`);
  console.log(`public/${file}`, kb(`public/${file}`));
}

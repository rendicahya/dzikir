import type { Session } from './types';

/** Draws a 1080×1920 (9:16, Instagram story) share card and returns it as a PNG. */

export interface ReadingCard {
  kind: 'reading';
  session: Session;
  label: string;
  title: string;
  repeatLabel: string;
  arabic: string;
  translation: string;
  source: string;
}

export interface FinishCard {
  kind: 'finish';
  session: Session;
  label: string;
}

/** An invitation to the app itself, drawn over the current session's scene. */
export interface AppCard {
  kind: 'app';
  session: Session;
}

export type Card = ReadingCard | FinishCard | AppCard;

/** One choice in the share sheet. */
export interface ShareItem {
  /** Tab label. */
  tab: string;
  card: Card;
  /** File name without extension. */
  name: string;
  /** Caption sent alongside the image, for apps that take one. */
  caption: string;
  /** A link worth copying on its own. */
  link?: string;
}

const W = 1080;
const H = 1920;
const MARGIN = 56;
/** Keeps the panel clear of the story's top and bottom overlays (profile bar, reply box). */
const SAFE_Y = 150;
const PAD = 68;
const TEXT_W = W - 2 * MARGIN - 2 * PAD;

const UI = '"Plus Jakarta Sans Variable", system-ui, sans-serif';
const AR = '"LPMQ Isep Misbah", "Scheherazade New", "Amiri", serif';

const ACCENT: Record<Session, string> = { pagi: '#1b6a60', petang: '#8e3a2c' };
const SOFT: Record<Session, string> = { pagi: 'rgba(27,106,96,0.1)', petang: 'rgba(142,58,44,0.09)' };
const TEXT = '#1f2422';
const MUTED = '#5d6662';
const FAINT = '#8a918d';
const LINE = 'rgba(60,50,30,0.13)';

const ALHAMDULILLAH = 'اَلْحَمْدُ لِلّٰهِ رَبِّ الْعَالَمِيْنَ';

type Ctx = CanvasRenderingContext2D;

function wrap(ctx: Ctx, text: string, width: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    const test = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(test).width > width) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

function setSpacing(ctx: Ctx, px: number) {
  if ('letterSpacing' in ctx) (ctx as Ctx & { letterSpacing: string }).letterSpacing = `${px}px`;
}

const SKY: Record<Session, [number, string][]> = {
  pagi: [[0, '#4fb1e6'], [0.38, '#96d4f0'], [0.66, '#e9f3e0'], [1, '#fde9a8']],
  petang: [[0, '#4a2e78'], [0.34, '#8a4a8e'], [0.66, '#df6d86'], [1, '#f7a35c']],
};

/** Scene snapshot size: full card width at the scene's 400×260 aspect. */
const SCENE_H = Math.round((W * 260) / 400);

const STYLE_PROPS = [
  'fill',
  'fill-opacity',
  'stroke',
  'stroke-width',
  'stroke-linecap',
  'stroke-linejoin',
  'opacity',
  'transform',
  'transform-origin',
  'transform-box',
];

/**
 * Freezes the reader's animated landscape as it is right now: its styles live in a
 * scoped stylesheet, so each element's computed look (animated transforms included)
 * is copied inline before the SVG is turned into an image.
 */
function sceneImage(): Promise<HTMLImageElement | null> {
  const live = document.querySelector<SVGSVGElement>('.reader svg.scene');
  if (!live) return Promise.resolve(null);
  const copy = live.cloneNode(true) as SVGSVGElement;
  const from = [live, ...live.querySelectorAll('*')];
  const to = [copy, ...copy.querySelectorAll('*')] as SVGElement[];
  from.forEach((el, i) => {
    const cs = getComputedStyle(el);
    for (const p of STYLE_PROPS) to[i].style.setProperty(p, cs.getPropertyValue(p));
    to[i].style.setProperty('animation', 'none');
  });
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  copy.setAttribute('width', String(W));
  copy.setAttribute('height', String(SCENE_H));
  copy.style.removeProperty('transform');
  const xml = new XMLSerializer().serializeToString(copy);
  return loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`);
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function ready() {
  await Promise.all([
    document.fonts.load(`48px ${AR}`, ALHAMDULILLAH),
    document.fonts.load(`700 48px ${UI}`),
    document.fonts.load(`500 48px ${UI}`),
    document.fonts.load(`italic 400 48px ${UI}`),
  ]).catch(() => {});
}

interface Block {
  height: number;
  draw: (ctx: Ctx, x: number, y: number) => void;
}

const gap = (height: number): Block => ({ height, draw: () => {} });

function textBlock(
  ctx: Ctx,
  text: string,
  font: string,
  color: string,
  lh: number,
  opts: { rtl?: boolean; spacing?: number; align?: CanvasTextAlign; width?: number } = {},
): Block {
  const width = opts.width ?? TEXT_W;
  ctx.font = font;
  setSpacing(ctx, opts.spacing ?? 0);
  ctx.direction = opts.rtl ? 'rtl' : 'ltr';
  const lines = text.split('\n').flatMap((part) => wrap(ctx, part, width));
  return {
    height: lines.length * lh,
    draw(ctx, x, y) {
      ctx.font = font;
      setSpacing(ctx, opts.spacing ?? 0);
      ctx.direction = opts.rtl ? 'rtl' : 'ltr';
      ctx.fillStyle = color;
      ctx.textBaseline = 'middle';
      const align = opts.align ?? 'center';
      ctx.textAlign = align;
      const tx = align === 'center' ? x + width / 2 : align === 'right' ? x + width : x;
      lines.forEach((l, i) => ctx.fillText(l, tx, y + lh * (i + 0.5)));
      setSpacing(ctx, 0);
      ctx.direction = 'ltr';
    },
  };
}

function rule(): Block {
  return {
    height: 2,
    draw(ctx, x, y) {
      ctx.fillStyle = LINE;
      ctx.fillRect(x + TEXT_W / 2 - 60, y, 120, 2);
    },
  };
}

function pill(ctx: Ctx, text: string, session: Session): Block {
  const font = `600 26px ${UI}`;
  ctx.font = font;
  const w = ctx.measureText(text).width + 48;
  return {
    height: 50,
    draw(ctx, x, y) {
      const px = x + (TEXT_W - w) / 2;
      ctx.fillStyle = SOFT[session];
      ctx.beginPath();
      ctx.roundRect(px, y, w, 50, 25);
      ctx.fill();
      ctx.font = font;
      ctx.fillStyle = ACCENT[session];
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, px + w / 2, y + 26);
    },
  };
}

function eyebrow(ctx: Ctx, text: string, session: Session): Block {
  return textBlock(ctx, text.toUpperCase(), `700 25px ${UI}`, ACCENT[session], 32, { spacing: 4 });
}

function footer(ctx: Ctx, session: Session): Block[] {
  const host = location.host + import.meta.env.BASE_URL.replace(/\/$/, '');
  return [
    gap(48),
    {
      height: 2,
      draw(ctx, x, y) {
        ctx.fillStyle = LINE;
        ctx.fillRect(x, y, TEXT_W, 2);
      },
    },
    gap(30),
    textBlock(ctx, `Baca dzikir pagi & petang di ${host}`, `600 25px ${UI}`, ACCENT[session], 34),
  ];
}

function readingBlocks(ctx: Ctx, c: ReadingCard, ar: number, tr: number): Block[] {
  return [
    eyebrow(ctx, c.label, c.session),
    gap(18),
    textBlock(ctx, c.title, `700 50px ${UI}`, TEXT, 62),
    gap(20),
    pill(ctx, c.repeatLabel, c.session),
    gap(44),
    textBlock(ctx, c.arabic, `${ar}px ${AR}`, TEXT, ar * 2, { rtl: true }),
    gap(36),
    rule(),
    gap(36),
    textBlock(ctx, c.translation, `500 ${tr}px ${UI}`, MUTED, tr * 1.55),
    gap(22),
    textBlock(ctx, `— ${c.source}`, `500 24px ${UI}`, FAINT, 32),
    ...footer(ctx, c.session),
  ];
}

function finishBlocks(ctx: Ctx, c: FinishCard): Block[] {
  const date = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(
    new Date(),
  );
  return [
    eyebrow(ctx, c.label, c.session),
    gap(60),
    textBlock(ctx, ALHAMDULILLAH, `84px ${AR}`, ACCENT[c.session], 170, { rtl: true }),
    gap(40),
    textBlock(ctx, `${c.label} telah selesai dibaca.`, `700 46px ${UI}`, TEXT, 60),
    gap(18),
    textBlock(ctx, date, `500 28px ${UI}`, FAINT, 40),
    gap(40),
    textBlock(
      ctx,
      `Semoga Allah menerima amal ibadah kita dan menjaga kita hingga ${c.session === 'pagi' ? 'petang' : 'pagi'} nanti.`,
      `500 32px ${UI}`,
      MUTED,
      50,
    ),
    ...footer(ctx, c.session),
  ];
}

/** QS. Al-Ahzab 33:41–42: remember Allah much, and glorify Him morning and evening. */
const AHZAB =
  'يٰٓاَيُّهَا الَّذِيْنَ اٰمَنُوا اذْكُرُوا اللّٰهَ ذِكْرًا كَثِيْرًا ۙ وَّسَبِّحُوْهُ بُكْرَةً وَّاَصِيْلًا';

/*
 * The app card is a poster rather than a panel: light text straight on a deeper sky,
 * a faint geometric pattern, the app icon, and the landscape along the bottom.
 */

const POSTER_W = W - 2 * 100;

const POSTER_SKY: Record<Session, [number, string][]> = {
  pagi: [[0, '#0b3d44'], [0.3, '#15606a'], [0.58, '#3f9cb8'], [0.8, '#a9dcec'], [1, '#fde9a8']],
  petang: [[0, '#140d2e'], [0.3, '#33215e'], [0.58, '#7a3f86'], [0.8, '#d9678a'], [1, '#f7a35c']],
};

/** The gold of the icon's crescent. */
const GOLD = '#f2c45a';

function ornament(): Block {
  return {
    height: 20,
    draw(ctx, x, y) {
      const cx = x + POSTER_W / 2;
      const cy = y + 10;
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(cx - 150, cy - 1, 120, 2);
      ctx.fillRect(cx + 30, cy - 1, 120, 2);
      ctx.fillStyle = GOLD;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 10);
      ctx.lineTo(cx + 10, cy);
      ctx.lineTo(cx, cy + 10);
      ctx.lineTo(cx - 10, cy);
      ctx.closePath();
      ctx.fill();
    },
  };
}

function iconBlock(icon: HTMLImageElement | null, size: number): Block {
  return {
    height: size,
    draw(ctx, x, y) {
      const cx = x + POSTER_W / 2;
      const glow = ctx.createRadialGradient(cx, y + size / 2, size * 0.2, cx, y + size / 2, size * 1.3);
      glow.addColorStop(0, 'rgba(255,240,200,0.35)');
      glow.addColorStop(1, 'rgba(255,240,200,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(cx - size * 1.3, y - size * 0.8, size * 2.6, size * 2.6);
      if (!icon) return;
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.35)';
      ctx.shadowBlur = 40;
      ctx.shadowOffsetY = 14;
      ctx.drawImage(icon, cx - size / 2, y, size, size);
      ctx.restore();
    },
  };
}

function cta(ctx: Ctx, text: string, session: Session): Block {
  const font = `700 36px ${UI}`;
  ctx.font = font;
  const h = 86;
  const w = ctx.measureText(text).width + 96;
  return {
    height: h,
    draw(ctx, x, y) {
      const px = x + (POSTER_W - w) / 2;
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.28)';
      ctx.shadowBlur = 30;
      ctx.shadowOffsetY = 10;
      ctx.fillStyle = '#fffcf6';
      ctx.beginPath();
      ctx.roundRect(px, y, w, h, h / 2);
      ctx.fill();
      ctx.restore();
      ctx.font = font;
      ctx.fillStyle = ACCENT[session];
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, px + w / 2, y + h / 2 + 2);
    },
  };
}

/** Eight-pointed stars on a grid, fading out towards the landscape. */
function pattern(ctx: Ctx, bottom: number) {
  const step = 132;
  ctx.save();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  for (let row = 0, y = 40; y < bottom; row++, y += step) {
    ctx.globalAlpha = 0.075 * (1 - y / bottom);
    for (let x = row % 2 ? step / 2 : 0; x <= W + step; x += step) {
      for (const turn of [0, Math.PI / 4]) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(turn);
        ctx.strokeRect(-26, -26, 52, 52);
        ctx.restore();
      }
    }
  }
  ctx.restore();
}

/** A fixed scatter of stars for the evening sky. */
function stars(ctx: Ctx, bottom: number) {
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  ctx.save();
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 70; i++) {
    const y = rand() * bottom;
    ctx.globalAlpha = (0.25 + rand() * 0.6) * (1 - y / bottom);
    ctx.beginPath();
    ctx.arc(rand() * W, y, 1.2 + rand() * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function appBlocks(ctx: Ctx, c: AppCard, icon: HTMLImageElement | null): Block[] {
  const host = location.host + import.meta.env.BASE_URL.replace(/\/$/, '');
  const width = POSTER_W;
  return [
    iconBlock(icon, 184),
    gap(56),
    textBlock(ctx, 'Dzikir\nPagi & Petang', `800 104px ${UI}`, '#ffffff', 116, { width }),
    gap(40),
    ornament(),
    gap(40),
    textBlock(ctx, AHZAB, `58px ${AR}`, '#ffffff', 118, { rtl: true, width }),
    gap(24),
    textBlock(
      ctx,
      '“Wahai orang-orang yang beriman, ingatlah Allah dengan zikir sebanyak-banyaknya, dan bertasbihlah kepada-Nya pada waktu pagi dan petang.”',
      `italic 400 31px ${UI}`,
      'rgba(255,255,255,0.86)',
      47,
      { width },
    ),
    gap(16),
    textBlock(ctx, 'QS. Al-Ahzab: 41–42', `700 23px ${UI}`, GOLD, 32, { spacing: 3, width }),
    gap(60),
    cta(ctx, host, c.session),
  ];
}

const sum = (blocks: Block[]) => blocks.reduce((h, b) => h + b.height, 0);

function drawApp(ctx: Ctx, c: AppCard, scene: HTMLImageElement | null, icon: HTMLImageElement | null) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  for (const [at, color] of POSTER_SKY[c.session]) sky.addColorStop(at, color);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  const sceneTop = H - SCENE_H;
  pattern(ctx, sceneTop + 200);
  if (c.session === 'petang') stars(ctx, sceneTop);
  if (scene) ctx.drawImage(scene, 0, sceneTop, W, SCENE_H);

  // Centre the content between the top safe line and the top of the hills.
  const blocks = appBlocks(ctx, c, icon);
  const content = sum(blocks);
  const bottom = sceneTop + SCENE_H * 0.24;
  let y = Math.max(SAFE_Y, (SAFE_Y + bottom - content) / 2);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.25)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 4;
  for (const b of blocks) {
    b.draw(ctx, (W - POSTER_W) / 2, y);
    y += b.height;
  }
  ctx.restore();
}

function toPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png'),
  );
}

export async function renderCard(card: Card): Promise<Blob> {
  const [scene, icon] = await Promise.all([
    sceneImage(),
    card.kind === 'app' ? loadImage(`${import.meta.env.BASE_URL}icon-512.png`) : null,
    ready(),
  ]);

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d')!;

  if (card.kind === 'app') {
    canvas.width = W;
    canvas.height = H;
    drawApp(ctx, card, scene, icon);
    return toPng(canvas);
  }

  // Pick the largest type that keeps the panel inside the story's safe area.
  let blocks: Block[] = [];
  if (card.kind === 'reading') {
    for (let ar = 62; ar >= 34; ar -= 2) {
      const tr = Math.max(26, Math.min(34, Math.round(ar * 0.58)));
      blocks = readingBlocks(ctx, card, ar, tr);
      if (sum(blocks) + 2 * (PAD + SAFE_Y) <= H) break;
    }
  } else blocks = finishBlocks(ctx, card);

  const content = sum(blocks);
  canvas.width = W;
  canvas.height = H;

  // Background: the session's sky, with the landscape along the bottom.
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  for (const [at, color] of SKY[card.session]) sky.addColorStop(at, color);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  if (scene) ctx.drawImage(scene, 0, H - SCENE_H, W, SCENE_H);

  // Panel, vertically centred.
  const panelH = content + 2 * PAD;
  const py = Math.max(MARGIN, (H - panelH) / 2);
  ctx.save();
  ctx.shadowColor = 'rgba(20,30,25,0.35)';
  ctx.shadowBlur = 60;
  ctx.shadowOffsetY = 18;
  ctx.fillStyle = 'rgba(255,252,246,0.96)';
  ctx.beginPath();
  ctx.roundRect(MARGIN, py, W - 2 * MARGIN, panelH, 44);
  ctx.fill();
  ctx.restore();

  let y = py + PAD;
  for (const b of blocks) {
    b.draw(ctx, MARGIN + PAD, y);
    y += b.height;
  }

  return toPng(canvas);
}

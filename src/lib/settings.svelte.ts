const KEY = 'dzikir:settings';

export type Theme = 'light' | 'dark';

export const SCALE_MIN = 0.8;
export const SCALE_MAX = 1.8;
const SCALE_STEP = 0.1;

function load(): { theme?: Theme; scale?: number } {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}');
  } catch {
    return {};
  }
}

const saved = load();

export const settings = $state({
  theme: (saved.theme ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) as Theme,
  scale: typeof saved.scale === 'number' ? saved.scale : 1,
});

$effect.root(() => {
  $effect(() => {
    document.documentElement.dataset.theme = settings.theme;
    localStorage.setItem(KEY, JSON.stringify({ theme: settings.theme, scale: settings.scale }));
  });
});

const clamp = (v: number) => Math.round(Math.min(SCALE_MAX, Math.max(SCALE_MIN, v)) * 10) / 10;

export const zoomIn = () => (settings.scale = clamp(settings.scale + SCALE_STEP));
export const zoomOut = () => (settings.scale = clamp(settings.scale - SCALE_STEP));
export const toggleTheme = () => (settings.theme = settings.theme === 'dark' ? 'light' : 'dark');

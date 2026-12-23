const KEY = 'dzikir:settings';

export type Theme = 'light' | 'dark';

export const SCALE_MIN = 0.8;
export const SCALE_MAX = 1.8;
const SCALE_STEP = 0.1;

/** Typefaces offered for the Arabic text; see the [data-arabic] rules in app.css. */
export const ARABIC_FONTS = [
  { id: 'lpmq', name: 'Mushaf Indonesia' },
  { id: 'amiri', name: 'Naskh klasik' },
  { id: 'scheherazade', name: 'Naskh lebar' },
  { id: 'noto', name: 'Naskh modern' },
] as const;
export type ArabicFont = (typeof ARABIC_FONTS)[number]['id'];
const isArabicFont = (v: unknown): v is ArabicFont => ARABIC_FONTS.some((f) => f.id === v);

interface Saved {
  theme?: Theme;
  arabicFont?: string;
  scale?: number;
  showLatin?: boolean;
  showTranslation?: boolean;
  vibrate?: boolean;
  keepAwake?: boolean;
  reminderPagi?: string;
  reminderPetang?: string;
  hijriOffset?: number;
}

function load(): Saved {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}');
  } catch {
    return {};
  }
}

const saved = load();
const isTime = (v: unknown): v is string => typeof v === 'string' && /^\d{2}:\d{2}$/.test(v);

export const settings = $state({
  theme: (saved.theme ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) as Theme,
  scale: typeof saved.scale === 'number' ? saved.scale : 1,
  arabicFont: (isArabicFont(saved.arabicFont) ? saved.arabicFont : 'lpmq') as ArabicFont,
  /** Which of the texts under the Arabic are shown. */
  showLatin: saved.showLatin ?? true,
  showTranslation: saved.showTranslation ?? true,
  /** Haptic feedback on each count. */
  vibrate: saved.vibrate ?? true,
  /** Keep the screen on while a session is open. */
  keepAwake: saved.keepAwake ?? true,
  /** Daily reminder times (HH:MM) for push notifications. */
  reminderPagi: isTime(saved.reminderPagi) ? saved.reminderPagi : '05:00',
  reminderPetang: isTime(saved.reminderPetang) ? saved.reminderPetang : '16:00',
  /** Days added to the computed Hijri date, to follow the local (e.g. Kemenag) calendar. */
  hijriOffset: Number.isInteger(saved.hijriOffset) ? Math.max(-2, Math.min(2, saved.hijriOffset!)) : 0,
});

$effect.root(() => {
  $effect(() => {
    document.documentElement.dataset.theme = settings.theme;
    document.documentElement.dataset.arabic = settings.arabicFont;
    localStorage.setItem(KEY, JSON.stringify($state.snapshot(settings)));
  });
});

const clamp = (v: number) => Math.round(Math.min(SCALE_MAX, Math.max(SCALE_MIN, v)) * 10) / 10;

export const zoomIn = () => (settings.scale = clamp(settings.scale + SCALE_STEP));
export const zoomOut = () => (settings.scale = clamp(settings.scale - SCALE_STEP));
export const toggleTheme = () => (settings.theme = settings.theme === 'dark' ? 'light' : 'dark');

/** Short haptic tap, if the device supports it and the user has not turned it off. */
export function buzz(pattern: number | number[]) {
  if (settings.vibrate) navigator.vibrate?.(pattern);
}

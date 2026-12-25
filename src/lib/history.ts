import type { Session } from './types';

/**
 * Which days each session was read to the end, so the home screen can mark
 * today's sessions as done and show a streak. Stored locally as day keys
 * ("YYYY-MM-DD"), newest last.
 */
export type History = Record<Session, string[]>;

const KEY = 'dzikir:history';
/** Days kept per session; more than enough for any streak worth showing. */
const KEEP = 400;
/**
 * A dzikir day starts at 03:00, like the pagi window on the home screen, so
 * dzikir petang read after midnight still counts for the evening before.
 */
const DAY_START_HOURS = 3;

const pad = (n: number) => String(n).padStart(2, '0');

/** The dzikir day `d` falls in, as a local "YYYY-MM-DD" key. */
export function dayKey(d: Date): string {
  const t = new Date(d);
  t.setHours(t.getHours() - DAY_START_HOURS);
  return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`;
}

/** When the dzikir day `d` falls in ends: the next 03:00 local time. */
export function dayEnd(d: Date): Date {
  const t = new Date(d);
  if (t.getHours() >= DAY_START_HOURS) t.setDate(t.getDate() + 1);
  t.setHours(DAY_START_HOURS, 0, 0, 0);
  return t;
}

/** The key of the day before `key`. */
function previousDay(key: string): string {
  const [y, m, d] = key.split('-').map(Number);
  // Noon keeps daylight-saving shifts from landing on the wrong date.
  const t = new Date(y, m - 1, d - 1, 12);
  return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`;
}

export function loadHistory(): History {
  try {
    const h = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    const days = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
    return { pagi: days(h.pagi), petang: days(h.petang) };
  } catch {
    return { pagi: [], petang: [] };
  }
}

/** Records that `session` was finished at `when` (once per day). */
export function markDone(session: Session, when = new Date()) {
  const h = loadHistory();
  const key = dayKey(when);
  if (h[session].includes(key)) return;
  h[session] = [...h[session], key].sort().slice(-KEEP);
  try {
    localStorage.setItem(KEY, JSON.stringify(h));
  } catch {
    /* storage full or blocked; the mark is a nicety */
  }
}

export const doneOn = (days: string[], when: Date) => days.includes(dayKey(when));

/**
 * Consecutive days read up to today. A streak that reached yesterday still
 * counts while today's reading is pending, so it does not drop to 0 each morning.
 */
export function streak(days: string[], when: Date): number {
  const set = new Set(days);
  let key = dayKey(when);
  if (!set.has(key)) key = previousDay(key);
  let n = 0;
  while (set.has(key)) {
    n++;
    key = previousDay(key);
  }
  return n;
}

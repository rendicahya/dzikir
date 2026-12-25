import { flushSync } from 'svelte';
import type { Session } from './types';
import { loadProgress, clearProgress } from './progress';

/**
 * Minimal hash router (GitHub Pages has no SPA fallback).
 *   #/            home
 *   #/pagi/3      third reading of dzikir pagi
 *   #/pagi/selesai  completion screen
 *   #/waktu       when to read the dzikir
 */
export interface Route {
  session: Session | null;
  /** 0-based reading index; `null` means the completion screen. */
  index: number | null;
  /** A page outside the sessions. */
  page?: 'waktu' | null;
}

function parse(hash: string): Route {
  if (/^#\/waktu\/?$/.test(hash)) return { session: null, index: 0, page: 'waktu' };
  const m = hash.match(/^#\/(pagi|petang)(?:\/(\d+|selesai))?\/?$/);
  if (!m) return { session: null, index: 0, page: null };
  const session = m[1] as Session;
  if (m[2] === 'selesai') return { session, index: null, page: null };
  return { session, index: Math.max(0, Number(m[2] ?? 1) - 1), page: null };
}

function format(r: Route): string {
  if (r.page) return `#/${r.page}`;
  if (!r.session) return '#/';
  return `#/${r.session}/${r.index === null ? 'selesai' : r.index + 1}`;
}

export const route = $state<Route>(parse(location.hash));

window.addEventListener('hashchange', () => Object.assign(route, parse(location.hash)));

/**
 * Entering a session from home pushes a history entry (so the phone's back
 * button returns home); stepping between readings replaces it.
 */
export function navigate(next: Route, { replace = false } = {}) {
  const url = format(next);
  if (replace) history.replaceState(history.state, '', url);
  else history.pushState(null, '', url);
  Object.assign(route, { page: null }, next);
}

export function goHome() {
  // Prefer going back so history does not pile up with home/session pairs.
  if (history.state?.fromHome) history.back();
  else navigate({ session: null, index: 0 });
}

/**
 * Opens a session where it was left off in this sitting, or from the start.
 * A finished session starts over.
 */
export function startSession(session: Session) {
  const saved = loadProgress(session);
  let index = 0;
  if (saved && saved.index !== null) index = saved.index;
  else if (saved) clearProgress(session);
  history.pushState({ fromHome: true, resumed: index > 0 }, '', format({ session, index }));
  Object.assign(route, { session, index, page: null });
}

let opening = false;

/**
 * Opens a session from home: the tapped half grows into the reader's backdrop,
 * then the reading card rises (styled under "Home to reader" in app.css).
 * Browsers without view transitions, and people who prefer less motion, switch at once.
 */
export function openFromHome(session: Session, half: HTMLElement) {
  if (opening) return;
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    startSession(session);
    return;
  }
  opening = true;
  half.style.setProperty('view-transition-name', 'session');
  const transition = document.startViewTransition(() => {
    opening = false;
    flushSync(() => startSession(session));
  });
  // Rejects when the browser skips the animation; the reader is open either way.
  transition.ready.catch(() => {});
}

export function openTimes() {
  const next: Route = { session: null, index: 0, page: 'waktu' };
  history.pushState({ fromHome: true }, '', format(next));
  Object.assign(route, next);
}

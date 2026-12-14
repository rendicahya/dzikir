import type { Session } from './types';

/**
 * Minimal hash router (GitHub Pages has no SPA fallback).
 *   #/            home
 *   #/pagi/3      third reading of dzikir pagi
 *   #/pagi/selesai  completion screen
 */
export interface Route {
  session: Session | null;
  /** 0-based reading index; `null` means the completion screen. */
  index: number | null;
}

function parse(hash: string): Route {
  const m = hash.match(/^#\/(pagi|petang)(?:\/(\d+|selesai))?\/?$/);
  if (!m) return { session: null, index: 0 };
  const session = m[1] as Session;
  if (m[2] === 'selesai') return { session, index: null };
  return { session, index: Math.max(0, Number(m[2] ?? 1) - 1) };
}

function format(r: Route): string {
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
  Object.assign(route, next);
}

export function goHome() {
  // Prefer going back so history does not pile up with home/session pairs.
  if (history.state?.fromHome) history.back();
  else navigate({ session: null, index: 0 });
}

export function startSession(session: Session) {
  history.pushState({ fromHome: true }, '', format({ session, index: 0 }));
  Object.assign(route, { session, index: 0 });
}

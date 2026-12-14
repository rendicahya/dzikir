import type { Session } from './types';

/**
 * Where the reader left off in a session, so reopening it resumes on the same
 * reading with the same counts. Progress older than MAX_AGE belongs to an
 * earlier sitting and is ignored.
 */
export interface Progress {
  /** 0-based reading index; `null` once the session was finished. */
  index: number | null;
  counts: Record<number, number>;
  /** Furthest reading index reached (readings before it count as read). */
  furthest: number;
  /** Last update, ms since epoch. */
  at: number;
}

const key = (session: Session) => `dzikir:progress:${session}`;
const MAX_AGE = 10 * 60 * 60 * 1000;

export function loadProgress(session: Session): Progress | null {
  try {
    const p = JSON.parse(localStorage.getItem(key(session)) ?? 'null') as Progress | null;
    if (!p || typeof p.at !== 'number' || Date.now() - p.at > MAX_AGE) return null;
    return { index: p.index ?? null, counts: p.counts ?? {}, furthest: p.furthest ?? 0, at: p.at };
  } catch {
    return null;
  }
}

export function saveProgress(session: Session, p: Omit<Progress, 'at'>) {
  try {
    localStorage.setItem(key(session), JSON.stringify({ ...p, at: Date.now() }));
  } catch {
    /* storage full or blocked; resuming is a nicety */
  }
}

export function clearProgress(session: Session) {
  localStorage.removeItem(key(session));
}

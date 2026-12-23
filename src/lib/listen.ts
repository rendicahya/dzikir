/**
 * Decisions of the listening mode (Putar otomatis), which recites one reading
 * after another and keeps the count along the way.
 */

/** Readings repeated more often than this are recited once, then left for the reader to count. */
export const MAX_AUTO_REPEAT = 10;

export interface AfterPlay {
  /** Play it again, go on to the next reading, or wait for the reader to finish the count. */
  action: 'repeat' | 'next' | 'wait';
  count: number;
}

/** What to do when the recitation of a reading has just ended, with `count` repetitions done before it. */
export function afterPlay(repeat: number, count: number): AfterPlay {
  if (count >= repeat) return { action: 'next', count };
  if (repeat > MAX_AUTO_REPEAT) return { action: 'wait', count };
  const n = count + 1;
  // A reading said once has no counter, so there is nothing to record.
  if (repeat <= 1) return { action: 'next', count };
  return { action: n >= repeat ? 'next' : 'repeat', count: n };
}

/** The next reading that has a recording (`null` = none left), and the ones without passed on the way. */
export function nextAudible(items: { audio?: string[] }[], from: number): { index: number | null; passed: number[] } {
  const passed: number[] = [];
  for (let i = from + 1; i < items.length; i++) {
    if (items[i].audio) return { index: i, passed };
    passed.push(i);
  }
  return { index: null, passed };
}

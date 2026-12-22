import { describe, expect, it } from 'vitest';
import pagi from './pagi.json';
import petang from './petang.json';
import type { Dzikir } from '../lib/types';

// Every reading with audio sync must split into as many Arabic, Latin and
// translation phrases as it has sync points, or the Reader drops the highlight.
describe.each([
  ['pagi', pagi as Dzikir[]],
  ['petang', petang as Dzikir[]],
])('%s sync', (_, list) => {
  for (const d of list.filter((d) => d.sync)) {
    it(`#${d.id} ${d.title}`, () => {
      const n = d.sync!.length;
      expect(d.arabic.split('٠').length).toBe(n);
      expect(d.latin.split(/(?<=[.,;!?])\s+/).length).toBe(n);
      if (n > 1) {
        expect(d.translationParts?.length).toBe(n);
        expect(d.translationParts!.join(' ')).toBe(d.translation);
      }
    });
  }
});

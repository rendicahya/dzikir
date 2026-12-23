import { describe, expect, it } from 'vitest';
import { afterPlay, nextAudible } from './listen';

describe('afterPlay', () => {
  it('goes on after a reading said once', () => {
    expect(afterPlay(1, 0).action).toBe('next');
  });

  it('repeats until the target, counting each time', () => {
    expect(afterPlay(3, 0)).toEqual({ action: 'repeat', count: 1 });
    expect(afterPlay(3, 1)).toEqual({ action: 'repeat', count: 2 });
    expect(afterPlay(3, 2)).toEqual({ action: 'next', count: 3 });
  });

  it('goes on without counting past a target already reached', () => {
    expect(afterPlay(3, 3)).toEqual({ action: 'next', count: 3 });
    expect(afterPlay(100, 100)).toEqual({ action: 'next', count: 100 });
  });

  it('leaves long counts to the reader', () => {
    expect(afterPlay(10, 0).action).toBe('repeat');
    expect(afterPlay(100, 0)).toEqual({ action: 'wait', count: 0 });
  });
});

describe('nextAudible', () => {
  const items = [{ audio: ['a'] }, {}, {}, { audio: ['b'] }, {}];

  it('passes over readings without a recording and reports them', () => {
    expect(nextAudible(items, 0)).toEqual({ index: 3, passed: [1, 2] });
  });

  it('reports the end', () => {
    expect(nextAudible(items, 3)).toEqual({ index: null, passed: [4] });
  });
});

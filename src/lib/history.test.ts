import { describe, expect, it } from 'vitest';
import { dayKey, doneOn, streak } from './history';

describe('dayKey', () => {
  it('counts the hours after midnight as the day before', () => {
    expect(dayKey(new Date(2026, 11, 21, 2, 59))).toBe('2026-12-20');
    expect(dayKey(new Date(2026, 11, 21, 3, 0))).toBe('2026-12-21');
    expect(dayKey(new Date(2027, 0, 1, 1, 0))).toBe('2026-12-31');
  });
});

describe('streak', () => {
  const now = new Date(2026, 11, 21, 8, 0);

  it('counts back from today', () => {
    expect(streak(['2026-12-19', '2026-12-20', '2026-12-21'], now)).toBe(3);
  });

  it('keeps yesterday’s streak while today is pending', () => {
    expect(streak(['2026-12-19', '2026-12-20'], now)).toBe(2);
    expect(doneOn(['2026-12-19', '2026-12-20'], now)).toBe(false);
  });

  it('breaks on a missed day', () => {
    expect(streak(['2026-12-18', '2026-12-21'], now)).toBe(1);
    expect(streak(['2026-12-18', '2026-12-19'], now)).toBe(0);
  });

  it('crosses month and year ends', () => {
    expect(streak(['2026-12-30', '2026-12-31', '2027-01-01'], new Date(2027, 0, 1, 9))).toBe(3);
  });
});

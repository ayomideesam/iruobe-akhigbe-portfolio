import { describe, expect, it } from 'vitest';
import { RUSH_LENGTH, canRush, rushAt } from './rush';

describe('rushing the clock', () => {
  const left = (11 * 3600 + 29 * 60 + 2) * 1000;
  const run = Array.from({ length: Math.ceil(RUSH_LENGTH / 20) }, (_, i) => rushAt(left, i * 20));

  it('should start from the real time, race down to 1 and never touch 0, because it is not midnight', () => {
    const shown = run.map(r => Math.ceil((r?.left ?? NaN) / 1000)), low = shown.indexOf(1);
    expect(shown[0]).toBe(left / 1000);
    expect(shown.slice(0, low + 1)).toEqual([...shown.slice(0, low + 1)].sort((a, b) => b - a));
    expect(Math.min(...shown)).toBe(1);
  });

  it('should count 5, 4, 3, 2, 1 one at a time, slowly enough not to flash more than three times a second', () => {
    const counts = run.filter(r => r?.act === 'count').map(r => Math.ceil((r?.left ?? 0) / 1000));
    expect([...new Set(counts)]).toEqual([5, 4, 3, 2, 1]);
    for (const n of [5, 4, 3, 2, 1]) expect(counts.filter(c => c === n).length * 20).toBeGreaterThanOrEqual(334);
  });

  it('should end by winding back up to the real time', () => {
    const back = run.filter(r => r?.act === 'back').map(r => r?.left ?? 0);
    expect(back).toEqual([...back].sort((a, b) => a - b));
    expect(back.at(-1)).toBeGreaterThan(left * .5);
    expect(rushAt(left, RUSH_LENGTH)).toBeNull();
  });

  it('should leave the last minute of the year alone', () => {
    expect(canRush(61_000)).toBe(true);
    expect(canRush(60_000)).toBe(false);
    expect(canRush(-1)).toBe(false);
  });
});

import { describe, expect, it } from 'vitest';
import { litPart, moonMask, moonTurn, moonUp } from './moon';

const at = (utc: string) => new Date(`${utc}:00Z`);
/** Published times of the phases, December 2026 and January 2027. */
const PHASES: readonly (readonly [string, number])[] = [
  ['2026-12-01T06:08', 270], ['2026-12-09T00:52', 0], ['2026-12-17T05:42', 90], ['2026-12-24T01:28', 180], ['2026-12-30T18:59', 270], ['2027-01-07T20:24', 0], ['2027-01-22T12:17', 180]
];

describe('the real moon', () => {
  it.each(PHASES)('should agree with the almanac at %s', (utc, turn) => {
    const off = Math.abs((moonTurn(at(utc)) - turn + 540) % 360 - 180);
    expect(off).toBeLessThan(1.2); // the moon gains a degree in two hours
  });

  it('should be dark at new moon, half at the quarters and whole at full moon', () => {
    expect([0, 90, 180, 270].map(t => +litPart(t).toFixed(3))).toEqual([0, .5, 1, .5]);
  });

  it('should rise at midnight at the last quarter, at dusk when full, and go down at midnight at the first quarter', () => {
    const up = (turn: number) => Array.from({ length: 24 }, (_, h) => h).filter(h => moonUp(h, turn));
    expect(up(270)).toContain(3); expect(up(270)).not.toContain(22);
    expect(up(180)).toContain(20); expect(up(180)).toContain(4); expect(up(180)).not.toContain(12);
    expect(up(90)).toContain(20); expect(up(90)).not.toContain(2);
    expect(up(0)).not.toContain(0);
  });

  it('should climb to its highest halfway through its arc', () => {
    const [rise, top, set] = [19, .4, 5.8].map(h => moonUp(h, 180)!);
    expect(top.climb).toBeGreaterThan(.98);
    expect(rise.arc).toBeLessThan(-70); expect(Math.abs(top.arc)).toBeLessThan(10); expect(set.arc).toBeGreaterThan(70);
  });

  it('should cut the photograph to the lit part, and the other way round while it wanes', () => {
    expect(decodeURIComponent(moonMask(45))).not.toContain('scale(-1');
    expect(decodeURIComponent(moonMask(315))).toContain('scale(-1');
    expect(moonMask(45)).not.toBe(moonMask(135));
  });
});

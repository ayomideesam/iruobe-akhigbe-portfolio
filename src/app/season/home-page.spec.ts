import { describe, expect, it } from 'vitest';
import { CLOCK_IN, MIDNIGHT, clockAt, crossesMidnight, leapTo, moonAt, nightAt, sayingsFor } from './home-night';

describe('festive Home page', () => {
  it('should run one night from seven in the evening to seven in the morning', () => {
    expect([0, MIDNIGHT, 1].map(clockAt)).toEqual(['19:00', '00:00', '07:00']);
    expect(clockAt(-1)).toBe('19:00');
    expect(clockAt(4)).toBe('07:00');
  });

  it('should move the clock in steps a reader can follow', () => {
    for (let t = 0; t <= 1; t += .013) expect(+clockAt(t).slice(3) % 5, clockAt(t)).toBe(0);
  });

  it('should strike midnight on the way down only', () => {
    expect(crossesMidnight(.3, .5)).toBe(true);
    expect(crossesMidnight(.5, .3)).toBe(false);
    expect(crossesMidnight(.5, .6)).toBe(false);
  });

  it('should bring the moon up, over and down again', () => {
    const [rise, top, set] = [0, .5, 1].map(moonAt);
    expect(top).toBeLessThan(rise);
    expect(top).toBeLessThan(set);
    expect(moonAt(-1)).toBe(rise);
  });

  it('should be day before the first project and after the last panel, and never leave the range between', () => {
    expect(nightAt(900, 5000, 700)).toBeLessThan(0);
    expect(nightAt(-2000, 2000, 700)).toBeGreaterThan(0);
    expect(nightAt(-4000, 100, 700)).toBeGreaterThanOrEqual(1);
  });

  it('should never let the cat land on the window that is closing', () => {
    for (let from = 0; from < 3; from++) expect(leapTo(from, 3)).not.toBe(from);
    expect(leapTo(0, 1)).toBe(0); // one window in the row: it jumps up and comes down on the new one
  });

  it('should have something to say on every day of the season, and nothing after it', () => {
    for (const day of ['2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03', '2027-01-04']) {
      const say = sayingsFor(day)!;
      expect(say.midnight, day).toBeTruthy();
      expect(say.morning, day).toBeTruthy();
    }
    expect(sayingsFor('2027-01-04')!.midnight).not.toMatch(/christmas|new year/i);
    expect(sayingsFor('2027-01-05')).toBeNull();
    expect(CLOCK_IN).toBeGreaterThan(MIDNIGHT);
  });
});

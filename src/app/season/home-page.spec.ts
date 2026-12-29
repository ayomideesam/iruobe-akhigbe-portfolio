import { describe, expect, it } from 'vitest';
import { CLOCK_IN, MIDNIGHT, POSE, Perch, clockAt, crossesMidnight, leapBeats, leapTo, moonAt, nightAt, sayingsFor } from './home-night';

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
    let at: Perch = { slot: 0, facing: 1 };
    const visited = [0];
    for (let i = 0; i < 6; i++) {
      const next = leapTo(at, 3);
      expect(next.slot - at.slot).toBe(at.facing); // the neighbour on the side it lies on
      visited.push((at = next).slot);
    }
    expect(visited).toEqual([0, 1, 2, 1, 0, 1, 2]);
    expect(leapTo({ slot: 0, facing: 1 }, 1)).toEqual({ slot: 0, facing: -1 }); // one window in the row: it comes down on the new one
  });

  it('should turn the cat round when the screen changed and there is no window on the side it faces', () => {
    expect(leapTo({ slot: 0, facing: -1 }, 3).slot).toBe(1); // a phone turned on its side: one column became three
    expect(leapTo({ slot: 1, facing: 1 }, 2).slot).toBe(0); // three columns became two
  });

  it('should get the cat to its feet before it jumps, and lie it down only where it stops', () => {
    for (const [leap, run] of [[280, 420], [-280, -420], [-110, 0]]) {
      const beats = leapBeats(leap, run), up = beats.findIndex(b => b.y > 0);
      expect(beats.slice(0, up).map(b => b.pose)).toEqual([POSE.lie, POSE.stand, POSE.crouch]);
      expect(beats.filter(b => b.y > 0).every(b => b.pose !== POSE.lie)).toBe(true);
      expect(beats.at(-1)).toMatchObject({ pose: POSE.lie, x: leap + run, y: 0 });
      expect(beats.slice(0, up).reduce((ms, b) => ms + b.ms, 0)).toBeLessThan(320); // the window is gone by then
    }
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

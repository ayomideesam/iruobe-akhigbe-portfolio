import { describe, expect, it } from 'vitest';
import { STRAY, firefly, fireflyAt, outAt, shown } from './fireflies';

const dice = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const some = (sits = false) => Array.from({ length: 40 }, (_, i) => firefly(500, 700, 80, i / 40, sits, dice((i + 1) * 104729)));

describe('fireflyAt()', () => {
  it('should never fly faster than fireflies were measured to, .3 m/s, and still get about', () => {
    for (const f of some()) {
      let top = 0;
      for (let t = 0; t < 120; t += .1) { const a = fireflyAt(f, t), b = fireflyAt(f, t + .1); top = Math.max(top, Math.hypot(b.x - a.x, b.y - a.y) / .1 / f.metre); }
      expect(top).toBeLessThan(.3); expect(top).toBeGreaterThan(.1);
    }
  });

  it('should stay low over the water and near its place', () => {
    for (const f of some()) for (let t = 0; t < 200; t += 1.3) {
      const { x, y } = fireflyAt(f, t), high = (f.line - y) / f.metre;
      expect(high).toBeGreaterThan(.1); expect(high).toBeLessThan(2.4);
      expect(Math.abs(x - f.x)).toBeLessThanOrEqual(STRAY[0] * f.metre);
    }
  });

  it('should give short single flashes with dark in between, and never in step', () => {
    for (const f of some()) {
      const lit = Array.from({ length: 4000 }, (_, i) => fireflyAt(f, i / 100).light > .5), flashes = lit.filter((on, i) => on && !lit[i - 1]).length;
      expect(flashes / 40).toBeGreaterThan(.8); expect(flashes / 40).toBeLessThan(1.5);
      expect(lit.filter(Boolean).length / 4000).toBeLessThan(.3);
    }
    expect(new Set(some().map(f => f.every)).size).toBe(40);
  });

  it('should flash more slowly from a perch, and not move', () => {
    for (const f of some(true)) { expect(1 / f.every).toBeLessThan(.8); expect(1 / f.every).toBeGreaterThan(.2); expect(fireflyAt(f, 9).x).toBe(500); expect(fireflyAt(f, 9).y).toBe(fireflyAt(f, 40).y); }
  });
});

describe('outAt()', () => {
  it('should be night only: from dusk, through midnight, until just before the light', () => {
    for (const day of [6, 9, 12, 15, 18.4]) expect(outAt(day)).toBe(0);
    expect(outAt(19.5)).toBe(1); expect(outAt(22)).toBe(1);
    for (const late of [0, 1, 3, 4.5]) { expect(outAt(late)).toBeGreaterThanOrEqual(.6 - 1e-9); expect(outAt(late)).toBeLessThan(1); }
  });

  it('should bring them out one by one', () => {
    const flies = some(), n = (hour: number) => flies.filter(f => shown(f, outAt(hour)) > 0).length;
    expect(n(18)).toBe(0); expect(n(18.9)).toBeGreaterThan(5); expect(n(18.9)).toBeLessThan(35); expect(n(20)).toBe(40);
  });
});

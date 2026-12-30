import { describe, expect, it } from 'vitest';
import { CANOE, Crossing, canoeAt } from './canoe';

const desktop: Crossing = { w: 1440, horizon: 672, near: 758, buoy: 180, behind: [719, 758, 714], bridge: 1240 };
const phone: Crossing = { w: 390, horizon: 694, near: 744, buoy: 113, behind: [754, 730], bridge: 330 };
const crossing = (c: Crossing) => Array.from({ length: 300 }, (_, t) => canoeAt(t, c));

describe('canoeAt()', () => {
  it.each([['a desktop', desktop], ['a phone', phone]])('should cross %s from beyond the left edge to beyond the right one, and never turn back', (_, c) => {
    const first = crossing(c).slice(0, crossing(c).indexOf(null)), xs = first.map(p => p!.x), last = first[first.length - 1]!;
    expect(xs[0] + first[0]!.hull / 2).toBeLessThanOrEqual(0);
    expect(last.x - last.hull / 2).toBeGreaterThan(c.w - 25); // the next second takes it out of sight
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
  });

  it.each([['a desktop', desktop], ['a phone', phone]])('should stay behind the buoys and the tree on %s, and off the far shore', (_, c) => {
    for (const p of crossing(c)) if (p) {
      expect(p.line).toBeLessThan(Math.min(...c.behind));
      expect(p.line).toBeGreaterThan(c.horizon + 5);
    }
  });

  it('should be further out, and smaller, by the bridge', () => {
    const all = crossing(desktop).filter(p => p !== null), start = all[0], bridge = all.find(p => p.x >= desktop.bridge)!;
    expect(bridge.line).toBeLessThan(start.line);
    expect(bridge.hull).toBeLessThan(start.hull);
  });

  it('should wait before the first crossing, and leave the water empty between two', () => {
    expect(canoeAt(-1, desktop)).toBeNull();
    const all = crossing(desktop), gone = all.indexOf(null), back = all.findIndex((p, t) => t > gone && p !== null);
    expect(back - gone).toBeGreaterThanOrEqual(15);
  });

  it('should go no faster than a loaded canoe, about a metre a second', () => {
    for (const c of [desktop, phone]) {
      const [a, b] = [canoeAt(20, c)!, canoeAt(30, c)!], metre = a.hull / 5.6;
      expect((b.x - a.x) / 10 / metre).toBeLessThan(1);
    }
  });

  it('should have a picture for every step of the stroke', () => {
    expect(CANOE.columns * (CANOE.w + CANOE.gap * 2)).toBeLessThanOrEqual(4096); // the widest picture a small phone takes
    expect(CANOE.frames % CANOE.rate).toBe(0);
  });
});

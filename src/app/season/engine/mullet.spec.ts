import { describe, expect, it } from 'vitest';
import { Lagoon, Leap, MULLET, leapAt, mulletAt, openRun, room, run, surface, wait, shoal, shoalWait } from './mullet';

const leap: Leap = { at: 0, x: 500, line: 700, metre: 70, way: 1, up: 3.8, along: 1.6 };
/** The same numbers every time, spread over 0 to 1. */
const dice = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

describe('mulletAt()', () => {
  it('should start and end under the surface, and be above it in between', () => {
    const [out, back] = surface(leap), y = (t: number) => mulletAt(t, leap)!.y;
    expect(y(0)).toBeGreaterThan(leap.line);
    expect(y(out)).toBeCloseTo(leap.line); expect(y(back)).toBeCloseTo(leap.line);
    expect(y((out + back) / 2)).toBeLessThan(leap.line - leap.metre * .4);
    expect(mulletAt(-.01, leap)).toBeNull(); expect(mulletAt(1, leap)).toBeNull();
  });

  it('should fall as fast as real things fall', () => {
    const y = (t: number) => mulletAt(t, leap)!.y, h = .1;
    expect((y(.3 + h) - 2 * y(.3) + y(.3 - h)) / h ** 2 / leap.metre).toBeCloseTo(9.8);
  });

  it.each([1, -1] as const)('should leave nose up and come back nose down, going %s', way => {
    const at = (t: number) => mulletAt(t, { ...leap, way })!;
    expect(at(.05).angle * way).toBeLessThan(-.6); // y points down, so up is negative
    expect(at(.72).angle * way).toBeGreaterThan(.4);
    expect((at(.5).x - at(.1).x) * way).toBeGreaterThan(0);
  });

  it('should go through every pose once, in order', () => {
    const poses = Array.from({ length: 77 }, (_, i) => mulletAt(i / 100, leap)!.pose);
    expect(poses).toEqual([...poses].sort((a, b) => a - b));
    expect(new Set(poses).size).toBe(MULLET.poses);
  });
});

describe('run()', () => {
  it('should be one to three leaps, one after the other, each lower than the last', () => {
    for (let seed = 1; seed < 60; seed++) {
      const leaps = run(leap, dice(seed * 7919));
      expect(leaps.length).toBeGreaterThanOrEqual(1); expect(leaps.length).toBeLessThanOrEqual(3);
      leaps.slice(1).forEach((l, i) => { expect(l.up).toBeLessThan(leaps[i].up); expect(l.at).toBeGreaterThan(leaps[i].at + 2 * leaps[i].up / 9.8); });
    }
  });
});

describe('openRun()', () => {
  const water: Lagoon = { w: 1440, horizon: 578, near: 666, bottom: 1000, metre: 71, taken: [{ x: 100, y: 200, w: 600, h: 700 }, { x: 848, y: 685, w: 360, h: 95 }] };

  it('should keep off the words and the buttons, and stay on the screen', () => {
    for (let seed = 1; seed < 80; seed++) {
      const leaps = openRun(5, water, dice(seed * 104729));
      if (!leaps) continue;
      const a = room(leaps);
      expect(a.x).toBeGreaterThan(0); expect(a.x + a.w).toBeLessThan(water.w);
      for (const b of water.taken) expect(a.x + a.w < b.x || a.x > b.x + b.w || a.y + a.h < b.y || a.y > b.y + b.h).toBe(true);
    }
  });

  it('should leap in front of the raft, never behind it', () => {
    const raft = { x: 0, y: 0, w: 1440, h: 2000, behind: 690 };
    for (let seed = 1; seed < 40; seed++) openRun(0, { ...water, taken: [raft] }, dice(seed * 7919))?.forEach(l => expect(l.line).toBeGreaterThan(690));
  });

  it('should give up when there is no open water', () => {
    expect(openRun(0, { ...water, taken: [{ x: 0, y: 0, w: 1440, h: 2000 }] }, dice(7))).toBeNull();
  });
});

describe('a touch and the hours', () => {
  it('should send a fish from the edge of the screen towards the middle', () => {
    expect(leapAt(0, 20, 700, 60, 390, dice(3)).way).toBe(1);
    expect(leapAt(0, 370, 700, 60, 390, dice(3)).way).toBe(-1);
  });

  it('should leap often', () => { expect(wait(() => 1)).toBeLessThan(20); });
});

describe('shoal()', () => {
  const water: Lagoon = { w: 1440, horizon: 578, near: 666, bottom: 1000, metre: 71, taken: [{ x: 100, y: 200, w: 600, h: 700 }] };

  it('should leap far out, small, in open water, and never two at the same moment', () => {
    for (let seed = 1; seed < 80; seed++) {
      const fish = shoal(9, water, dice(seed * 104729));
      if (fish.length) expect(fish.length).toBeGreaterThan(1);
      expect(new Set(fish.map(f => f.at)).size).toBe(fish.length);
      for (const f of fish) {
        expect(f.line).toBeGreaterThan(water.horizon + 10); expect(f.line).toBeLessThan(water.horizon + 88 * .6);
        expect(f.metre).toBeLessThan(40);
        const a = room([f]);
        expect(a.x + a.w < 100 || a.x > 700).toBe(true);
      }
    }
  });

  it('should come more often than the near fish', () => { expect(shoalWait(0, () => 1)).toBeLessThan(wait(() => 0)); });
  it('should be busier at night', () => { for (const r of [0, .5, 1]) expect(shoalWait(1, () => r)).toBeLessThan(shoalWait(0, () => r)); });
});

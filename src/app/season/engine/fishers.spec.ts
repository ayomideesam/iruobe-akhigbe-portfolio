import { describe, expect, it } from 'vitest';
import { canoeAt } from './canoe';
import {
  CATCH, FISHERS, FishingWater, HOME, Luck, NET_IN, NET_OUT, STROKE_PAIR, arrival, atWork, besideThem, castAt, fishingSpot, inStroke, inward,
  luckOf, outing, packing, paddling, patience, placeOf, rowing, sooner, throwsAt,
} from './fishers';

/** Real measurements of the page: with the tree, and from 5 January without it. */
const WATERS: Record<string, FishingWater> = {
  'a desktop with the tree': { w: 1440, horizon: 672, near: 758, metre: 71.5, taken: [[0, 685], [883, 1440]] },
  'a desktop': { w: 1440, horizon: 551, near: 637, metre: 71.5, taken: [[0, 685], [1197, 1253]] },
  'a tablet': { w: 820, horizon: 691, near: 813, metre: 60, taken: [[0, 390], [482, 520], [694, 732]] },
  'a phone with the tree': { w: 390, horizon: 694, near: 743, metre: 60, taken: [[36, 88], [73, 317]] },
  'a phone': { w: 390, horizon: 659, near: 717, metre: 60, taken: [[35, 89]] },
  'the smallest phone': { w: 320, horizon: 472, near: 510, metre: 60, taken: [[30, 72]] }
};

describe('fishingSpot()', () => {
  it.each(Object.entries(WATERS))('should keep the boy with the net in open water on %s', (_, water) => {
    const spot = fishingSpot(water)!, { left, right } = spot.net;
    expect(right).toBeLessThanOrEqual(water.w);
    for (const [from, to] of water.taken) expect(right <= from || left >= to).toBe(true);
  });

  it.each(Object.entries(WATERS))('should lie further out than the buoys and nearer than the canoe on %s', (_, water) => {
    const { line } = fishingSpot(water)!, depth = water.near - water.horizon;
    const far = canoeAt(60, { ...water, buoy: 150, behind: [water.near], bridge: water.w * .86 })!;
    expect(line).toBeLessThan(water.horizon + depth * .42);
    expect(line).toBeGreaterThan(far.line);
  });

  it('should show the whole boat wherever there is room for it', () => {
    const { x, hull, net } = fishingSpot(WATERS['a desktop'])!;
    expect(x - hull / 2).toBeGreaterThan(685);
    expect(net.right).toBeLessThan(1197);
  });

  it('should draw the boat to the scale of the water it lies on', () => {
    const water = WATERS['a desktop'], { line, hull } = fishingSpot(water)!;
    expect(hull / FISHERS.metres).toBeCloseTo(water.metre * (line - water.horizon) / (water.near - water.horizon), 1);
  });

  it('should stay away when nothing but a sliver of water is free', () => {
    expect(fishingSpot({ w: 820, horizon: 790, near: 912, metre: 60, taken: [[0, 390], [409, 818]] })).toBeNull();
  });
});

describe('atWork()', () => {
  it('should be by daylight only: small boats are off the lagoon before dark', () => {
    expect([5, 6.5, 19, 23, 0].some(atWork)).toBe(false);
    expect([7.5, 12, 17.5].every(atWork)).toBe(true);
  });
});

describe('castAt()', () => {
  const steps = patience(() => 0), start = throwsAt(steps);
  const film = (n: number) => { const all: number[] = []; for (let t = 0, p = castAt(0, n); p !== null; t += 1 / 60, p = castAt(t, n)) all.push(p); return all; };

  it('should show pictures that are in the file, and all of the cast', () => {
    const shown = new Set(film(steps));
    for (const p of shown) expect(p >= 0 && p < FISHERS.frames).toBe(true);
    for (let i = 0; i < 60; i++) expect(shown.has(i)).toBe(true);
    expect(FISHERS.columns * (FISHERS.w + FISHERS.gap * 2)).toBeLessThanOrEqual(4096); // the widest picture a small phone takes
  });

  it('should never jump: each picture follows from the one before it', () => {
    const beside = 65; // the paddle is beside its owner here, as it is where the cast begins and ends
    for (const n of [0, .3, .5, .7, .99].map(r => patience(() => r))) film(n).reduce((a, b) => {
      expect(Math.abs(a - b) <= 1 || Math.abs(a - beside) <= 1 && b === 0).toBe(true);
      return b;
    });
    expect(paddling(0)).toBe(beside);
  });

  it('should throw in about two seconds, and take longer to haul the net in', () => {
    expect(NET_IN).toBeGreaterThan(1.5);
    expect(NET_IN).toBeLessThan(2.5);
    expect(NET_OUT - NET_IN).toBeGreaterThan(6);
    expect(castAt(start + NET_IN + .01, steps)).toBe(22);
  });
});

describe('castAt() with a catch', () => {
  const film = (luck: Luck | null) => { const all: number[] = []; for (let t = throwsAt(44), p = castAt(t, 44, luck); p !== null; t += 1 / 60, p = castAt(t, 44, luck)) if (p !== all.at(-1)) all.push(p); return all; };
  const run = (from: number, to: number) => Array.from({ length: to - from }, (_, i) => from + i);

  it('should bring the net up with fish in it and tip them out', () => {
    expect(film('fish').slice(-60)).toEqual([48, ...run(CATCH.full, CATCH.pour), ...run(CATCH.pour, CATCH.empty)]);
  });

  it('should show the empty net to the end and then the long face', () => {
    expect(film('none').slice(-59)).toEqual([...run(49, 60), ...run(CATCH.empty, FISHERS.frames + CATCH.frames)]);
  });

  it('should go straight on to the next turn while those pictures are not there yet', () => {
    expect(film(null).at(-1)).toBe(59);
  });
});

describe('an outing', () => {
  let seed = 7;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const outings = Array.from({ length: 4000 }, () => outing(random));

  it('should last four or five casts and bring up fish eight times in ten', () => {
    const casts = outings.flatMap(o => Array.from({ length: o.casts }, (_, i) => luckOf(i, o)));
    expect(new Set(outings.map(o => o.casts))).toEqual(new Set([4, 5]));
    expect(casts.filter(l => l === 'fish').length / casts.length).toBeCloseTo(.8, 1.5);
  });

  it('should begin with a catch and never bring up nothing twice', () => {
    for (const o of outings) { expect(luckOf(0, o)).toBe('fish'); expect(Array.from({ length: o.casts }, (_, i) => luckOf(i, o)).filter(l => l === 'none').length).toBeLessThan(2); }
  });

  it('should go forward after a catch, further back after the next, and return to where they were lucky', () => {
    const spot = fishingSpot(WATERS['a desktop'])!, at = [0, 1, 2, 3].map(c => placeOf(c, spot, outings[0]));
    expect(at[1]).toBeGreaterThan(at[0]);
    expect(at[2]).toBeLessThan(at[0]);
    expect(at[3]).toBe(at[1]);
  });

  it.each(Object.entries(WATERS))('should stay in open water wherever they go on %s', (_, water) => {
    const spot = fishingSpot(water)!;
    for (const start of [0, .5, 1]) for (let c = 0; c < 5; c++) {
      const by = placeOf(c, spot, { casts: 5, blank: 2, start }), left = spot.net.left + by, right = spot.net.right + by;
      expect(right).toBeLessThanOrEqual(water.w);
      for (const [from, to] of water.taken) expect(right <= from || left >= to).toBe(true);
    }
  });

  it('should not begin in the same place every time', () => {
    const spot = fishingSpot(WATERS['a desktop'])!, first = outings.slice(0, 50).map(o => placeOf(0, spot, o));
    expect(Math.max(...first) - Math.min(...first)).toBeGreaterThan(spot.hull);
  });

  it('should go on with the same stroke when they arrive', () => {
    for (let t = 0; t < 40; t += .37) expect(paddling(inStroke(t) + 1e-6)).toBe(paddling(t + 1e-6));
  });

  it('should have time to get there before the throw', () => {
    for (const r of [0, .4, .6, .99]) { const steps = patience(() => r, 17); expect(throwsAt(steps)).toBeGreaterThanOrEqual(17); expect(Math.abs(castAt(throwsAt(steps) - .02, steps)! - 65)).toBeLessThanOrEqual(1); }
  });
});

describe('packing up and rowing home', () => {
  it('should begin where a cast ends and end seated, one picture after the other', () => {
    const seen = Array.from({ length: 84 }, (_, i) => packing((i + .5) / 12));
    expect(seen).toEqual(Array.from({ length: 84 }, (_, i) => HOME.first + i));
    expect(packing(7.01)).toBeNull();
  });

  it('should unpack with the same pictures backwards', () => {
    expect(packing(0, true)).toBe(HOME.row - 1);
    expect(packing(6.99, true)).toBe(HOME.first);
    expect(packing(7.01, true)).toBeNull();
  });

  it('should row in a loop, also before the time it counts from', () => {
    for (let t = -9; t < 9; t += .21) {
      expect(rowing(t)).toBeGreaterThanOrEqual(HOME.row);
      expect(rowing(t)).toBeLessThan(HOME.first + HOME.frames);
      expect(rowing(t + STROKE_PAIR + 1e-6)).toBe(rowing(t + 1e-6));
    }
  });

  it.each([[320, 9.75], [90, 9.75], [600, 17.3], [4, 9.75]])('should know when they arrive from %i px away', (left, pace) => {
    let t = 0;
    for (let l = left; l > 0; t += 1 / 60) l -= inward(l, pace) / 60;
    expect(Math.abs(arrival(left, pace) - t)).toBeLessThan(.1);
  });
});

describe('sooner()', () => {
  it('should let the net go within two seconds of a call, without a jump of the paddle', () => {
    const steps = patience(() => .99);
    for (let t = 0; t < throwsAt(steps); t += .1) {
      const wait = throwsAt(sooner(t, steps)) - t;
      expect(wait).toBeGreaterThan(-.15);
      expect(wait).toBeLessThan(2);
      expect(Math.abs(castAt(throwsAt(sooner(t, steps)) - .02, sooner(t, steps))! - 65)).toBeLessThanOrEqual(1);
    }
  });

  it('should leave a cast alone that is already under way', () => {
    expect(sooner(60, 44)).toBe(44);
  });
});

describe('besideThem()', () => {
  it.each(['a desktop', 'a phone', 'the smallest phone'])('should keep the resting canoe on the screen and off their boat on %s', name => {
    const water = WATERS[name], spot = fishingSpot(water)!, canoe = 90, x = besideThem(spot, canoe, water.w);
    expect(x + canoe / 2).toBeLessThanOrEqual(water.w);
    expect(x - canoe / 2).toBeGreaterThan(spot.x + spot.hull * .1);
  });
});

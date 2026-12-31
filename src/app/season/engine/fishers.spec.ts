import { describe, expect, it } from 'vitest';
import { canoeAt } from './canoe';
import {
  BASKET, CATCH, FISHERS, FishingWater, HOME, Luck, NET_IN, NET_OUT, ROW, TURN, WAVE, atWork, besideThem, castAt, fishingPlaces, fishingSpot, packing, paddling,
  patience, placeOf, poured, rowTime, rowed, rowing, sheetOf, sooner, throwsAt, turnDip, turning, waving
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

describe('castAt() into the basket', () => {
  const film = () => { const all: number[] = []; for (let t = throwsAt(44), p = castAt(t, 44, 'fish', true); p !== null; t += 1 / 60, p = castAt(t, 44, 'fish', true)) if (p !== all.at(-1)) all.push(p); return all; };

  it('should swap only the pictures in which the fish fall, one for one', () => {
    const plain = Array.from({ length: 48 }, (_, i) => CATCH.pour + i);
    plain.splice(BASKET.from, BASKET.frames, ...Array.from({ length: BASKET.frames }, (_, i) => BASKET.first + i));
    expect(film().slice(-48)).toEqual(plain);
  });

  it('should count the fish once they have landed and before he raises his fist', () => {
    const times = Array.from({ length: 900 }, (_, i) => throwsAt(44) + i / 30), first = times.find(t => poured(t, 44))!;
    const shown = castAt(first, 44, 'fish', true)!;
    expect(shown).toBeGreaterThan(BASKET.first + 4);
    expect(shown).toBeLessThan(BASKET.first + BASKET.frames);
  });
});

describe('sheetOf()', () => {
  it('should find every picture in its file, and only the turn in taller cells', () => {
    expect(sheetOf(0)).toEqual({ sheet: 'fishers', n: 0, h: FISHERS.h });
    expect(sheetOf(CATCH.pour)).toEqual({ sheet: 'catch', n: 11, h: FISHERS.h });
    expect(sheetOf(HOME.row)).toEqual({ sheet: 'home', n: 84, h: FISHERS.h });
    expect(sheetOf(BASKET.first + 3)).toEqual({ sheet: 'basket', n: 3, h: FISHERS.h });
    expect(sheetOf(WAVE.first)).toEqual({ sheet: 'wave', n: 0, h: FISHERS.h });
    expect(sheetOf(TURN.first + 72)).toEqual({ sheet: 'turn', n: 72, h: TURN.h });
  });
});

describe('fishingPlaces()', () => {
  const beside = Object.entries(WATERS).filter(([name]) => name.startsWith('a desktop'));

  it.each(beside)('should lie in open water in every place, from left to right, on %s', (_, water) => {
    const spots = fishingPlaces(water, [100, 225]);
    expect(spots.length).toBeGreaterThan(1);
    spots.reduce((a, b) => { expect(b.x).toBeGreaterThan(a.x); expect(b.line).toBe(a.line); return b; });
    for (const spot of spots.slice(1)) for (let cast = 0; cast < 5; cast++) for (const start of [0, .5, 1]) {
      const by = placeOf(cast, spot, start), left = spot.net.left + by, right = spot.net.right + by;
      expect(right).toBeLessThanOrEqual(water.w + .27 * spot.hull);
      for (const [from, to] of water.taken) expect(right <= from + .27 * spot.hull || left >= to - 1, `${left}-${right}`).toBe(true);
    }
  });

  it('should keep the one with the net clear of the first buoy, and leave that strip out where it is too narrow', () => {
    const water = WATERS['a desktop'], [first] = fishingPlaces(water, [100, 225]);
    expect(first.net.left).toBeGreaterThan(100);
    expect(first.x + first.hull / 2).toBeLessThan(225);
    expect(fishingPlaces(water, [100, 130])).toHaveLength(2);
  });

  it('should show both of them in a tight gap, not one behind the words', () => {
    const [, middle] = fishingPlaces({ w: 1728, horizon: 715, near: 868, metre: 76, taken: [[86, 145], [0, 851], [970, 1385], [1513, 1572]] }, [145, 225]);
    expect(middle.x - middle.hull / 2).toBeGreaterThan(851);
    expect(middle.x + middle.hull / 2).toBeLessThan(1513);
  });

  it('should be the one place there always was on a phone', () => {
    const water = WATERS['a phone'];
    expect(fishingPlaces(water, null)).toEqual([fishingSpot(water)]);
  });
});

describe('placeOf()', () => {
  it('should go forward after a cast, further back after the next, and return to where they were', () => {
    const spot = fishingSpot(WATERS['a desktop'])!, at = [0, 1, 2, 3].map(c => placeOf(c, spot, .5));
    expect(at[1]).toBeGreaterThan(at[0]);
    expect(at[2]).toBeLessThan(at[0]);
    expect(at[3]).toBe(at[1]);
  });

  it('should have time to get there before the throw', () => {
    for (const r of [0, .4, .6, .99]) { const steps = patience(() => r, 17); expect(throwsAt(steps)).toBeGreaterThanOrEqual(17); expect(Math.abs(castAt(throwsAt(steps) - .02, steps)! - 65)).toBeLessThanOrEqual(1); }
  });
});

describe('rowed()', () => {
  it.each([[8, 13.8], [90, 9.75], [900, 13.8]])('should gather speed, run out and arrive on time over %i px', (way, pace) => {
    const T = rowTime(way, pace), at = (t: number) => way * rowed(t, way, pace);
    expect(at(0)).toBe(0); expect(at(T)).toBeCloseTo(way, 5); expect(rowed(T + 9, way, pace)).toBe(1);
    let was = 0, speed = 0;
    for (let t = 1 / 60; t < T; t += 1 / 60) {
      const now = (at(t) - was) * 60;
      expect(now).toBeGreaterThanOrEqual(0); expect(now).toBeLessThanOrEqual(pace * 1.01);
      expect(Math.abs(now - speed)).toBeLessThan(pace * .02); // no jolt
      was = at(t); speed = now;
    }
  });

  it('should be about a metre a second: two people in a loaded canoe', () => expect(ROW).toBe(2));
});

describe('turning() and waving()', () => {
  const run = (film: (t: number) => number | null) => { const all: number[] = []; for (let t = 0, p = film(0); p !== null; t += 1 / 60, p = film(t)) if (p !== all.at(-1)) all.push(p); return all; };

  it('should show all of the turn, and the same pictures backwards to come round again', () => {
    const there = run(t => turning(t));
    expect(there).toEqual(Array.from({ length: TURN.frames }, (_, i) => TURN.first + i));
    expect(run(t => turning(t, true))).toEqual([...there].reverse());
  });

  it('should float level at both ends of the turn and lie deepest in the middle', () => {
    expect(turnDip(0)).toBe(0); expect(turnDip(72)).toBeCloseTo(0, 5);
    expect(turnDip(36)).toBeGreaterThan(8);
  });

  it('should wave for four seconds', () => expect(run(waving)).toHaveLength(WAVE.frames));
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
    for (let t = -3; t < 3; t += .07) {
      expect(rowing(t)).toBeGreaterThanOrEqual(HOME.row);
      expect(rowing(t)).toBeLessThan(HOME.first + HOME.frames);
      expect(rowing(t + 1 + 1e-6)).toBe(rowing(t + 1e-6));
    }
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

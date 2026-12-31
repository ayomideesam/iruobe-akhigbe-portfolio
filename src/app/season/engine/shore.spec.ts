import { describe, expect, it } from 'vitest';
import { ALONE, CLIMB, Landing, Piece, SHORE, ashoreAt, ashoreTime, beachClear, landingAt, peopleAt, setsOut, shoreAt, shoreTime } from './shore';

const EDGES = [-260, -60, 0];
const times = (edge: number) => Array.from({ length: Math.floor(shoreTime(edge) * 24) }, (_, i) => i / 24 + 1e-6);
const inFile = ({ cell, one, climb }: Piece) => climb ? cell >= 0 && cell < CLIMB.frames : one ? cell >= 0 && cell < 47 : cell >= 0 && cell < 114;

describe('shoreAt()', () => {
  it.each(EDGES)('should only show pictures that are in the file, with the screen starting at %i', edge => {
    for (const t of times(edge)) expect(shoreAt(t, edge)!.every(inFile), `${t}`).toBe(true);
    expect(shoreAt(shoreTime(edge) + .05, edge)).toBeNull();
  });

  it.each(EDGES)('should bring them in from beyond the screen and never let them pop up, starting at %i', edge => {
    const [first] = shoreAt(0, edge)!;
    expect(first.x - SHORE.both.x + 407, 'the bow of the canoe').toBeLessThan(edge + 9);
    for (const one of [0, 1]) { // each of them, whenever he walks by himself
      let was: Piece | null = null;
      for (const t of times(edge)) {
        const now = shoreAt(t, edge)!.filter(p => p.one)[one] ?? null;
        if (now && was) expect(Math.abs(now.x - was.x), `${t}`).toBeLessThan(13);
        was = now;
      }
    }
  });

  it('should be out of sight while they fetch their things, and leave the canoe lying there', () => {
    const edge = -60, alone = times(edge).filter(t => shoreAt(t, edge)!.length === 1 && shoreAt(t, edge)![0].cell === 70);
    expect(alone.length / 24).toBeCloseTo(4, 0);
    const before = shoreAt(alone[0] - .05, edge)!.filter(p => p.one), after = shoreAt(alone.at(-1)! + .06, edge)!.filter(p => p.one);
    for (const p of [...before, ...after]) expect(p.x + SHORE.one.w * SHORE.scale).toBeLessThan(edge + 12);
  });

  it('should keep the one with the paddles behind the one with the basket all the way', () => {
    for (const t of times(-260)) {
      const [, white, yellow] = shoreAt(t, -260)!;
      if (yellow && yellow.cell >= 24) expect(yellow.x - white.x, `${t}`).toBeGreaterThan(80);
    }
  });

  it('should be over in about half a minute, or a visitor would have gone', () => expect(shoreTime(-60)).toBeLessThan(35));
});

describe('shoreAt() with the pictures of them getting in', () => {
  it('should follow on from the loaded canoe and end when both sit', () => {
    const t0 = shoreTime(-60), all: number[] = [];
    for (let t = t0 + 1e-6; t < shoreTime(-60, true); t += 1 / 60) { const [p] = shoreAt(t, -60, true)!; expect(p.climb).toBe(true); if (p.cell !== all.at(-1)) all.push(p.cell); }
    expect(all).toEqual(Array.from({ length: CLIMB.frames }, (_, i) => i));
    expect(shoreAt(shoreTime(-60, true) + .05, -60, true)).toBeNull();
  });
});

describe('ashoreAt()', () => {
  const home = (edge: number) => Array.from({ length: Math.floor(ashoreTime(edge) * 60) }, (_, i) => i / 60 + 1e-6);

  it.each(EDGES)('should only show pictures that are in the file, with the screen starting at %i', edge => {
    for (const t of home(edge)) expect(ashoreAt(t, edge)!.every(inFile), `${t}`).toBe(true);
    expect(ashoreAt(ashoreTime(edge) + .05, edge)).toBeNull();
  });

  it.each(EDGES)('should have nobody pop up, vanish or leap, starting at %i', edge => {
    let was: Piece[] = [];
    for (const t of home(edge)) {
      const now = ashoreAt(t, edge)!.filter(p => p.one);
      if (now.length === was.length) now.forEach((p, i) => expect(Math.abs((p.body as number) - (was[i].body as number)), `${t}`).toBeLessThan(9));
      else if (now.length > was.length && was.length === 0 && t > 13) for (const p of now) expect(p.body as number, `${t}`).toBeLessThan(edge + 230);
      was = now;
    }
  });

  it('should take the full bowl home and come back for the canoe with empty hands', () => {
    const edge = -60, alone = home(edge).filter(t => ashoreAt(t, edge)!.length === 1 && ashoreAt(t, edge)![0].cell === ALONE);
    expect(alone.length / 60).toBeGreaterThan(2.5);
    const [before, after] = [ashoreAt(alone[0] - .1, edge)!, ashoreAt(alone.at(-1)! + .1, edge)!];
    expect(before.some(p => p.fish)).toBe(true);
    expect(after.some(p => p.fish)).toBe(false);
    for (const p of [...before, ...after].filter(q => q.one)) expect(p.x, 'out of sight').toBeLessThan(edge + 12);
  });

  it('should end with the canoe carried off beyond the edge of the screen', () => {
    const edge = -60, [last] = ashoreAt(ashoreTime(edge) - .01, edge)!;
    expect(last.flip).toBe(true);
    const stern = last.x + (SHORE.both.w - 27 - 3.6 * last.cell) * SHORE.scale; // in a picture seen in the mirror; the canoe moves on by 3.6 pixels in each
    expect(stern).toBeLessThan(edge + 16);
  });

  it('should be over in about half a minute', () => { expect(ashoreTime(-60)).toBeGreaterThan(20); expect(ashoreTime(-60)).toBeLessThan(45); });
});

describe('landingAt()', () => {
  const metre = () => 12;
  it('should set the canoe down on the sand, with room for the buoy beside it', () => {
    const at = landingAt([-8, -20, .82], metre, 230, 50)!;
    expect(at.x - at.hull / 2).toBeGreaterThan(0);
    expect(at.right).toBeLessThan(-8 + 150 * .82 + 6);
    expect(at.water).toBeGreaterThan(at.ground);
  });
  it('should not try where the words begin too soon, or where the beach lies off the screen', () => {
    expect(landingAt([-8, -20, .82], metre, 101, 40)).toBeNull();
    expect(landingAt([-90, -20, .82], metre, 400, 40)).toBeNull();
  });
});

describe('beachClear()', () => {
  const land = { right: 110 } as Landing, at = (x: number) => ({ x, hull: 120 });
  it('should let them begin once the canoe has passed the beach', () => expect(beachClear(at(400), land, 1920)).toBe(true));
  it('should make them wait while it lies in front, is about to leave, or may come in at any moment', () => {
    expect([at(90), at(180), at(1700), null].map(c => beachClear(c, land, 1920))).toEqual([false, false, false, false]);
  });
});

describe('setsOut()', () => {
  it('should not have them set out before sunrise, or so late that they would have to turn back', () => {
    expect([6, 16.5, 17.8, 21].some(setsOut)).toBe(false);
    expect([7.5, 12, 15.5].every(setsOut)).toBe(true);
  });
});

describe('peopleAt()', () => {
  const land = { x: 62, ground: 728, water: 733, hull: 66, right: 95 };

  it('should not be there to be tapped before they have walked into view', () => {
    const edge = SHORE.middle - (land.x + 8) * SHORE.hull / land.hull, where = Array.from({ length: 200 }, (_, i) => peopleAt(shoreAt(i / 10, edge, true) ?? [], land));
    expect(where[1]).toBeNull();
    expect(where.some(w => w && Math.abs(w.x - land.x) < 25)).toBe(true);
  });
});

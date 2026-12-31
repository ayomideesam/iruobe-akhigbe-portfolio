import { describe, expect, it } from 'vitest';
import { Landing, Piece, SHORE, beachClear, landingAt, setsOut, shoreAt, shoreTime } from './shore';

const EDGES = [-260, -60, 0];
const times = (edge: number) => Array.from({ length: Math.floor(shoreTime(edge) * 24) }, (_, i) => i / 24 + 1e-6);
const inFile = ({ cell, one }: Piece) => one ? cell >= 0 && cell < 47 : cell >= 0 && cell < 114;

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

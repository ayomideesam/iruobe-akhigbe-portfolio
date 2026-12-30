import { describe, expect, it } from 'vitest';
import { TAKE, flyAt, hatchAt, lull, mouthAt, openHatch, shoo, space } from './hatch';
import { Lagoon, MULLET, mulletAt, openRun } from './mullet';

const dice = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const many = Array.from({ length: 60 }, (_, i) => hatchAt(10, 700, 720, 90, 1, dice((i + 1) * 7919)));

describe('a strike', () => {
  it('should bring the fly to the open mouth, and leave nothing behind', () => {
    for (const h of many) for (const s of h.strikes) {
      const fly = flyAt(h, s.fly, s.take - .001)!, mouth = mouthAt(s.leap);
      expect(Math.hypot(fly.x - mouth.x, fly.y - mouth.y)).toBeLessThan(2);
      expect(flyAt(h, s.fly, s.take)).toBeNull();
    }
  });

  it('should happen in the air, with the mouth wide open', () => {
    for (const h of many) for (const { leap } of h.strikes) {
      const t = 2 * leap.up / 9.8 * TAKE;
      expect(mulletAt(t, leap)!.pose).toBe(3);
      expect(mouthAt(leap).y).toBeLessThan(leap.line - .1 * leap.metre);
    }
    expect(MULLET.poses).toBe(8);
  });

  it('should take one fly at a time, a different one each, and leave most of them', () => {
    for (const h of many) {
      expect(new Set(h.strikes.map(s => s.fly)).size).toBe(h.strikes.length);
      expect(h.flies.length).toBeGreaterThan(h.strikes.length + 1);
      h.strikes.slice(1).forEach((s, i) => expect(s.take - h.strikes[i].take).toBeGreaterThan(2.5));
    }
  });
});

describe('flyAt()', () => {
  it('should never jump, from the dance to the mouth', () => {
    let top = 0;
    for (const h of many) h.flies.forEach((_, i) => {
      for (let t = h.at; t < h.end; t += .04) {
        const a = flyAt(h, i, t), b = flyAt(h, i, t + .04);
        if (a && b) top = Math.max(top, Math.hypot(b.x - a.x, b.y - a.y) / .04 / h.metre);
      }
    });
    expect(top).toBeLessThan(1.9);
  });

  it('should stay above the water, and come and go unseen', () => {
    for (const h of many) h.flies.forEach((_, i) => {
      for (let t = h.at; t < h.end; t += .3) expect(flyAt(h, i, t)?.y ?? 0).toBeLessThan(h.line);
      expect(flyAt(h, i, h.at)!.seen).toBe(0);
      expect(flyAt(h, i, h.end)?.seen ?? 0).toBe(0);
    });
  });
});

describe('openHatch()', () => {
  const water: Lagoon = { w: 1440, horizon: 578, near: 666, bottom: 1000, metre: 71, taken: [{ x: 100, y: 200, w: 600, h: 700 }, { x: 848, y: 685, w: 360, h: 95 }] };

  it('should keep off the words and the buttons', () => {
    let found = 0;
    for (let seed = 1; seed < 80; seed++) {
      const h = openHatch(5, water, 120, dice(seed * 104729));
      if (!h) continue;
      found++;
      const a = space(h);
      expect(a.x).toBeGreaterThan(0); expect(a.x + a.w).toBeLessThan(water.w);
      for (const b of water.taken) expect(a.x + a.w < b.x || a.x > b.x + b.w || a.y + a.h < b.y || a.y > b.y + b.h).toBe(true);
      h.flies.forEach((_, i) => { for (let t = h.at; t < h.end; t += .2) { const f = flyAt(h, i, t); if (f) { expect(f.x).toBeGreaterThan(a.x - 8); expect(f.x).toBeLessThan(a.x + a.w + 8); } } });
    }
    expect(found).toBeGreaterThan(60);
  });

  it('should go far out on an open foldable, where the words cover the near water', () => {
    const fold: Lagoon = { w: 690, horizon: 534, near: 598, bottom: 941, metre: 60, taken: [
      { x: 24, y: 232, w: 347, h: 548 }, { x: 393, y: 569, w: 273, h: 172 }, { x: 616, y: 755, w: 52, h: 52 }, { x: 0, y: 829, w: 690, h: 1e5 },
      { x: 424, y: 247, w: 211, h: 323, behind: 598 }, { x: -183, y: 490, w: 170, h: 116, behind: 602 }
    ] };
    const found = Array.from({ length: 40 }, (_, i) => openHatch(0, fold, 120, dice((i + 1) * 104729))).filter(Boolean);
    expect(found.length).toBeGreaterThan(25);
  });

  it.each([[393, 703, 755, 771, 852, 72, 249], [360, 622, 666, 682, 780, 79, 202], [344, 717, 772, 788, 882, 37, 269], [412, 750, 806, 822, 923, 67, 277]])('should find the strip of water between the raft and the buttons on a phone %i wide', (w, horizon, near, buttons, fold, tree, wide) => {
    const phone: Lagoon = { w, horizon, near, bottom: near + 209, metre: 60, taken: [
      { x: 24, y: buttons, w: w - 121, h: 48 }, { x: 24, y: buttons + 66, w: w - 48, h: 153 }, { x: 0, y: fold, w, h: 1e5 }, { x: tree, y: near - 392, w: wide, h: 382, behind: near }
    ] };
    const all = Array.from({ length: 60 }, (_, i) => openHatch(0, phone, 120, dice((i + 1) * 104729))), runs = Array.from({ length: 60 }, (_, i) => openRun(0, phone, dice((i + 1) * 7919)));
    for (const h of all) if (h) { const a = space(h); expect(a.y + a.h < buttons || a.x > w - 97 || a.y > buttons + 48).toBe(true); }
    expect(all.filter(Boolean).length).toBeGreaterThan(30);
    expect(runs.filter(Boolean).length).toBeGreaterThan(20);
  });

  it('should give up when there is no open water', () => {
    expect(openHatch(0, { ...water, taken: [{ x: 0, y: 0, w: 1440, h: 2000 }] }, 120, dice(7))).toBeNull();
  });

  it('should not leave the water quiet for long', () => { expect(lull(() => 1)).toBeLessThan(8); });
});

describe('shoo()', () => {
  const dance = () => hatchAt(10, 700, 720, 90, 1, dice(7919));

  it('should send the flies off without a jump, and never into the water', () => {
    const h = dance();
    expect(shoo(h, 12, 700, 690)).toBe(true);
    for (let i = 0; i < h.flies.length; i++) for (let t = 11.9; t < 13; t += .01) {
      const a = flyAt(h, i, t), b = flyAt(h, i, t + .01);
      if (!a || !b) continue;
      expect(Math.hypot(a.x - b.x, a.y - b.y) / h.metre / .01).toBeLessThan(2.5); // metres a second
      expect(b.y).toBeLessThan(h.line);
    }
    expect(h.flies.every((_, i) => (flyAt(h, i, 15)?.seen ?? 0) < .01)).toBe(true);
  });

  it('should still let a fish take the fly it has already chosen', () => {
    const h = dance(), [first] = h.strikes;
    shoo(h, first.down + .1, 700, 690);
    expect(h.strikes).toEqual([first]);
    expect(h.end).toBeGreaterThan(first.take);
    expect(flyAt(h, first.fly, first.take)).toBeNull();
  });

  it('should not notice a hand far away', () => {
    const h = dance(), all = h.strikes;
    expect(shoo(h, 12, 1100, 700)).toBe(false);
    expect(h.strikes).toBe(all);
  });
});

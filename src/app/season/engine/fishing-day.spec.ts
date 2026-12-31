import { describe, expect, it } from 'vitest';
import { FishingSpot, HOME, NET_IN, sheetOf } from './fishers';
import { BASKETFUL, Boat, FULL, FishingDay, Lagoon, Saying, filled, planOf } from './fishing-day';
import { Landing } from './shore';

const spot = (x: number, room = 0): FishingSpot => ({ x, line: 760, hull: 105, room, net: { left: x + 10, right: x + 80 } });
const LAND: Landing = { x: 62, ground: 728, water: 733, hull: 66, right: 95 };
const everything = () => true;
const DESKTOP: Lagoon = { spots: [spot(190), spot(1420, 20), spot(1640)], land: LAND, edge: -60, enter: 780, w: 1728, pace: 13.8, open: true, early: true, clear: everything, has: everything };
const PHONE: Lagoon = { ...DESKTOP, spots: [{ ...spot(240, 10), hull: 84 }], land: null, edge: 0, enter: -50, w: 393, pace: 6.5 };
const dice = (seed: number) => () => (seed = seed * 16807 % 2147483647) / 2147483647;

interface Seen { t: number; state: string; boat: Boat | null; sand: number }
/** Runs a whole trip, sixty steps a second, until they are away again. */
function run(date: number, lagoon: Lagoon, on: { step?: (day: FishingDay, t: number, L: Lagoon) => void; until?: number } = {}): { frames: Seen[]; states: string[]; said: Saying[]; nets: number; day: FishingDay } {
  const day = new FishingDay(date, dice(date * 7 + 3)), frames: Seen[] = [], states: string[] = [], said: Saying[] = [];
  let nets = 0;
  day.onNet = what => { if (what === 'in') nets++; };
  day.onSay = what => said.push(what);
  for (let t = 0; t < (on.until ?? 1500); t += 1 / 60) {
    const L = on.step ? { ...lagoon } : lagoon;
    on.step?.(day, t, L);
    day.step(t, 1 / 60, L);
    if (day.state !== states.at(-1)) states.push(day.state);
    if (states.length > 2 && day.state === 'away') break;
    frames.push({ t, state: day.state, boat: day.boat(t, L), sand: day.sand(t, L)?.pieces.length ?? 0 });
  }
  return { frames, states, said, nets, day };
}

describe('planOf()', () => {
  const days = Array.from({ length: 60 }, (_, i) => i + 20818);

  it.each([1, 2, 3])('should be six to eight casts, five of them good, with %i places', places => {
    for (const d of days) {
      const { casts } = planOf(d, places), all = casts.flat();
      expect(casts).toHaveLength(places);
      expect(all.length).toBeGreaterThanOrEqual(6); expect(all.length).toBeLessThanOrEqual(8);
      expect(all.filter(l => l === 'fish')).toHaveLength(FULL);
    }
  });

  it('should be another day tomorrow, with either of them the first to greet', () => {
    days.reduce((a, b) => { expect(planOf(a).casts).not.toEqual(planOf(b).casts); return b; });
    expect(new Set(days.map(d => planOf(d).first))).toEqual(new Set(['canoe', 'fishers']));
  });

  it('should fill the basket first and then the bowl', () => {
    expect([0, 1, 2, 3, 4, 5].map(filled)).toEqual([[0, 0], [1, 0], [2, 0], [3, 0], [3, 1], [3, 2]].map(([basket, bowl]) => ({ basket, bowl })));
  });
});

describe('a day on a desktop', () => {
  const dates = [0, 1, 2, 3, 4, 5, 6].map(i => run(20820 + i, DESKTOP));

  it('should go from the beach to three places and back to the beach', () => {
    const place = ['row', 'unpack', 'fish', 'pack'];
    for (const { states } of dates) expect(states).toEqual(['beach', ...place, ...place, ...place, 'turn', 'home', 'swing', 'ashore', 'away']);
  });

  it('should cast as often as the day has it and come home with both full', () => {
    dates.forEach(({ nets, frames }, i) => {
      expect(nets).toBe(planOf(20820 + i).casts.flat().length);
      expect(frames.filter(f => f.state === 'home').every(f => f.boat!.basket === BASKETFUL && f.boat!.bowl === FULL - BASKETFUL)).toBe(true);
    });
  });

  it('should never lose a fish on the way', () => {
    for (const { frames } of dates) frames.flatMap(f => f.boat ? [f.boat.basket + f.boat.bowl] : []).reduce((a, b) => { expect(b).toBeGreaterThanOrEqual(a); return b; });
  });

  it('should never let the boat leap, change size at once or outrun a paddler', () => {
    for (const { frames } of dates) frames.reduce((a, b) => {
      if (a.boat && b.boat) {
        expect(Math.abs(a.boat.x - b.boat.x), `${b.t} ${b.state}`).toBeLessThan(DESKTOP.pace * 2 / 60 * 1.15);
        expect(Math.abs(a.boat.hull - b.boat.hull), `${b.t} ${b.state}`).toBeLessThan(.4);
        expect(Math.abs(a.boat.line - b.boat.line), `${b.t} ${b.state}`).toBeLessThan(.4);
      }
      return b;
    });
  });

  it('should always have somebody to be seen between the first step on the sand and the last', () => {
    for (const { frames } of dates) for (const f of frames.filter(q => q.state !== 'away')) expect(f.boat || f.sand, `${f.t} ${f.state}`).toBeTruthy();
  });

  it('should face the way they row', () => {
    for (const { frames } of dates) for (const f of frames) if (f.boat) expect(f.boat.flip).toBe(f.state === 'home');
  });

  it('should begin and end every stretch of rowing on the same picture of the stroke', () => {
    for (const { frames } of dates) frames.reduce((a, b) => {
      if (a.state !== b.state && a.boat && b.boat && (a.state === 'row' || a.state === 'home')) expect([0, 47]).toContain(sheetOf(a.boat.picture).n - (HOME.row - HOME.first));
      return b;
    });
  });

  it('should be glad of a catch, sorry about an empty net and say when it is full', () => {
    dates.forEach(({ said }, i) => {
      const casts = planOf(20820 + i).casts.flat();
      expect(said.at(-1)).toBe('home'); expect(said.at(-2)).toBe('full');
      expect(said.filter(s => s === 'catch' || s === 'full')).toHaveLength(FULL);
      expect(said.filter(s => s === 'miss' || s === 'again')).toHaveLength(casts.length - FULL);
    });
  });

  it('should last between five and nine minutes', () => { for (const { frames } of dates) { expect(frames.length / 3600).toBeGreaterThan(4); expect(frames.length / 3600).toBeLessThan(10); } });
});

describe('a day on a phone', () => {
  const { states, frames, nets } = run(20820, PHONE);

  it('should row in, do all of it in one place and row off to the right', () => {
    expect(states).toEqual(['row', 'unpack', 'fish', 'pack', 'leave', 'away']);
    expect(nets).toBe(planOf(20820, 1).casts.flat().length);
    expect(frames.filter(f => f.boat).at(-1)!.boat!.x).toBeGreaterThan(PHONE.w);
  });

  it('should never ask for the beach or for the turn', () => expect(frames.every(f => !f.sand && (!f.boat || sheetOf(f.boat.picture).sheet !== 'turn'))).toBe(true));
});

describe('a day that does not go to plan', () => {
  it('should come from behind the words when it is too late for the beach, and go on from there', () => {
    const { states, frames } = run(20820, { ...DESKTOP, early: false }), first = frames.find(f => f.boat)!;
    expect(states.slice(0, 2)).toEqual(['row', 'unpack']);
    expect(first.boat!.x).toBeGreaterThan(700);
    expect(states.filter(s => s === 'fish')).toHaveLength(2);
    expect(states).toContain('ashore');
  });

  it('should pack up after the cast they are at when it gets dark', () => {
    const { states } = run(20820, DESKTOP, { step: (_, t, L) => { L.open = t < 90; } });
    expect(states.filter(s => s === 'fish').length).toBeLessThan(3);
    expect(states.slice(-5)).toEqual(['turn', 'home', 'swing', 'ashore', 'away']);
  });

  it('should leave to the right if the beach is gone by then: the window was made narrower', () => {
    let home = 0;
    const { states } = run(20820, DESKTOP, { step: (day, t, L) => { if (day.state === 'home') home ||= t; if (home && t > home + 10) L.land = null; } });
    expect(states.slice(-3)).toEqual(['home', 'leave', 'away']);
  });

  it('should go on without the pictures that have not come yet', () => {
    const { states, nets } = run(20820, { ...DESKTOP, has: a => a === 'home' });
    expect(states).toEqual(['row', 'unpack', 'fish', 'pack', 'row', 'unpack', 'fish', 'pack', 'leave', 'away']);
    expect(nets).toBeGreaterThan(4);
  });

  it('should simply be there while a whole day runs past, and be gone at night', () => {
    const day = new FishingDay(3, dice(5));
    for (let i = 0; i < 120; i++) day.hurry(i / 60, 1 / 60, DESKTOP);
    expect(day.boat(2, DESKTOP)!.seen).toBe(1);
    for (let i = 120; i < 240; i++) day.hurry(i / 60, 1 / 60, { ...DESKTOP, open: false });
    expect(day.boat(4, DESKTOP)).toBeNull();
  });
});

describe('greeting somebody', () => {
  it('should wave with both paddles at rest, still get there, and never leap', () => {
    let asked = false, waved = 0;
    const { frames, states } = run(20820, DESKTOP, { step: (day, t, L) => { if (!asked && day.state === 'row' && t > 60 && day.ready(t, L)) { asked = true; day.greet(t, L); } } });
    frames.reduce((a, b) => {
      if (b.boat && sheetOf(b.boat.picture).sheet === 'wave') waved++;
      if (a.boat && b.boat) expect(Math.abs(a.boat.x - b.boat.x)).toBeLessThan(DESKTOP.pace * 2 / 60 * 1.15);
      return b;
    });
    expect(waved / 60).toBeCloseTo(4, 0);
    expect(states).toContain('ashore');
  });

  it('should hold back the net to answer, and let it go at once for a visitor', () => {
    const cast = (what: 'greet' | 'call' | null) => {
      let from = 0, net = 0;
      const { day } = run(20820, DESKTOP, { until: 200, step: (d, t, L) => { d.onNet = w => { if (w === 'in') net ||= t; }; if (d.state === 'fish' && !from) from = t; else if (from && what && t > from + .5) { if (what === 'greet') d.greet(t, L); else d.call(t); what = null; } } });
      expect(day.state).not.toBe('beach');
      return net - from - NET_IN;
    };
    const plain = cast(null);
    expect(cast('greet')).toBeGreaterThan(plain + 2);
    expect(cast('call')).toBeLessThanOrEqual(plain);
  });
});

describe('haul()', () => {
  it('should know of no catch before the first net of a trip is out, not even of yesterday\'s', () => {
    const day = new FishingDay(20820, dice(5)), before: unknown[] = [];
    let trips = 0, was = '', cast = false;
    for (let t = 0; t < 1500 && trips < 3; t += 1 / 30) {
      day.step(t, 1 / 30, DESKTOP);
      if (day.state === 'beach' && was !== 'beach') { trips++; cast = false; }
      if (day.state === 'fish') cast = true;
      if (trips && !cast) before.push(day.haul(t));
      was = day.state;
    }
    expect(trips).toBeGreaterThan(1);
    expect(before.every(h => h === null)).toBe(true);
  });
});

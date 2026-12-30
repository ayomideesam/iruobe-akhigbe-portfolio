import { BIRDS, Flyer, HABITS, Kind, Sky, flight, flyerAt, gone, kindAt, startle, strikes } from './birds';

const dice = (seed: number) => () => (seed = seed * 16807 % 2147483647) / 2147483647;
const sky: Sky = { w: 1440, horizon: 578, top: 200, eye: 1.24, scale: 1 };
const kinds = Object.keys(HABITS) as Kind[];

describe('kindAt()', () => {
  it('should give every animal its own time of day', () => {
    expect([7, 10, 13, 16, 17.5, 19].map(kindAt)).toEqual(['egret', 'kingfisher', 'kite', 'kingfisher', 'egret', 'bat']);
  });
  it('should leave the sky empty in the dead of night', () => { for (const h of [0, 2, 4, 22, 23.9]) expect(kindAt(h)).toBeNull(); });
});

describe('flight()', () => {
  it.each(kinds)('should bring the %s in from the far left, take it across the whole sky and out on the right', kind => {
    for (let seed = 1; seed < 8; seed++) for (const f of flight(kind, 0, sky, dice(seed * 7919))) {
      const way = Array.from({ length: 100 }, (_, i) => flyerAt(f, i * .25)), seen = way.filter(p => p.x < sky.w), y = seen.map(p => p.y), poses = seen.map(p => p.pose);
      expect(way[0].x).toBeLessThan(0);
      expect(way.every((p, i) => !i || p.x >= way[i - 1].x)).toBe(true);
      expect(Math.min(...y)).toBeGreaterThan(sky.top - 40); expect(Math.max(...y)).toBeLessThan(sky.horizon);
      expect(Math.min(...poses)).toBeGreaterThanOrEqual(0); expect(Math.max(...poses)).toBeLessThan(BIRDS.columns);
      expect(gone(f, 60, sky.w)).toBe(true);
    }
  });

  it.each(['egret', 'bat'] as const)('should let no two of the %ss beat their wings in step', kind => {
    const flock = flight(kind, 0, sky, dice(4242));
    expect(flock.length).toBeGreaterThan(3);
    expect(new Set(flock.map(f => f.phase)).size).toBe(flock.length);
    expect(new Set(flock.map(f => f.y)).size).toBeGreaterThan(1);
  });

  it.each([[1440, 378, 1], [390, 150, .8], [320, 110, .8], [1920, 420, 1.25]])('should keep real speeds and heights on a screen %i wide', (w, up, scale) => {
    const here: Sky = { w, horizon: 200 + up, top: 200, eye: 1.24, scale };
    for (const kind of ['egret', 'kite', 'bat'] as const) for (let seed = 1; seed < 20; seed++) for (const f of flight(kind, 0, here, dice(seed * 7919))) {
      const { speed, length, height: [low, high] } = HABITS[kind], metres = (here.horizon - f.y) / f.metre + here.eye;
      expect(f.pace / f.metre).toBeGreaterThan(speed * .88); expect(f.pace / f.metre).toBeLessThan(speed * 1.12);
      expect(f.size / f.metre).toBeCloseTo(length, 1);
      expect(metres).toBeGreaterThan(low * .84); expect(metres).toBeLessThan(high * 1.2);
    }
  });

  it('should already be on its way when a whole day is running past', () => {
    expect(flight('egret', 0, sky, dice(5), .22)[0].x).toBeGreaterThan(200);
  });
});

describe('a kingfisher', () => {
  const [bird] = flight('kingfisher', 0, sky, dice(99)), fisher: Flyer = { ...bird, fish: { x: 900, line: sky.horizon + sky.eye * bird.metre } }, [down, up] = strikes(fisher)!;

  it('should hover over the fish, dive into the water there, and come out again where it went in', () => {
    expect(flyerAt(fisher, down - 2)).toMatchObject({ hovers: true, dive: false });
    expect(Math.abs(flyerAt(fisher, down - 2).x - 900)).toBeLessThan(3);
    expect(flyerAt(fisher, down - .05)).toMatchObject({ dive: true, hidden: false, x: 900 });
    expect(flyerAt(fisher, down - .001).y).toBeCloseTo(fisher.fish!.line, 0);
    expect(flyerAt(fisher, (down + up) / 2).hidden).toBe(true);
    expect(flyerAt(fisher, up + .01)).toMatchObject({ dive: false, hidden: false });
    expect(flyerAt(fisher, up + .001).x).toBeCloseTo(900, 0);
  });
  it('should never jump from one place to another', () => {
    let worst = 0;
    for (let t = 0; t < up + 5; t += .01) { const a = flyerAt(fisher, t), b = flyerAt(fisher, t + .01); worst = Math.max(worst, Math.hypot(a.x - b.x, a.y - b.y)); }
    expect(worst / .01 / fisher.metre).toBeLessThan(11); // metres a second
  });
});

describe('startle()', () => {
  const step = .05, seen = (f: Flyer, from: number, long = 9) => Array.from({ length: long / step }, (_, i) => flyerAt(f, from + i * step));
  const alone = (kind: Kind, seed: number) => flight(kind, 0, sky, dice(seed * 7919))[0];

  it.each(['egret', 'kite', 'bat'] as const)('should send the %s up and on, without a jump and no faster than it could fly', kind => {
    for (let seed = 1; seed < 12; seed++) {
      const calm = alone(kind, seed), f = startle(calm, 4, .2, sky.top, dice(seed)), way = seen(f, 3.8), last = flyerAt(f, 11), would = flyerAt(calm, 11);
      expect(flyerAt(f, 4.1)).toEqual(flyerAt(calm, 4.1)); // it has not noticed yet
      expect(last.x).toBeGreaterThan(would.x); expect(last.y).toBeLessThanOrEqual(would.y + 1);
      way.forEach((p, i) => {
        if (!i) return;
        const metres = (p.x - way[i - 1].x) / calm.metre / step;
        expect(metres).toBeGreaterThan(HABITS[kind].speed * .5); expect(metres).toBeLessThan(HABITS[kind].speed * 1.45);
        expect(Math.abs(p.y - way[i - 1].y) / calm.metre / step).toBeLessThan(6);
      });
      expect(Math.min(...way.map(p => p.y))).toBeGreaterThan(sky.top - 40);
    }
  });

  it('should beat harder while it climbs', () => {
    const calm = alone('egret', 3), changes = (f: Flyer) => Array.from({ length: 600 }, (_, i) => flyerAt(f, 4 + i * .005)).filter((p, i, all) => i && p.pose !== all[i - 1].pose).length;
    expect(changes(startle(calm, 4, 0, sky.top, dice(3)))).toBeGreaterThan(changes(calm));
  });

  it('should frighten a bird only once', () => {
    const f = startle(alone('egret', 2), 3, 0, sky.top, dice(2));
    expect(startle(f, 5, 0, sky.top, dice(9))).toBe(f);
  });

  it('should make a hovering kingfisher give up its fish from where it is, and leave a diving one alone', () => {
    const f: Flyer = { ...alone('kingfisher', 5), fish: { x: 700, line: 640 } }, [down, up] = strikes(f) as [number, number], hovering = down - 2.5;
    expect(flyerAt(f, hovering).hovers).toBe(true);
    const off = startle(f, hovering, 0, sky.top, dice(5)), before = flyerAt(f, hovering), after = flyerAt(off, 0), way = seen(off, 0);
    expect(strikes(off)).toBeNull();
    expect(after.x).toBeCloseTo(before.x, 0); expect(after.y).toBeCloseTo(before.y, 0);
    way.forEach((p, i) => { if (i) { const v = (p.x - way[i - 1].x) / f.metre / step; expect(v).toBeGreaterThan(-1); expect(v).toBeLessThan(HABITS.kingfisher.speed * 1.45); } });
    expect((way[2].x - way[0].x) / f.metre / (2 * step)).toBeLessThan(HABITS.kingfisher.speed * .5); // it gathers speed, it does not start with it
    expect(startle(f, down - .05, 0, sky.top, dice(5))).toBe(f);
    expect(startle(f, up - .1, 0, sky.top, dice(5))).toBe(f);
  });
});

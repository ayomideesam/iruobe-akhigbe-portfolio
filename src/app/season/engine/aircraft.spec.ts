import { describe, expect, it } from 'vitest';
import { CRAFT, craftFor, craftGone, craftAt, lampsAt, launch, quiet } from './aircraft';

describe('aircraft', () => {
  it('should look as large and move as fast as its real height makes it', () => {
    // The horizon lies at eye level, so an aircraft is as many pixels long for each pixel above it as it is metres long for each metre of height.
    const p = launch('plane', 0, 1440, 100, 450, () => .5);
    expect(p.size).toBeCloseTo(CRAFT.plane.metres * 350 / CRAFT.plane.height, 5);
    expect(p.pace / p.size).toBeCloseTo(CRAFT.plane.speed / CRAFT.plane.metres, 5);
  });
  it('should fly no lower than the rules allow over a city', () => {
    for (const c of Object.values(CRAFT)) expect(c.height).toBeGreaterThanOrEqual(300);
    expect(CRAFT.plane.height).toBeGreaterThan(CRAFT.helicopter.height);
  });
  it('should have planes by day and night, and helicopters only by day', () => {
    expect([2, 12, 21].map(h => craftFor(h, 'helicopter'))).toEqual(['plane', 'plane', 'plane']);
    expect([7, 12, 18].map(h => craftFor(h, 'plane'))).toEqual(['helicopter', 'helicopter', 'helicopter']);
    expect([2, 5.5, 19, 23].map(h => craftFor(h, 'plane'))).toEqual(['plane', 'plane', 'plane', 'plane']);
  });
  it('should start with a helicopter in the hours when they land', () => {
    expect(craftFor(8, null, true)).toBe('helicopter');
    expect(craftFor(8, 'helicopter', true)).toBe('plane');
    expect(craftFor(8, null)).toBe('plane');
  });
  it('should cross the whole sky and leave it empty for a while', () => {
    const p = launch('helicopter', 10, 390, 200, 500, () => .1);
    expect(craftGone(p, 0, 390)).toBe(false);
    const across = (390 + p.size * 3) / p.pace;
    expect(craftGone(p, across, 390)).toBe(true);
    expect(craftAt(p, 1)).not.toBe(craftAt(p, 0));
    expect(quiet(() => 0)).toBeGreaterThan(30);
  });
  // The lamp shader reads the strength from the fourth number. With a fixed 1 there every lamp shone at full power and never blinked.
  it('should give the lamps their strength where the shader reads it: faint by day, and flashing', () => {
    const p = launch('plane', 0, 1440, 200, 500, () => .9), power = (t: number, night: number) => lampsAt(p, t, 0, night).map(l => l[3]);
    expect(Math.max(...power(.4, 0))).toBeLessThan(.4);
    expect(Math.max(...power(.4, 1))).toBeGreaterThan(1);
    expect(power(.02, 1).length).toBeGreaterThan(power(1, 1).length);
  });
  it('should keep the lamps on a machine that tilts, and draw them together when it points at us', () => {
    const heli = { kind: 'helicopter', size: 100, y: 200, way: 1 } as const, tail = (more: object) => lampsAt({ ...heli, ...more }, .5, 300, 1).pop()!;
    expect(tail({ tilt: -.2 })[1]).toBeGreaterThan(tail({})[1] + 5); // nose up, tail down
    expect(Math.abs(tail({ way: .05 })[0] - 300)).toBeLessThan(5);
    expect(tail({ way: -1 })[0]).toBeGreaterThan(300);
  });
  it('should shine the landing light at whoever is greeted, by day too', () => {
    const light = (glare: number) => lampsAt({ kind: 'helicopter', size: 30, y: 0, way: 1, glare }, 0, 0, 0)[0][3];
    expect(light(1.1)).toBeGreaterThan(light(0) + 1);
  });
});

/**
 * What flies over Lagos with an engine. Heights and speeds are the real ones:
 * - An airliner on its way in. Ikoyi lies about ten nautical miles from the runways at Ikeja, where the usual descent of three degrees leaves it some 900 m up, at about 90 m/s.
 * - A helicopter to or from the island. 300 m (1,000 ft) is as low as an aircraft may cross a city in Nigeria (Nig.CARs 8.8.1.5), and it cruises at about 60 m/s.
 */
export type Craft = 'plane' | 'helicopter';
export interface Lamp { along: number; up: number; c: readonly [number, number, number]; /** Steady, a flash each second, or a double flash. */ beat: 'steady' | 'beacon' | 'strobe'; power: number; /** Bright enough to be seen by day. */ day?: true }
interface Kind { metres: number; height: number; speed: number; lamps: (right: boolean) => Lamp[] }

const RED = [1, .1, .06] as const, GREEN = [.1, 1, .35] as const, WHITE = [1, .97, .9] as const;
/** Red on the left wing, green on the right one, white behind. We see the side it turns to us. `along` and `up` are parts of its length. */
export const CRAFT: Record<Craft, Kind> = {
  plane: { metres: 63.7, height: 900, speed: 90, lamps: right => [
    { along: .13, up: -.07, c: WHITE, beat: 'steady', power: 1.25, day: true }, { along: -.235, up: .085, c: right ? GREEN : RED, beat: 'steady', power: .8 }, { along: -.5, up: -.01, c: WHITE, beat: 'steady', power: .45 },
    { along: -.235, up: .085, c: WHITE, beat: 'strobe', power: 1.7, day: true }, { along: .03, up: -.09, c: RED, beat: 'beacon', power: 1.3, day: true }] },
  helicopter: { metres: 16.7, height: 300, speed: 60, lamps: right => [
    { along: .26, up: -.1, c: WHITE, beat: 'steady', power: .8, day: true }, { along: 0, up: -.08, c: right ? GREEN : RED, beat: 'steady', power: .6 }, { along: -.48, up: .11, c: RED, beat: 'beacon', power: 1.2, day: true }] }
};
/** aircraft.webp: a plane, and a helicopter with its rotor in four places. The machine is `body` pixels long in a cell of w by h. */
export const SHEET = { w: 128, h: 56, body: 116, cells: 5 } as const;

export interface Flight { kind: Craft; at: number; /** Length on the screen and pixels a second. */ size: number; pace: number; y: number; way: 1 | -1 }

/** The horizon is at eye level, so a thing is as long for its height above that line as it really is for its real height. */
export function launch(kind: Craft, at: number, w: number, y: number, horizon: number, random: () => number): Flight {
  const { metres, height, speed } = CRAFT[kind], metre = (horizon - y) / height;
  // Planes come in from the sea, the way every arrival does that day. A helicopter goes out and comes back.
  return { kind, at, size: metres * metre, pace: speed * metre, y, way: kind === 'plane' ? -1 : random() < .5 ? 1 : -1 };
}
export function craftAt(f: Flight, t: number, w = 0): { x: number; pose: number } {
  const gone = f.pace * t - f.size;
  return { x: f.way > 0 ? gone : w - gone, pose: f.kind === 'plane' ? 0 : 1 + Math.floor(t * 13) % 4 };
}
export const craftGone = (f: Flight, t: number, w: number): boolean => f.pace * t > w + f.size * 2;

/** Helicopters fly by daylight and take turns with the planes, which come in day and night. */
export const craftFor = (hour: number, last: Craft | null): Craft => hour >= 6.5 && hour < 18.5 && last === 'plane' ? 'helicopter' : 'plane';
/** Seconds of empty sky after one of them. */
export const quiet = (random: () => number): number => 38 + random() * 40;
export const FIRST_CRAFT = 14;

/** How bright a lamp is at a moment. */
export function flash(beat: Lamp['beat'], t: number): number {
  if (beat === 'steady') return 1;
  const at = t % 1.2;
  return beat === 'beacon' ? Math.exp(-(((at - .5) / .11) ** 2)) : at < .055 || at > .15 && at < .205 ? 1 : 0;
}

/** What the lamps show at this moment, as points for the lamp shader: x, y, width, strength, then the colour. By day only the ones marked for it can be made out. */
export function lampsAt(f: Flight, t: number, x: number, night: number): number[][] {
  return CRAFT[f.kind].lamps(f.way > 0).flatMap(({ along, up, c, beat, power, day }) => {
    const dark = Math.min(1, Math.max(0, night)), by = !day ? 0 : beat === 'steady' ? .1 : .3, on = flash(beat, t) * power * (by + (1 - by) * dark);
    return on > .02 ? [[x + along * f.size * f.way, f.y - up * f.size, Math.max(9, f.size * .62) * (.7 + .5 * power), on, ...c, 1]] : [];
  });
}

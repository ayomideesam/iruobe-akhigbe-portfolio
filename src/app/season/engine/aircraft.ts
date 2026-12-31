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
    { along: .22, up: -.09, c: WHITE, beat: 'steady', power: .8, day: true }, { along: -.08, up: -.07, c: right ? GREEN : RED, beat: 'steady', power: .6 }, { along: -.54, up: .145, c: RED, beat: 'beacon', power: 1.2, day: true }] }
};
/** aircraft.webp: the plane, `body` pixels long in a picture of w by h. The helicopter has a sheet of its own (`rooftop.ts`). */
export const SHEET = { w: 128, h: 56, body: 116 } as const;

export interface Flight { kind: Craft; at: number; /** Length on the screen and pixels a second. */ size: number; pace: number; y: number; way: 1 | -1 }

/** The horizon is at eye level, so a thing is as long for its height above that line as it really is for its real height. */
export function launch(kind: Craft, at: number, w: number, y: number, horizon: number, random: () => number): Flight {
  const { metres, height, speed } = CRAFT[kind], metre = (horizon - y) / height;
  // Planes come in from the sea, the way every arrival does that day. A helicopter goes out and comes back.
  return { kind, at, size: metres * metre, pace: speed * metre, y, way: kind === 'plane' ? -1 : random() < .5 ? 1 : -1 };
}
export function craftAt(f: Flight, t: number, w = 0): number {
  const gone = f.pace * t - f.size;
  return f.way > 0 ? gone : w - gone;
}
export const craftGone = (f: Flight, t: number, w: number): boolean => f.pace * t > w + f.size * 2;

/** Helicopters fly by daylight and take turns with the planes, which come in day and night. In the hours when they land, the first to come is a helicopter. */
export const craftFor = (hour: number, last: Craft | null, lands = false): Craft => hour >= 6.5 && hour < 18.5 && (last === 'plane' || lands && !last) ? 'helicopter' : 'plane';
/** Seconds of empty sky after one of them. */
export const quiet = (random: () => number): number => 38 + random() * 40;
export const FIRST_CRAFT = 14, FIRST_LANDING = 4;

/** How bright a lamp is at a moment. */
export function flash(beat: Lamp['beat'], t: number): number {
  if (beat === 'steady') return 1;
  const at = t % 1.2;
  return beat === 'beacon' ? Math.exp(-(((at - .5) / .11) ** 2)) : at < .055 || at > .15 && at < .205 ? 1 : 0;
}

/** How the machine stands: `way` is how much of its length shows and which way it points, `tilt` the angle on the screen. The first lamp lights its way: how far that is on, and how much brighter than by itself. */
export interface Stance { kind: Craft; size: number; y: number; way: number; tilt?: number; ahead?: number; glare?: number }

/** What the lamps show at this moment, as points for the lamp shader: x, y, width, strength, then the colour. By day only the ones marked for it can be made out. */
export function lampsAt({ kind, size, y, way, tilt = 0, ahead = 1, glare = 0 }: Stance, t: number, x: number, night: number): number[][] {
  const cos = Math.cos(tilt), sin = Math.sin(tilt), wide = kind === 'plane' ? Math.max(9, size * .62) : Math.max(7, size * .44);
  return CRAFT[kind].lamps(way > 0).flatMap(({ along, up, c, beat, power, day }, i) => {
    const dark = Math.min(1, Math.max(0, night)), by = !day ? 0 : beat === 'steady' ? .1 : .3, on = flash(beat, t) * power * (by + (1 - by) * dark) * (i ? 1 : ahead) + (i ? 0 : glare);
    const dx = along * size * way, dy = -up * size;
    return on > .02 ? [[x + dx * cos - dy * sin, y + dx * sin + dy * cos, wide * (.7 + .5 * power), on, ...c, 1]] : [];
  });
}

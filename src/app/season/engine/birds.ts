/**
 * birds.webp: one wingbeat of four animals in six poses, a row each, and the kingfisher once more, hovering. Sizes are pixels of that file, and every head points right at the
 * same place in its picture. In the kingfisher's row the last pose is its dive, drawn round its middle.
 */
export const BIRDS = { columns: 6, rows: 5, w: 120, h: 148, /** Tip of the bill. */ headX: 118, headY: 87, /** Bill to tail. */ body: 104 } as const;

export type Kind = 'egret' | 'kite' | 'kingfisher' | 'bat';

/**
 * Everything here is in metres and seconds, and the scene's own perspective turns it into pixels, the same one the fish and the canoe obey.
 * Speeds: straw-coloured fruit bat 10.2 m/s and 4.1 beats a second (O'Mara et al. 2019, tracked in Ghana); kites 8 m/s over the ground
 * (GPS, red kite) and mostly gliding. Heights: egrets 17 m on average (Qinling railway survey), foraging kites 5 to 60 m, a hovering pied
 * kingfisher .5 to 12 m, beating 5.4 to 9.5 times a second with its bill 76 degrees down (Katzir et al. 2018). The egret's speed, the bats' height
 * and the wingbeats of egret and kite have no direct source: they are estimates, the beats from Pennycuick's formula for body mass and wings.
 */
interface Habit {
  row: number;
  /** Bill to tail, or to the toes of an egret. The kite and the bat go by their wings, which are what one sees of them. */
  length: number;
  speed: number;
  /** Wingbeats a second. */
  beat: number;
  /** Height above the water. */
  height: readonly [low: number, high: number];
  /** How far off it passes on a laptop, as pixels to a metre. */
  metre: number;
  /** How many travel together. */
  flock: readonly [least: number, most: number];
  poses: number;
}

export const HABITS: Record<Kind, Habit> = {
  egret: { row: 0, length: .58, speed: 11, beat: 4.4, height: [8, 17], metre: 24, flock: [5, 9], poses: 6 },
  kite: { row: 1, length: .62, speed: 8.5, beat: 2.7, height: [12, 30], metre: 19, flock: [1, 1], poses: 6 },
  kingfisher: { row: 2, length: .28, speed: 9, beat: 7.5, height: [2.5, 5], metre: 40, flock: [1, 1], poses: 5 },
  bat: { row: 3, length: .31, speed: 10.2, beat: 4.1, height: [9, 18], metre: 26, flock: [6, 10], poses: 6 }
};
/** The row of a kingfisher standing on the air. */
export const HOVERING = 4;

/** Who is about, and when. Egrets leave their roost in the morning and come back to it before sunset. */
const TIMES: readonly (readonly [from: number, to: number, kind: Kind])[] = [
  [5.2, 6.1, 'bat'], [6.1, 8.75, 'egret'], [8.75, 11.5, 'kingfisher'], [11.5, 15.25, 'kite'], [15.25, 16.5, 'kingfisher'], [16.5, 18.5, 'egret'], [18.5, 21, 'bat']
];
export const kindAt = (hour: number): Kind | null => TIMES.find(([from, to]) => hour >= from && hour < to)?.[2] ?? null;

/** Seconds between two flights, and before the first one. */
export const FIRST_FLIGHT = 3;
export const pause = (random: () => number): number => 9 + random() * 13;

export interface Flyer {
  kind: Kind; at: number;
  /** Where it starts, pixels to a metre at its distance, and pixels from bill to tail. */
  x: number; y: number; metre: number; size: number;
  /** Its own rhythm, so that no two move in step, and pixels a second. */
  phase: number; beat: number; pace: number;
  /** Where a kingfisher stops to fish: the place across the screen, and the water under it. */
  fish?: { x: number; line: number };
  /** Something startled it: when, in seconds after it came in, how many pixels it climbs, and how much of its speed it has yet to pick up, 0 to 1. */
  alarm?: { at: number; climb: number; lag: number };
}
export interface Sky { w: number; /** The horizon, and the highest free line under the bells. */ horizon: number; top: number; /** Height of the viewer's eye above the water, in metres. */ eye: number; /** Size of things on this screen: 1 on a laptop. */ scale: number; }
export interface Pose { x: number; y: number; angle: number; /** Column in the sheet. */ pose: number; hovers: boolean; /** Centred on the body, as the dive is. */ dive: boolean; hidden: boolean }

/** A flock that has just come in at the far left, or, when a day is running past, is already part of the way across. */
export function flight(kind: Kind, at: number, sky: Sky, random: () => number, along = 0, near?: number): Flyer[] {
  const { length, speed, beat, flock: [least, most], height: [low, high], metre } = HABITS[kind], n = least + Math.floor(random() * (most - least + 1)), up = sky.horizon - sky.top;
  // Where the sky on the screen is too shallow for its height, it passes further away. It never flies lower than it would.
  const m = near ?? Math.min(metre * sky.scale, up / (low * 1.12 - sky.eye)), height = low + (Math.max(low, Math.min(high, up / m + sky.eye)) - low) * random(), y = sky.horizon - (height - sky.eye) * m, body = length * m;
  return Array.from({ length: n }, (_, i) => {
    const bat = kind === 'bat';
    // Egrets trail behind their leader in a loose, uneven line. Bats keep no order at all.
    const back = bat ? random() * n * 3.4 : i * (1.5 + random() * .7), side = bat ? (random() - .5) * 7 : (i % 2 ? 1 : -.75) * Math.ceil(i / 2) * (.6 + random() * .35);
    return {
      kind, at, metre: m, x: along * sky.w - body * (1 + back), y: Math.min(sky.horizon - (low * .85 - sky.eye) * m, Math.max(sky.top, y + side * body)), size: body * (.94 + random() * .12),
      phase: random() * 6, beat: beat * (.95 + random() * .1), pace: speed * m * (bat ? .9 + random() * .2 : .99 + random() * .02)
    };
  });
}

/** Seconds a kingfisher takes to stop, hovers, stays under, and needs to get back to its height. It falls as anything falls. */
const BRAKE = .9, HOVER = 4.2, UNDER = .6, CLIMB = 1.7, G = 9.8;
const falling = (f: Flyer): number => Math.sqrt(2 * Math.max(1, (f.fish?.line ?? 0) - f.y) / (G * f.metre));
/** Seconds after it came in when it hits the water, and when it leaves it. */
export function strikes(f: Flyer): [down: number, up: number] | null {
  if (!f.fish) return null;
  const hit = (f.fish.x - f.x) / f.pace + BRAKE / 2 + HOVER + falling(f);
  return [hit, hit + UNDER];
}

const wing = (f: Flyer, t: number, rate = f.beat) => { const { poses } = HABITS[f.kind]; return Math.floor(((t * rate + f.phase) % 1) * poses) % poses; };

/**
 * A startled bird beats harder, lifts its bill, climbs and hurries on, at most a third faster than it was: 14 m/s for an egret, and as long
 * as its breath lasts. Bats throw themselves up and down as well. It is a guess at how much, there is no measurement of these four over a lagoon.
 */
const HURRY = .28, EFFORT = .4, WINDED = 4;
export function startle(f: Flyer, t: number, delay: number, top: number, random: () => number): Flyer {
  if (f.alarm) return f;
  const lift = (y: number) => Math.min(f.metre * (2.4 + random() * 2.8), Math.max(0, y - top));
  if (!f.fish) return { ...f, alarm: { at: t + delay, climb: lift(f.y), lag: 0 } };
  // A kingfisher that has not dropped yet gives up its fish. One that is falling, or under water, has heard nothing.
  const [down, up] = strikes(f) as [number, number], start = down - falling(f), brake = start - HOVER - BRAKE;
  if (t >= start && t < up + CLIMB || t < 0) return f;
  const now = flyerAt(f, t), left: Flyer = { ...f, fish: undefined, at: f.at + t, x: now.x, y: 0, phase: f.phase + t * f.beat };
  left.y = now.y - cruise(left, 0).y;
  return { ...left, alarm: { at: 0, climb: lift(now.y), lag: t > up ? 0 : Math.max(0, Math.min(1, (t - brake) / BRAKE)) } };
}

/** One animal, `t` seconds after its flock came in. */
export function flyerAt(f: Flyer, t: number): Pose {
  const now = cruise(f, t), s = f.alarm ? t - f.alarm.at : 0;
  if (!f.alarm || s <= 0) return now;
  const { climb, lag } = f.alarm, settle = (time: number) => 1 - Math.exp(-s / time), extra = f.pace * (HURRY * (s - .6 * settle(.6)) - lag * .7 * settle(.7));
  const jink = f.kind === 'bat' ? Math.sin(s * 6.5 + f.phase * 2) * f.metre * .45 * Math.min(1, s * 3) * Math.exp(-s / 1.3) : 0;
  return {
    ...now, x: now.x + extra, y: now.y - climb * (1 - (1 + s / .7) * Math.exp(-s / .7)) + jink, angle: now.angle - .36 * s / .45 * Math.exp(1 - s / .45),
    pose: f.kind === 'kite' && s > WINDED ? now.pose : wing(f, t + EFFORT * WINDED * settle(WINDED))
  };
}

/** The same, left in peace. */
function cruise(f: Flyer, t: number): Pose {
  const x = f.x + f.pace * t, beat = (t * f.beat + f.phase) * Math.PI * 2, plain = { dive: false, hidden: false, hovers: false };
  // Holds its wings out and leans on the wind, with a few beats now and then.
  if (f.kind === 'kite') return { ...plain, x, y: f.y + Math.sin(t * .5 + f.phase) * f.metre * .5, angle: Math.cos(t * .5 + f.phase) * .05, pose: (t + f.phase) % 8 < 1.5 ? wing(f, t) : 1 };
  if (f.kind === 'bat') return { ...plain, x, y: f.y + Math.sin(t * 1.1 + f.phase * 2) * f.metre * .3 - Math.cos(beat) * f.size * .06, angle: Math.cos(t * 1.1 + f.phase * 2) * .04, pose: wing(f, t) };
  if (f.kind === 'egret' || !f.fish) return { ...plain, x, y: f.y + Math.sin(t * .8 + f.phase) * f.metre * .12 - Math.cos(beat) * f.size * .04, angle: 0, pose: wing(f, t) };

  const [down, up] = strikes(f) as [number, number], { x: spot, line } = f.fish, start = down - falling(f), stop = start - HOVER, brake = stop - BRAKE;
  if (t < brake) return { ...plain, x, y: f.y, angle: 0, pose: wing(f, t) };
  if (t < stop) { const k = (t - brake) / BRAKE; return { ...plain, x: spot - f.pace * BRAKE / 2 * (1 - k) ** 2, y: f.y, angle: -.45 * k, pose: wing(f, t) }; } // rears up to stop
  if (t < start) { const k = Math.min(1, t - stop, (start - t) * 3); return { ...plain, hovers: true, x: spot + Math.sin((t - stop) * 1.9) * f.size * .1 * k, y: f.y + Math.sin((t - stop) * 3.1) * f.size * .07 * k, angle: 0, pose: wing(f, t) }; }
  if (t < down) return { ...plain, x: spot, y: f.y + G * f.metre * (t - start) ** 2 / 2, angle: .3, pose: 5, dive: true };
  if (t < up) return { x: spot, y: line, angle: 0, pose: 5, hovers: false, dive: true, hidden: true };
  const s = t - up, k = Math.min(1, s / CLIMB), away = f.pace * (.25 * Math.min(s, CLIMB) + .75 * CLIMB * k * k / 2 + Math.max(0, s - CLIMB));
  return { ...plain, x: spot + away, y: line + (f.y - line) * k * k * (3 - 2 * k), angle: -.5 * (1 - k), pose: wing(f, t) };
}

/** Whether it has left on the right. */
export const gone = (f: Flyer, t: number, w: number): boolean => !(f.fish && t < (strikes(f) as [number, number])[1]) && flyerAt(f, t).x > w + f.size * 2;

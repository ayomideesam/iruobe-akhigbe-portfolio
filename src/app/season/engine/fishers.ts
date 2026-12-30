/**
 * fishers.webp: two teenagers with a cast net, in rows of nine. 60 pictures of one cast (swing, throw, haul in), then twelve in which
 * the net waits and the one at the back moves the paddle from behind him to in front. All sizes are pixels of that file.
 */
export const FISHERS = {
  frames: 72, columns: 9, w: 290, h: 132, gap: 3,
  /** The boat: its length, its middle from the left of a picture, and its length in metres (the one standing is 1.68 m). */
  hull: 223, middle: 116.5, metres: 5.2,
  /** How much of a picture is under water. */
  draught: .036
} as const;

/** What came up in the net. */
export type Luck = 'fish' | 'none';

/**
 * catch.webp, cut to the same size: the last of the haul with fish in the net, then the fish tipped into the bowl and a fist in the air,
 * then the empty net and the long face. Its pictures are counted on from those of fishers.webp.
 */
export const CATCH = { frames: 107, full: FISHERS.frames, pour: FISHERS.frames + 11, empty: FISHERS.frames + 59 } as const;
const REACTION = 48;

/**
 * home.webp, cut to the same size again: both stand up, fold the net into the basket and sit down to their paddles, then two strokes of
 * both rowing. The same pictures backwards are how they begin.
 */
export const HOME = { frames: 132, first: CATCH.full + CATCH.frames, row: CATCH.full + CATCH.frames + 84 } as const;
const HOMEWARD = 12, PACKED = HOME.row - HOME.first, STROKES = HOME.first + HOME.frames - HOME.row;

const CAST = 60, STROKE = 12;
/** The first picture in which the net is under water, and the one in which it hangs clear of it again. */
const UNDER = 22, CLEAR = 49;
/** Pictures of the line running into the water, for as long as the net is left to sink. */
const SOAK = [24, 25, 26, 27, 28, 27, 26, 25] as const, SOAKS = 3;
/** Pictures a second: paddling, throwing (as filmed), waiting for the net, hauling, and what they make of it (as filmed). */
const PADDLE = 7, THROW = 12, WAIT = 5, HAUL = 9, REACT = 12;
/** Once round for the paddle, starting beside its owner: there it is where the cast begins and ends. It passes there on the way back too. */
const ROUND = 2 * (STROKE - 1), BESIDE = 5, BACK = ROUND - 2 * BESIDE;

/** As fractions of the hull, from its middle: the one who throws, and as far as the open net reaches. */
const BOY = .1, REACH = .76;

export interface FishingWater {
  w: number; horizon: number;
  /** The waterline of whatever floats nearest the viewer, and pixels in a metre there. */
  near: number; metre: number;
  /** What already floats there or covers the water, from left to right edge. */
  taken: readonly (readonly [from: number, to: number])[];
}
/** `room` is how far the boat can go either way without touching what is there. */
export interface FishingSpot { x: number; line: number; hull: number; room: number; net: { left: number; right: number } }

/**
 * Open water for the boat: nearer than the canoe passes, further out than the buoys. Where nothing is wide enough, as on a phone beside
 * the tree, its stern lies behind whatever is there and the one with the net stays in sight. Null where not even that fits.
 */
export function fishingSpot({ w, horizon, near, metre, taken }: FishingWater): FishingSpot | null {
  const free: [number, number][] = [];
  let from = 4;
  for (const [a, b] of [...taken].sort((p, q) => p[0] - q[0])) { if (a > from) free.push([from, a]); from = Math.max(from, b); }
  if (w - 4 > from) free.push([from, w - 4]);
  const at = (x: number, k: number, hull: number, room = 0): FishingSpot => ({ x, line: horizon + (near - horizon) * k, hull, room, net: { left: x + BOY * hull, right: x + REACH * hull } });
  const [a, b] = free.reduce((best, gap) => gap[1] - gap[0] > best[1] - best[0] ? gap : best, [0, 0]);
  for (const k of [.34, .3, .27]) {
    const hull = FISHERS.metres * metre * k;
    const spare = b - a - (.5 + REACH) * hull - 8;
    if (spare >= 0) return at((a + b) / 2 - (REACH - .5) / 2 * hull, k, hull, spare / 2);
  }
  const k = .27, hull = FISHERS.metres * metre * k;
  return b - a >= (REACH - BOY) * hull ? at(b - REACH * hull, k, hull) : null;
}

/** By daylight only, sunrise to sunset around New Year: small boats are off the lagoon before dark. */
export const atWork = (clock: number): boolean => clock >= 7 && clock < 18.5;

/** Steps of paddling before a cast: about six to twelve seconds, or as many as it takes to get to the next place. */
export function patience(random: () => number, least = 0): number {
  let steps = 2 * ROUND + Math.floor(random() * 3) * ROUND;
  if (random() >= .5) steps += BACK - ROUND;
  while (steps / PADDLE < least) steps += ROUND;
  return steps;
}

/** Somebody calls: how many steps are left until the paddle is back beside its owner and the net can go. */
export function sooner(t: number, steps: number): number {
  const now = t * PADDLE;
  if (now >= steps) return steps;
  const round = Math.floor(now / ROUND) * ROUND;
  return Math.min(steps, now <= round + BACK ? round + BACK : round + ROUND);
}

/** The picture of the paddle, `t` seconds after the last cast, or on the way home. */
export function paddling(t: number): number {
  const n = (Math.floor(t * PADDLE) + BESIDE) % ROUND;
  return CAST + (n < STROKE ? n : ROUND - n);
}

const thrown = UNDER / THROW, soaked = SOAKS * SOAK.length / WAIT;
/** Seconds after the throw begins when the net meets the water, and when it is out of it again. */
export const NET_IN = thrown, NET_OUT = thrown + 2 / THROW + soaked + (CLEAR - SOAK[0]) / HAUL;
const WHOLE = thrown + 2 / THROW + soaked + (CAST - SOAK[0]) / HAUL;

/** One time out on the water: four or five casts, which of them comes up empty, if any, and where between the ends of their water it begins. */
export interface Outing { casts: number; blank: number; start: number }
/** It is the third that does, nine times in ten: one cast in five over all. */
export const outing = (random: () => number): Outing => ({ casts: random() < .5 ? 4 : 5, blank: random() < .9 ? 2 : -1, start: random() });
export const luckOf = (cast: number, { blank }: Outing): Luck => cast === blank ? 'none' : 'fish';

/** Where they lie for a cast, off their middle: forward after a catch, further back after the next, then again where they were lucky. */
export function placeOf(cast: number, { hull, room }: FishingSpot, { start }: Outing): number {
  const on = Math.min(.5 * hull, room), back = Math.min(.35 * hull, room), first = back - room + (2 * room - back - on) * start;
  return first + [0, on, -back, on, 0][cast % 5];
}

/** The picture `t` seconds after they begin to pack up, or to unpack. Null when they are done. */
export function packing(t: number, backwards = false): number | null {
  const n = Math.floor(t * HOMEWARD);
  return n >= PACKED ? null : backwards ? HOME.row - 1 - n : HOME.first + n;
}
/** The picture of both rowing, and the seconds that two strokes take. */
export const rowing = (t: number): number => HOME.row + ((Math.floor(t * HOMEWARD) % STROKES) + STROKES) % STROKES;
export const STROKE_PAIR = STROKES / HOMEWARD;

/** Rowing in or home goes this much faster than the canoe passes. */
export const ROW = 1.5;
/** Pixels a second on the way in, `left` before the place: they let the boat run out. */
export const inward = (left: number, pace: number): number => Math.min(pace, 1.5 + left * .7);
/** Seconds until they are there, so that they come to rest at the end of a stroke. */
export function arrival(left: number, pace: number): number {
  const slows = Math.min(left, Math.max(0, (pace - 1.5) / .7));
  return (left - slows) / pace + Math.log((1.5 + slows * .7) / 1.5) / .7;
}
/** How far into its round the paddle is, in seconds: it goes on from there when they arrive. */
export const inStroke = (t: number): number => t * PADDLE % ROUND / PADDLE;

/** The picture `t` seconds into a turn of `steps` of paddling, one cast and what came of it. Null when the turn is over. */
export function castAt(t: number, steps: number, luck: Luck | null = null): number | null {
  const wait = steps / PADDLE, s = t - wait;
  if (s < 0) return paddling(t);
  if (s >= WHOLE) {
    const n = Math.floor((s - WHOLE) * REACT);
    return luck && n < REACTION ? (luck === 'fish' ? CATCH.pour : CATCH.empty) + n : null;
  }
  const flown = SOAK[0] / THROW;
  if (s < flown) return Math.floor(s * THROW);
  if (s < flown + soaked) return SOAK[Math.floor((s - flown) * WAIT) % SOAK.length];
  const n = Math.min(CAST - 1, SOAK[0] + Math.floor((s - flown - soaked) * HAUL));
  return luck === 'fish' && n >= CLEAR ? CATCH.full + n - CLEAR : n;
}

/** Seconds into a turn at which the throw begins. */
export const throwsAt = (steps: number): number => steps / PADDLE;

/** Standing still, the canoe rests clear of them: to the right, or as far to the right as the screen goes. */
export const besideThem = (spot: FishingSpot, canoe: number, w: number): number => Math.min(spot.x + spot.hull / 2 + canoe * .85, w - canoe * .55);

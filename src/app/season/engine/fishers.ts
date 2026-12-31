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
/**
 * Four more sheets, counted on from there. basket.webp: the net swings further back, so that the fish fall into the basket and not the bowl.
 * wave.webp: both seated, an arm in the air. turn.webp: the canoe comes round, bow right to bow left, with a full bowl; its pictures are taller.
 */
export const BASKET = { frames: 20, first: HOME.first + HOME.frames, from: 9, lands: 18 } as const;
export const WAVE = { frames: 48, first: BASKET.first + BASKET.frames } as const;
export const TURN = { frames: 73, first: WAVE.first + WAVE.frames, h: 144 } as const;
/** The boat turns round a point behind the end that comes nearer, so that end sits lower on the screen: by this many pixels in a picture. */
export const turnDip = (n: number): number => 8.7 * Math.sin(Math.PI * Math.max(0, Math.min(1, n / (TURN.frames - 1)))) ** 1.2;
export type Sheet = 'fishers' | 'catch' | 'home' | 'basket' | 'wave' | 'turn';
/** Which file a picture is in, its number there, and how tall it is. */
export function sheetOf(picture: number): { sheet: Sheet; n: number; h: number } {
  const [sheet, first] = ([['turn', TURN.first], ['wave', WAVE.first], ['basket', BASKET.first], ['home', HOME.first], ['catch', CATCH.full], ['fishers', 0]] as const).find(([, from]) => picture >= from) as [Sheet, number];
  return { sheet, n: picture - first, h: sheet === 'turn' ? TURN.h : FISHERS.h };
}
/** heap.webp: a little, more and a lot of fish. It lies behind the basket and the bowl, whose rims are here, as pixels of a picture. */
export const HEAP = { w: 64, h: 22, gap: 3, basket: { x: 98.3, y: 105.6, wide: 24 }, bowl: { x: 121, y: 110.4, wide: 24 } } as const;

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
/** So much of the net must be in view at the least. */
const SHORT = .5;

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

/**
 * Where they fish in the course of a day, from left to right. Beside the words there are up to three places: the strip before them, where
 * `strip` runs from the buoy to the first letter; the open water in the middle, by the raft; and the water past the last buoy. A phone has one.
 */
export function fishingPlaces(water: FishingWater, strip: readonly [number, number] | null): FishingSpot[] {
  const { w, horizon, near, metre, taken } = water, only = fishingSpot(water);
  if (!strip || !only) return only ? [only] : [];
  const free: [number, number][] = [];
  let from = 4;
  for (const [a, b] of [...taken].sort((p, q) => p[0] - q[0])) { if (a > from) free.push([from, a]); from = Math.max(from, b); }
  if (w - 4 > from) free.push([from, w - 4]);
  const k = [.34, .3].find(q => free.filter(([a, b]) => b - a >= (.5 + REACH) * FISHERS.metres * metre * q + 8).length > 1) ?? .27, hull = FISHERS.metres * metre * k;
  const at = (x: number, room = 0): FishingSpot => ({ x, line: horizon + (near - horizon) * k, hull, room, net: { left: x + BOY * hull, right: x + REACH * hull } });
  const inside = ([a, b]: readonly [number, number]): FishingSpot => {
    const spare = b - a - (.5 + REACH) * hull - 8;
    if (spare >= 0) return at((a + b) / 2 - (REACH - .5) / 2 * hull, spare / 2);
    // Tight: rather both of them in full view and the far edge of the net behind the raft than the one at the stern behind the words.
    return b - a >= (.5 + SHORT) * hull + 4 ? at(a + .5 * hull + 4) : at(b - REACH * hull);
  };
  const wide = free.filter(([a, b]) => b - a >= (REACH - BOY) * hull), last = wide.pop();
  const middle = wide.reduce<[number, number] | null>((best, gap) => !best || gap[1] - gap[0] > best[1] - best[0] ? gap : best, null);
  // In the strip the bow comes up to the words, and the one at the stern may be behind the buoy.
  const [a, b] = strip, first = Math.min(a + .42 * hull, b - .51 * hull);
  return [...(first >= a + .05 * hull ? [at(first)] : []), ...(middle ? [inside(middle)] : []), ...(last ? [inside(last)] : [])];
}

/** By daylight only, sunrise to sunset around New Year: small boats are off the lagoon before dark. */
export const atWork = (clock: number): boolean => clock >= 7 && clock < 18.5;

/** Steps of paddling before a cast: up to about six seconds, or as many as it takes to get to the next place. */
export function patience(random: () => number, least = 0): number {
  let steps = (1 + Math.floor(random() * 2)) * ROUND;
  if (random() >= .5) steps += BACK - ROUND;
  while (steps / PADDLE < least) steps += ROUND;
  return steps;
}

/** They wait with the cast for as long as it takes to answer somebody. */
export const later = (steps: number): number => steps + ROUND;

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

/** Where they lie for a cast, off their middle: forward after a catch, further back after the next, then again where they were lucky. */
export function placeOf(cast: number, { hull, room }: FishingSpot, start: number): number {
  const on = Math.min(.5 * hull, room), back = Math.min(.35 * hull, room), first = back - room + (2 * room - back - on) * start;
  return first + [0, on, -back, on, 0][cast % 5];
}

/** The picture `t` seconds after they begin to pack up, or to unpack. Null when they are done. */
export function packing(t: number, backwards = false): number | null {
  const n = Math.floor(t * HOMEWARD);
  return n >= PACKED ? null : backwards ? HOME.row - 1 - n : HOME.first + n;
}
/** The picture of both rowing, by how many pairs of strokes they have made, and the seconds that such a pair takes. */
export const rowing = (pairs: number): number => HOME.row + ((Math.floor(pairs * STROKES + 1e-6) % STROKES) + STROKES) % STROKES;
export const STROKE_PAIR = STROKES / HOMEWARD;

/** Rowing from place to place goes this much faster than the canoe passes: a good metre a second. */
export const ROW = 2;
const GATHER = 2.5, RUN_OUT = 3.2;
/** Seconds it takes to row `way` pixels at `pace`: they gather speed, and let the boat run out. */
export const rowTime = (way: number, pace: number): number => Math.max(way / pace + (GATHER + RUN_OUT) / 2, GATHER + RUN_OUT);
/** How much of the way lies behind them after `t` seconds, from 0 to 1. */
export function rowed(t: number, way: number, pace: number): number {
  const T = rowTime(way, pace), full = T - (GATHER + RUN_OUT) / 2; // seconds at full speed that would cover the same way
  if (t <= 0) return 0;
  if (t >= T) return 1;
  if (t < GATHER) return t * t / 2 / GATHER / full;
  if (t > T - RUN_OUT) return 1 - (T - t) ** 2 / 2 / RUN_OUT / full;
  return (t - GATHER / 2) / full;
}

/** The picture `t` seconds into them waving, or turning the boat to the left or back. Null when they are done. */
export const waving = (t: number): number | null => t * HOMEWARD < WAVE.frames ? WAVE.first + Math.floor(t * HOMEWARD) : null;
export function turning(t: number, back = false): number | null {
  const n = Math.floor(t * HOMEWARD);
  return n < TURN.frames ? TURN.first + (back ? TURN.frames - 1 - n : n) : null;
}

/** The picture `t` seconds into a turn of `steps` of paddling, one cast and what came of it. Null when the turn is over. `basket`: the fish go in there. */
export function castAt(t: number, steps: number, luck: Luck | null = null, basket = false): number | null {
  const wait = steps / PADDLE, s = t - wait;
  if (s < 0) return paddling(t);
  if (s >= WHOLE) {
    const n = Math.floor((s - WHOLE) * REACT);
    if (!luck || n >= REACTION) return null;
    if (luck === 'none') return CATCH.empty + n;
    return basket && n >= BASKET.from && n < BASKET.from + BASKET.frames ? BASKET.first + n - BASKET.from : CATCH.pour + n;
  }
  const flown = SOAK[0] / THROW;
  if (s < flown) return Math.floor(s * THROW);
  if (s < flown + soaked) return SOAK[Math.floor((s - flown) * WAIT) % SOAK.length];
  const n = Math.min(CAST - 1, SOAK[0] + Math.floor((s - flown - soaked) * HAUL));
  return luck === 'fish' && n >= CLEAR ? CATCH.full + n - CLEAR : n;
}

/** Whether the fish of this cast have dropped into the basket or the bowl by now. */
export const poured = (t: number, steps: number): boolean => (t - steps / PADDLE - WHOLE) * REACT >= BASKET.lands;

/** Seconds into a turn at which the throw begins. */
export const throwsAt = (steps: number): number => steps / PADDLE;

/** Standing still, the canoe rests clear of them: to the right, or as far to the right as the screen goes. */
export const besideThem = (spot: { x: number; hull: number }, canoe: number, w: number): number => Math.min(spot.x + spot.hull / 2 + canoe * .85, w - canoe * .55);

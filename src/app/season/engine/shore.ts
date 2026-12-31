import { FISHERS } from './fishers';

/**
 * shore.webp: how the teenagers' day begins. Rows of ten pictures of both with the canoe (they carry it in on their heads, set it down and
 * walk off; it lies there; they load it), then one row of each of them walking by himself. Half the size of the film it was cut from.
 * Everything here is counted in pixels and pictures of that film: 24 a second, of which the file keeps every other one.
 */
export const SHORE = {
  /** A picture of both, in the file and in the film: where its left top corner lies there. */
  both: { w: 276, h: 100, columns: 10, x: 14, y: 166 }, one: { w: 52, h: 72, top: 1250, y: 222 }, gap: 2, scale: 2,
  /** The canoe at rest: its middle and its length, and the ground under their feet. */
  middle: 379, hull: 348, ground: 357
} as const;
const RATE = 24, STEP = 2;

/** Pictures of both. `CARRY` and `LOAD` begin with these pictures of the two films. */
export const ALONE = 70;
const CARRY = { cell: 0, from: 8, to: 146 }, LOAD = { cell: 71, from: 84, to: 168 };
/** One of them walking: his first picture in the row, how many there are, how far that round takes him, and where he is as it begins. */
interface Walk { cell: number; pictures: number; stride: number; at: number }
const WALKS = {
  whiteOut: { cell: 0, pictures: 12, stride: -116.4, at: 159 }, yellowOut: { cell: 12, pictures: 12, stride: -117, at: 153 },
  yellowIn: { cell: 24, pictures: 11, stride: 128, at: 64 }, whiteIn: { cell: 35, pictures: 12, stride: 112.8, at: 58 }
} satisfies Record<string, Walk>;
/** With the canoe on their heads: a round of thirteen pictures, and how far it takes them. */
const PORTER = { pictures: 13, stride: 96 };
/** A single picture reaches this far to the left of his middle, and to the right with the basket in front of him. */
const LEFT = 38, RIGHT = 66;
/** Seconds out of sight for the basket, the net and the paddles, and how long they stand by the loaded canoe. */
const AWAY = 4, READY = .7;

/** climb.webp: how they get in, one after the other, on the same frame as the pictures of both. Backwards it is how they get out. */
export const CLIMB = { frames: 73 } as const;

/** One picture to draw: which, whether it is of one of them alone, and where its left edge goes. */
export interface Piece {
  cell: number; one: boolean; x: number;
  /** It is in climb.webp. */
  climb?: boolean;
  /** Seen in a mirror: they face the other way. */
  flip?: boolean;
  /** How wide it still is while he turns on his heel, from 1 to 0, round the middle of his body at `body`. */
  narrow?: number; body?: number;
  /** How solid it is, if not altogether. */
  alpha?: number;
  /** The bowl is full of fish: the middle of its rim, in the film. */
  fish?: { x: number; y: number };
}

/** Where he is `frames` after (or before) the round begins. */
function walking({ cell, pictures, stride, at }: Walk, frames: number): Piece {
  const n = Math.floor(frames / STEP), round = Math.floor(n / pictures), k = n - round * pictures;
  return { cell: cell + k, one: true, x: at + stride * (round + k / pictures) - LEFT };
}
const both = (cell: number, x = 0): Piece => ({ cell, one: false, x: SHORE.both.x + x });

/** Frames each part lasts, when the left edge of the screen lies at `edge` in the film. They come from beyond it, and go back there. */
function parts(edge: number): { carry: number; act: number; out: number; away: number; back: number; load: number } {
  const right = SHORE.middle + SHORE.hull / 2 - 146, bring = PORTER.stride / PORTER.pictures / STEP;
  return {
    carry: Math.max(0, Math.ceil((right - edge) / bring)), act: CARRY.to - CARRY.from + STEP,
    out: Math.max(0, Math.ceil((WALKS.yellowOut.at + RIGHT - edge) / -WALKS.yellowOut.stride * WALKS.yellowOut.pictures * STEP)), away: AWAY * RATE,
    back: Math.max(0, Math.ceil((WALKS.yellowIn.at + 105 + RIGHT - edge) / WALKS.whiteIn.stride * WALKS.whiteIn.pictures * STEP)), load: LOAD.to - LOAD.from + STEP
  };
}

/** Seconds from the first step on the beach until they stand by the loaded canoe, or sit in it. */
export function shoreTime(edge: number, climbs = false): number {
  return Object.values(parts(edge)).reduce((sum, n) => sum + n, 0) / RATE + READY + (climbs ? CLIMB.frames * STEP / RATE : 0);
}

/** What is to be seen on the beach `t` seconds after they set out, from back to front. Null when they are ready to go. */
export function shoreAt(t: number, edge: number, climbs = false): Piece[] | null {
  const { carry, act, out, away, back, load } = parts(edge);
  let f = t * RATE;
  if (f < carry) { // the rounds are counted backwards from the one they arrive in
    const n = Math.floor((f - carry) / STEP), round = Math.floor(n / PORTER.pictures);
    return [both(CARRY.cell + n - round * PORTER.pictures, PORTER.stride * round)];
  }
  f -= carry;
  if (f < act) return [both(CARRY.cell + Math.floor(f / STEP))];
  f -= act;
  const canoe = both(ALONE);
  if (f < out) return [canoe, walking(WALKS.whiteOut, f + 22), walking(WALKS.yellowOut, f)]; // he went first and is that much further on
  f -= out;
  if (f < away) return [canoe];
  f -= away;
  // The one with the basket walks a little faster in the film. Here they keep step, or they would pass through each other further back.
  if (f < back) return [canoe, walking(WALKS.whiteIn, f - back), walking(WALKS.yellowIn, 18 + (f - back) * PACE)];
  f -= back;
  if (f < load + READY * RATE) return [both(LOAD.cell + Math.min(load / STEP - 1, Math.floor(f / STEP)))];
  const n = Math.floor((f - load - READY * RATE) / STEP);
  return climbs && n < CLIMB.frames ? [{ ...both(n), climb: true }] : null;
}

// ─── Home again ───

/** What lies at x in the film, seen in a mirror that stands in the middle of the canoe. */
const mirrored = (x: number): number => 2 * SHORE.middle - x;
/** Picture of both, facing the other way, moved by `x`. */
const back = (cell: number, x = 0): Piece => ({ ...both(cell), x: mirrored(SHORE.both.x + SHORE.both.w * SHORE.scale) + x, flip: true });
/** How far the middle of his body is from the left edge of a picture of one: with something in his hands, and with nothing. */
const BODY = { full: 23, free: 32 } as const, WIDE = SHORE.one.w * SHORE.scale;
/** One of them at `body`, `frames` into a round of that walk. */
function him({ cell, pictures }: Walk, frames: number, body: number, off: number, flip: boolean, narrow = 1): Piece {
  const n = Math.floor(frames / STEP);
  return { cell: cell + ((n % pictures) + pictures) % pictures, one: true, x: body - (flip ? WIDE - off : off), body, flip, narrow };
}
/** The last picture they load with, backwards until the basket is out again; where the two of them stand then. */
const UNLOAD = { from: 113, to: 83, white: 162, yellow: 290 } as const;
/** Pictures of the canoe going up on their heads, from the one in which they reach for it; where they stand for it, facing back. */
const LIFT = { from: 48, to: 27, white: 528, yellow: 342, rate: 10 } as const;
/** They walk off with it, from the picture in which their feet are together, `on` further along than in the film. */
const OFF = { cell: 6, on: 92 } as const;
/** Seconds to turn round on the spot, and to put their things down at home. */
const HEEL = .44, DOWN = 3;
/** The rim of the bowl in the canoe, and as the basket is lifted out from under it: by picture, from `UNLOAD.to` on. */
const RIM = { x: 399, y: 308 } as const, LIFTED = [[156.5, 47], [161, 48], [164, 50], [169, 53], [172, 54.5], [181, 58], [188.5, 63], [192, 67]] as const;
const bowlIn = (cell: number): { x: number; y: number } => {
  const at = LIFTED[cell - UNLOAD.to];
  return at ? { x: SHORE.both.x + at[0] * SHORE.scale, y: SHORE.both.y + at[1] * SHORE.scale } : RIM;
};

/** Seconds each part of the way home lasts. */
function homeParts(edge: number): Record<'out' | 'unload' | 'heel' | 'off' | 'down' | 'back' | 'round' | 'lift' | 'carry', number> {
  const pace = -WALKS.whiteOut.stride / WALKS.whiteOut.pictures / STEP * RATE, laden = WALKS.whiteIn.stride / WALKS.whiteIn.pictures / STEP * RATE;
  return {
    out: CLIMB.frames * STEP / RATE, unload: (UNLOAD.from - UNLOAD.to + 1) * STEP / RATE, heel: HEEL, off: Math.max(0, (UNLOAD.yellow + BODY.full - edge) / laden), down: DOWN,
    back: Math.max(0, (LIFT.white + BODY.free - edge) / pace), round: HEEL, lift: (LIFT.from - LIFT.to + 1) / LIFT.rate,
    carry: Math.max(0, (SHORE.middle + SHORE.hull / 2 + 4 - edge) / (PORTER.stride / PORTER.pictures * RATE / STEP))
  };
}
/** Seconds from the canoe touching the sand until they have carried it away. */
export const ashoreTime = (edge: number): number => Object.values(homeParts(edge)).reduce((sum, s) => sum + s, 0);

/**
 * What is to be seen on the beach `t` seconds after they are back: they climb out, take the catch and the paddles home, come back for the
 * canoe and carry it away on their heads. It is made of the pictures of the morning, backwards or in a mirror. Null when all is quiet.
 */
export function ashoreAt(t: number, edge: number): Piece[] | null {
  const d = homeParts(edge), laden = WALKS.whiteIn.stride / WALKS.whiteIn.pictures / STEP * RATE, pace = -WALKS.whiteOut.stride / WALKS.whiteOut.pictures / STEP * RATE;
  if (t < 0) return null;
  if (t < d.out) return [{ ...both(Math.max(0, CLIMB.frames - 1 - Math.floor(t * RATE / STEP))), climb: true, fish: RIM }];
  t -= d.out;
  if (t < d.unload) { const cell = Math.max(UNLOAD.to, UNLOAD.from - Math.floor(t * RATE / STEP)); return [{ ...both(cell), fish: bowlIn(cell) }]; }
  t -= d.unload;
  const canoe = both(ALONE), carried = (p: Piece): Piece => ({ ...p, fish: { x: p.x + (p.flip ? WIDE - 57 : 57), y: SHORE.one.y + 28 } });
  if (t < d.heel) { // round they go: narrower, and wider again the other way
    const flip = t > d.heel / 2, narrow = Math.max(.24, Math.abs(1 - 2 * t / d.heel));
    return [canoe, him(WALKS.whiteIn, 0, UNLOAD.white, BODY.full, flip, narrow), carried(him(WALKS.yellowIn, 0, UNLOAD.yellow, BODY.full, flip, narrow))];
  }
  t -= d.heel;
  if (t < d.off) return [canoe, him(WALKS.whiteIn, t * RATE, UNLOAD.white - laden * t, BODY.full, true), carried(him(WALKS.yellowIn, t * RATE * PACE, UNLOAD.yellow - laden * t, BODY.full, true))];
  t -= d.off;
  if (t < d.down) return [canoe];
  t -= d.down;
  if (t < d.back) { const left = (d.back - t) * pace; return [canoe, him(WALKS.yellowOut, t * RATE, LIFT.yellow - left, BODY.free, true), him(WALKS.whiteOut, t * RATE + 22, LIFT.white - left, BODY.free, true)]; }
  t -= d.back;
  if (t < d.round) { // the canoe is the same from both sides, or nearly: one picture gives way to the other while they turn
    const flip = t < d.round / 2, narrow = Math.max(.24, Math.abs(1 - 2 * t / d.round));
    return [canoe, { ...back(ALONE), alpha: t / d.round }, him(WALKS.yellowOut, 14, LIFT.yellow, BODY.free, flip, narrow), him(WALKS.whiteOut, 14, LIFT.white, BODY.free, flip, narrow)];
  }
  t -= d.round;
  if (t < d.lift) return [back(Math.max(LIFT.to, LIFT.from - Math.floor(t * LIFT.rate)))];
  t -= d.lift;
  if (t < d.carry) { const n = OFF.cell + Math.floor(t * RATE / STEP), round = Math.floor(n / PORTER.pictures); return [back(CARRY.cell + n % PORTER.pictures, -OFF.on - PORTER.stride * round)]; }
  return null;
}
const PACE = (WALKS.whiteIn.stride / WALKS.whiteIn.pictures) / (WALKS.yellowIn.stride / WALKS.yellowIn.pictures);

/** The beach in the paintings, 1920 wide: its middle, its right end, the ground they stand on and the edge of the water. */
const BEACH = { x: 92, right: 150, ground: 687.6, water: 692 } as const;
/** They are drawn this much smaller than on the water: in the film they are a little tall for their canoe. */
const TALL = .94;

export interface Landing { x: number; ground: number; water: number; hull: number; right: number }
/**
 * Where the canoe is set down on the screen, or null where the strip before the words is too narrow to see it all with a buoy beside it.
 * `map` is where the painting lies and its scale, `metre` how many pixels a metre is at a line, `margin` where the open strip ends.
 */
export function landingAt([x, y, scale]: readonly [number, number, number], metre: (line: number) => number, margin: number, buoy: number): Landing | null {
  const ground = y + BEACH.ground * scale, hull = FISHERS.metres * TALL * metre(ground), at = Math.max(x + BEACH.x * scale, hull * .5 + 8), right = at + hull * .5;
  return right <= x + BEACH.right * scale + 6 && right + buoy + 18 <= margin ? { x: at, ground, water: y + BEACH.water * scale, hull, right } : null;
}

/** Whether nobody rows across in front of the beach while they are at it: the canoe is well past it, with most of its way still to go. */
export const beachClear = (canoe: { x: number; hull: number } | null, { right }: Landing, w: number): boolean => !!canoe && canoe.x - canoe.hull * .7 > right && canoe.x < w * .7;
/** They carry the canoe down in the morning and up to the middle of the afternoon. Later than that they are out already. */
export const setsOut = (clock: number): boolean => clock >= 7 && clock < 16;
/** Seconds the canoe lets them get ahead when it has not set out yet. */
export const HEAD_START = 6;

/** Where the two of them are on the beach, for a hand or a word, as if they were a boat. Null until they are in view. */
export function peopleAt(pieces: readonly Piece[], at: Landing): { x: number; line: number; hull: number } | null {
  const them = pieces.filter(p => p.climb || p.one || p.cell !== ALONE);
  if (!them.length) return null;
  const middle = them.reduce((sum, p) => sum + p.x + (p.one ? SHORE.one.w : SHORE.both.w), 0) / them.length, x = at.x + (middle - SHORE.middle) * at.hull / SHORE.hull;
  return x < 0 ? null : { x: Math.max(4, x), line: at.ground, hull: at.hull * 1.1 };
}

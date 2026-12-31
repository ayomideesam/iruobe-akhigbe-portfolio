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
const CARRY = { cell: 0, from: 8, to: 146 }, ALONE = 70, LOAD = { cell: 71, from: 84, to: 168 };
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

/** One picture to draw: which, whether it is of one of them alone, and where its left edge goes. */
export interface Piece { cell: number; one: boolean; x: number }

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

/** Seconds from the first step on the beach until they stand by the loaded canoe. */
export function shoreTime(edge: number): number {
  return Object.values(parts(edge)).reduce((sum, n) => sum + n, 0) / RATE + READY;
}

/** What is to be seen on the beach `t` seconds after they set out, from back to front. Null when they are ready to go. */
export function shoreAt(t: number, edge: number): Piece[] | null {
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

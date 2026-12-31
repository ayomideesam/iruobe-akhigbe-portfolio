/** canoe.webp: one stroke of the pole and the paddle, 60 pictures in rows of nine. All sizes are pixels of that file. */
export const CANOE = {
  frames: 60, columns: 9, rate: 10, w: 277, h: 87, gap: 3,
  /** The boat itself: its length, and its middle from the left of a picture. The pole trails out behind it. */
  hull: 223, middle: 162,
  /** How much of a picture is under water. */
  draught: .085,
  /** The flame of the lantern, as fractions of a picture. */
  lamp: [.462, .588]
} as const;

/** greet.webp, cut to the same size: both stop work and wave, from picture 0 of the stroke and back to it. */
export const GREET = { frames: 48, rate: 12 } as const;

export interface Crossing {
  w: number; horizon: number;
  /** The waterline of whatever floats nearest the viewer. */
  near: number;
  /** Height of a buoy on that line, which gives everything on the water its scale. */
  buoy: number;
  /** The waterlines the canoe has to pass behind. */
  behind: readonly number[];
  /** Foot of the bridge, from the left. */
  bridge: number;
}

/** Seconds of empty water before the first crossing, and between one and the next. */
export const DELAY = 8;
const REST = 16;

/** Length of the hull where it comes in, and pixels a second: under a metre, the pace of a loaded canoe. */
export const canoeLength = (buoy: number): number => Math.max(84, buoy * .56);
export const canoePace = (w: number): number => Math.max(6.5, w * .008);

/**
 * Where the canoe is, `time` seconds after it first set out. It comes in at the far left, passes behind the buoy and the tree,
 * makes for the foot of the bridge without getting close to it, and leaves at the far right. The further out, the smaller and slower.
 */
export function canoeAt(time: number, c: Crossing): { x: number; line: number; hull: number } | null {
  const depth = c.near - c.horizon, full = canoeLength(c.buoy), start = -full * .75, way = c.w + full * 1.6, pace = canoePace(c.w);
  if (time < 0) return null;
  const at = time % (way / pace + REST), x = start + at * pace;
  if (x > start + way) return null;
  const nearest = Math.min(.25, ...c.behind.map(line => (line - c.horizon) / depth - .12)), furthest = nearest * .66;
  const t = Math.max(0, Math.min(1, x / c.bridge)), k = nearest + (furthest - nearest) * t * t * (3 - 2 * t);
  return { x, line: c.horizon + depth * k, hull: full * (.5 + .5 * k / nearest) };
}

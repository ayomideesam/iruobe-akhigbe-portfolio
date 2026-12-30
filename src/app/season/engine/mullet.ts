/** mullet.webp: one leap of a flathead grey mullet in eight poses, in rows of four. Sizes are pixels of that file. */
export const MULLET = {
  poses: 8, columns: 4, w: 192, h: 120,
  /** The fish itself, nose to tail, and how long it is in metres. */
  body: 182, metres: .58, shine: [.62, .62, .62]
} as const;

const GRAVITY = 9.8;
/** How far under water the middle of the fish is when the leap begins, in metres. */
const DEEP = .22;
/** Pixels in a metre for the nearest fish: life on the lagoon stays small. */
export const CLOSEST = 120;

/** Speeds are metres a second. */
export interface Leap {
  at: number; x: number;
  /** Where it breaks the surface, and pixels in a metre at that distance. */
  line: number; metre: number;
  way: 1 | -1; up: number; along: number;
}
export interface Area {
  x: number; y: number; w: number; h: number;
  /** The waterline of something a fish may leap in front of, but not behind. */
  behind?: number;
}

const clamp = (v: number) => Math.max(0, Math.min(1, v));

/** The seconds after `at` when its middle leaves the water, and when it is back in. */
export function surface({ up }: Pick<Leap, 'up'>): [out: number, back: number] {
  const root = Math.sqrt(Math.max(0, up * up - 2 * GRAVITY * DEEP));
  return [(up - root) / GRAVITY, (up + root) / GRAVITY];
}

/** The fish `t` seconds into its leap: a thrown body, so nothing but gravity bends its path. Null before and after. */
export function mulletAt(t: number, leap: Leap): { x: number; y: number; angle: number; pose: number } | null {
  const whole = 2 * leap.up / GRAVITY;
  if (t < 0 || t > whole) return null;
  const rise = leap.up - GRAVITY * t, high = leap.up * t - GRAVITY * t * t / 2 - DEEP;
  // It leaves nose first along its path, and drops back a little flatter than it rose.
  const angle = Math.atan2(rise, leap.along) * (rise > 0 ? .92 : .72);
  return {
    x: leap.x + leap.way * leap.along * leap.metre * t, y: leap.line - high * leap.metre,
    angle: -leap.way * angle, pose: Math.min(MULLET.poses - 1, Math.floor(t / whole * MULLET.poses))
  };
}

/** Mullet leap up to three times in a row, each lower than the last, with a short swim in between. */
export function run(first: Leap, random: () => number): Leap[] {
  const leaps = [first], count = 1 + Math.floor(random() * 2.6);
  for (let i = 1; i < count; i++) {
    const last = leaps[i - 1], whole = 2 * last.up / GRAVITY, rest = .32 + random() * .3;
    leaps.push({ ...last, at: last.at + whole + rest, x: last.x + last.way * last.metre * (last.along * whole + 1.4 * rest), up: last.up * (.8 + random() * .1) });
  }
  return leaps;
}

/** Every leap of a run, as one box: the air it needs and the water it lands in. */
export function room(leaps: readonly Leap[]): Area {
  const ends = leaps.flatMap(l => [l.x, l.x + l.way * l.along * l.metre * 2 * l.up / GRAVITY]), half = MULLET.metres / 2 * leaps[0].metre;
  const high = Math.max(...leaps.map(l => l.up * l.up / (2 * GRAVITY) - DEEP)) * leaps[0].metre + half, left = Math.min(...ends) - half;
  return { x: left, y: leaps[0].line - high, w: Math.max(...ends) + half - left, h: high + half * .5 };
}

export interface Lagoon {
  w: number; horizon: number;
  /** The waterline of whatever floats nearest the viewer, and the lowest place where the water can be seen. */
  near: number; bottom: number;
  /** Pixels in a metre on the near line. */
  metre: number;
  /** What a fish must not leap behind: words, buttons, the tree, the buoys. */
  taken: readonly Area[];
}

/** A run in open water, or null when none of the tries found any. */
export function openRun(at: number, water: Lagoon, random: () => number): Leap[] | null {
  const { w, horizon, near, bottom, metre, taken } = water, depth = near - horizon;
  for (let i = 0; i < 90; i++) { // first where a fish looks best, then closer by and steeper
    const line = Math.min(bottom, horizon + depth * (.7 + random() * (i < 30 ? 1.5 : 4))), way = random() < .5 ? 1 : -1;
    let leaps = run({ at, x: random() * w, line, metre: Math.min(CLOSEST, metre * (line - horizon) / depth), way, up: 3.5 + random() * .8, along: (1.3 + random() * .8) * (i < 30 ? 1 : .55) }, random);
    // A narrow gap has room for one leap where it has none for three.
    for (; leaps.length; leaps = leaps.slice(0, -1)) {
      const box = room(leaps), free = box.x > 6 && box.x + box.w < w - 6 && box.y > horizon - depth * .8;
      if (free && taken.every(b => b.behind !== undefined && line > b.behind || box.x + box.w < b.x || box.x > b.x + b.w || box.y + box.h < b.y || box.y > b.y + b.h)) return leaps;
    }
  }
  return null;
}

/** One leap where somebody touched the water. */
export function leapAt(at: number, x: number, line: number, metre: number, w: number, random: () => number): Leap {
  const way = x > w * .62 ? -1 : x < w * .38 ? 1 : random() < .5 ? 1 : -1, up = 3.7 + random() * .5, along = 1.4 + random() * .4;
  return { at, x: x - way * along * metre * .16, line, metre, way, up, along };
}

/** Seconds until the next run. Mullet are the fish of the day: after dark the water belongs to the tarpon, see hatch.ts. */
export const wait = (random: () => number): number => 10 + random() * 9;

/** Far out, whole shoals leap: small, quick and close together. One leap each, and no two at the same moment. */
export function shoal(at: number, water: Lagoon, random: () => number): Leap[] {
  const { w, horizon, near, metre, taken } = water, depth = near - horizon, few = 2 + Math.floor(random() * 4);
  for (let i = 0; i < 40; i++) {
    const out = .2 + random() * .34, scale = metre * Math.max(.3, out), x = random() * w, way = random() < .5 ? 1 : -1;
    const leaps = Array.from({ length: few }, (): Leap => ({
      at: at + random() * 1.5, x: x + (random() - .5) * scale * 4.5, line: horizon + depth * (out + (random() - .5) * .05), metre: scale, way, up: 3.1 + random() * 1.1, along: 1.2 + random() * .9
    }));
    const boxes = leaps.map(l => room([l]));
    if (boxes.every(a => a.x > 4 && a.x + a.w < w - 4 && taken.every(b => a.x + a.w < b.x || a.x > b.x + b.w || a.y + a.h < b.y || a.y > b.y + b.h))) return leaps;
  }
  return [];
}
/** They are busier at night, when they feed. */
export const shoalWait = (night: number, random: () => number): number => (3.5 + random() * 5) * (1 - .35 * clamp(night));

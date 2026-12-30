import { Area, Leap, Lagoon, mulletAt, room } from './mullet';

/**
 * After dark. Pale lake flies dance over the water, one by one they come down to it, and young tarpon take them. Young tarpon
 * live in the Lagos lagoon, eat insects and hunt at night.
 *
 * Their scales are mirrors, so at night they show the lamps of the city: `shine` is how much of that, in red, green and blue.
 * tarpon.webp has the eight poses in the same places as mullet.webp. The mouth is wide open in the fourth.
 */
export const TARPON = { body: 181, metres: .5, shine: [1.18, 1.05, .92] } as const;
/** How far into a leap the fly is taken, as a share of it: while the mouth is open, just before the top. */
export const TAKE = .455;

export interface Dancer {
  /** Metres from the middle of the dance, and above the water. */
  x: number; high: number;
  /** How far it climbs and sinks, in metres, how fast, and where in that it begins. */
  climb: number; pace: number; start: number;
}
/** A fish and the fly it takes. */
export interface Strike { fly: number; leap: Leap; down: number; take: number }
export interface Hatch { at: number; end: number; x: number; line: number; metre: number; flies: Dancer[]; strikes: Strike[]; /** A hand came down among them. */ shoo?: { at: number; x: number; y: number } }

const between = (a: number, b: number, k: number) => a + (b - a) * k;
const smooth = (v: number) => { const k = Math.max(0, Math.min(1, v)); return k * k * (3 - 2 * k); };
const whole = (leap: Leap) => 2 * leap.up / 9.8;

/** The point the open mouth reaches when the fly is taken. */
export function mouthAt(leap: Leap): { x: number; y: number } {
  const f = mulletAt(whole(leap) * TAKE, leap) as NonNullable<ReturnType<typeof mulletAt>>, nose = TARPON.metres * .46 * leap.metre;
  return { x: f.x + leap.way * Math.cos(f.angle) * nose, y: f.y + leap.way * Math.sin(f.angle) * nose };
}

/** A fly at a moment, or null once it is eaten. `seen` is 0 to 1: they come out of the dark and go back into it. */
export function flyAt(hatch: Hatch, i: number, time: number): { x: number; y: number; seen: number } | null {
  const f = hatch.flies[i], t = time - hatch.at, { metre } = hatch;
  // They climb and sink again at the same speed, straight up and down.
  const x = hatch.x + (f.x + .05 * Math.sin(t * 1.7 + f.start * 3)) * metre, y = hatch.line - (f.high + f.climb * Math.sin(t * f.pace + f.start)) * metre;
  const seen = smooth((t - i * .22) / 1.4) * smooth((hatch.end - time) / 1.4), strike = hatch.strikes.find(s => s.fly === i);
  if (!strike || time <= strike.down) {
    if (!hatch.shoo || time <= hatch.shoo.at) return { x, y, seen };
    const dx = x - hatch.shoo.x, dy = y - hatch.shoo.y - .25 * metre, far = Math.max(1, Math.hypot(dx, dy)), fled = .7 * metre * (1 - Math.exp(-(time - hatch.shoo.at) / .4)); // away from it, and up
    return { x: x + dx / far * fled, y: Math.min(hatch.line - .05 * metre, y + dy / far * fled), seen };
  }
  if (time >= strike.take) return null;
  const k = (time - strike.down) / (strike.take - strike.down), to = mouthAt(strike.leap), sink = smooth(k), flutter = Math.sin(Math.PI * k) * .05 * metre;
  return { x: between(x, to.x, sink) + flutter * Math.sin(t * 7), y: between(y, to.y, sink) + flutter * .5 * Math.sin(t * 9.4), seen };
}

/** The air and the water a hatch needs. */
export function space(h: Hatch): Area {
  const boxes = h.strikes.map(s => room([s.leap])), xs = h.flies.map(f => f.x), top = Math.max(...h.flies.map(f => f.high + f.climb)) * h.metre;
  const left = Math.min(h.x + (Math.min(...xs) - .1) * h.metre, ...boxes.map(b => b.x)), right = Math.max(h.x + (Math.max(...xs) + .1) * h.metre, ...boxes.map(b => b.x + b.w));
  const bottom = Math.max(...boxes.map(b => b.y + b.h));
  return { x: left, y: h.line - top, w: right - left, h: bottom - h.line + top };
}

/** `size` is 1 for a full dance. A narrow gap gets a smaller one. */
export function hatchAt(at: number, x: number, line: number, metre: number, size: number, random: () => number): Hatch {
  const many = Math.round(between(4, 8, size * (.6 + .4 * random()))), fish = size > .7 && random() < .6 ? 3 : 2;
  const flies = Array.from({ length: many }, (_, i): Dancer => ({
    x: ((i + .5) / many - .5 + (random() - .5) * .12) * 1.1 * size, high: between(.5, .95, random()) * between(.8, 1.25, size), climb: between(.14, .3, random()) * size, pace: between(1.7, 2.5, random()), start: random() * 6.28
  }));
  let take = at + 4 + random() * 1.2;
  const first = Math.floor(random() * many), strikes = Array.from({ length: fish }, (_, i): Strike => {
    const way = random() < .5 ? 1 : -1, up = between(2.75, 3.25, random()), along = between(.45, .85, random()) * between(.7, 1, size), fly = (first + i * 2) % many;
    const leap: Leap = { at: 0, x: 0, line, metre, way, up, along }, start = take - whole(leap) * TAKE, mouth = mouthAt(leap);
    leap.at = start; leap.x = x + flies[fly].x * metre * .6 - mouth.x;
    const strike = { fly, leap, down: take - between(2.1, 2.9, random()), take };
    take += 3 + random() * 2.6;
    return strike;
  });
  return { at, end: strikes[fish - 1].take + 3, x, line, metre, flies, strikes };
}

/** A hatch over open water, or null when none of the tries found room for one. */
export function openHatch(at: number, water: Lagoon, closest: number, random: () => number): Hatch | null {
  const { w, horizon, near, bottom, metre, taken } = water, depth = near - horizon;
  for (let i = 0; i < 160; i++) {
    // Near enough to watch if there is room, and far out where the words leave no other water, as on an open foldable.
    const line = Math.min(bottom, horizon + depth * (i < 80 ? .75 + random() * (i < 40 ? 1.3 : 3.6) : .3 + random() * .7)), size = i < 40 ? 1 : i < 80 ? .7 : .45;
    const hatch = hatchAt(at, random() * w, line, Math.min(closest, metre * (line - horizon) / depth), size, random), a = space(hatch);
    if (a.x < 6 || a.x + a.w > w - 6) continue;
    if (taken.every(b => b.behind !== undefined && line > b.behind || a.x + a.w < b.x || a.x > b.x + b.w || a.y + a.h < b.y || a.y > b.y + b.h)) return hatch;
  }
  return null;
}

/** A hand in the water near them. They go, and only a fish that has already chosen its fly still comes up. */
export function shoo(h: Hatch, time: number, x: number, y: number): boolean {
  if (h.shoo || Math.abs(x - h.x) > h.metre * 1.1 || y < h.line - h.metre * 1.7 || y > h.line + h.metre * .7) return false;
  h.shoo = { at: time, x, y };
  h.strikes = h.strikes.filter(s => time > s.down);
  h.end = Math.min(h.end, Math.max(time + 1.4, ...h.strikes.map(s => s.take + .5)));
  return true;
}

/** Seconds of quiet water between two hatches. */
export const lull = (random: () => number): number => 3 + random() * 3.5;


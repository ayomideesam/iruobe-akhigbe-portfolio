/**
 * Helicopters that land on two towers of the island. Lengths are metres and times are seconds.
 * - By day only: a heliport in Nigeria may not work at night except in an emergency (Nig.CARs 12.1.1.7(b)).
 * - They land into the wind, which blows to the right here, as the flags on the bridge show. One that comes from the left has to turn round first.
 * - An AW139 comes down a slope of about eight degrees and loses about 1 m/s each second. Its blades keep turning on the ground.
 */
export interface Pad { /** The middle of the deck and its surface, in a painting 1920 wide. */ x: number; y: number; /** Which way the machine comes in from. */ from: 1 | -1; /** Seconds on the ground. */ waits: number; /** Somebody is fetched, or brought. */ errand: 'pick-up' | 'drop-off' }
export const PADS: readonly Pad[] = [
  { x: 1134, y: 479, from: 1, waits: 10, errand: 'pick-up' },
  { x: 1014, y: 517, from: -1, waits: 20, errand: 'drop-off' }
];
/** The two take turns, whichever roofs can be seen: one that finds its own hidden lands on the other. */
export function turnOf(visits: number, clear: readonly Pad[]): Pad | null {
  const plan = PADS[visits % PADS.length], place = clear.includes(plan) ? plan : clear[0];
  return place ? { ...plan, x: place.x, y: place.y } : null;
}
/** Pixels of the painting for a metre, out where the towers stand. */
export const ROOF_METRE = 1.7;
/** From the middle of a deck to its edge, and to the pole of its windsock. */
export const DECK = { half: 11, pole: 11.4, tall: 5 } as const;

/** Morning, late morning, afternoon and the way home. */
const HOURS = [[7.5, 9.5], [11, 12.5], [14, 15.5], [16.5, 18]] as const;
export const landingHour = (hour: number): boolean => HOURS.some(([from, to]) => hour >= from && hour < to);

export interface Visit { pad: Pad; at: number; /** How far away it comes into sight, and goes out of it. */ far: number; away: number }
export type Phase = 'approach' | 'hover' | 'settle' | 'ground' | 'lift' | 'leave';
export interface Pose {
  phase: Phase;
  /** From the middle of the deck, and above its surface. */
  x: number; y: number;
  /** 0: the nose points right, 1: left. Halfway it points at us. */ yaw: number;
  /** Nose up, in radians. */ pitch: number;
  /** 1: the blades turn at full speed. */ rotor: number;
  /** 1: the wheels are down. */ gear: number;
  /** The landing light. */ light: number;
  /** The wind of the blades on the deck, 0 to 1. */ wash: number;
}

const SLOWS = 1, SLOPE = Math.tan(8 * Math.PI / 180), HOVER = 4, TURN = 5, STEADY = 2.6, SETTLE = 3.5, LIFT = 4, PUSH = 1.6, LAG = 1.4;
const IDLE = .6, WIND_DOWN = 3.5, WIND_UP = 3;
const clamp = (k: number) => Math.max(0, Math.min(1, k));
const smooth = (k: number) => { const t = clamp(k); return t * t * (3 - 2 * t); };
const bell = (k: number) => k <= 0 || k >= 1 ? 0 : Math.sin(k * Math.PI) ** 2;

/** When each part of a visit ends. */
export function plan({ pad, far, away }: Visit): Record<Phase, number> {
  const turn = pad.from < 0 ? TURN : 0, approach = Math.sqrt(2 * far / SLOWS), hover = approach + STEADY + turn, settle = hover + SETTLE, ground = settle + pad.waits, lift = ground + LIFT + turn;
  // x = push * (t²/2 - lag t + ...): solved for t, leaving out what has died away by then.
  return { approach, hover, settle, ground, lift, leave: lift + LAG + Math.sqrt(Math.max(0, 2 * away / PUSH - LAG * LAG)) };
}

export function poseAt(visit: Visit, t: number): Pose {
  const { pad } = visit, end = plan(visit), turns = pad.from < 0, inward = turns ? 0 : 1;
  const still = (x: number) => ({ // nobody holds a helicopter quite still in the air
    x: x * (.35 * Math.sin(t * 1.3) + .2 * Math.sin(t * 2.9 + 1)), y: x * (.22 * Math.sin(t * 1.7 + 2) + .1 * Math.sin(t * 3.7)), pitch: x * .016 * Math.sin(t * 2.1)
  });
  let pose: Pose;
  if (t < end.approach) {
    const left = end.approach - t, x = .5 * SLOWS * left * left, k = 1 - clamp(left / 3), wobble = still(k * .6);
    pose = { phase: 'approach', x: pad.from * x + wobble.x, y: HOVER + x * SLOPE + wobble.y, yaw: inward, pitch: .1 + .075 * bell((7 - left) / 7) + wobble.pitch, rotor: 1, gear: smooth((17 - left) / 3), light: smooth((24 - left) / 2), wash: 0 };
  } else if (t < end.hover) {
    const s = t - end.approach, wobble = still(.6 + .4 * clamp(s));
    pose = { phase: 'hover', x: wobble.x, y: HOVER + wobble.y, yaw: turns ? smooth((s - .8) / TURN) : 1, pitch: .1 * (1 - smooth(s / 1.4)) + wobble.pitch, rotor: 1, gear: 1, light: 1, wash: 0 };
  } else if (t < end.settle) {
    const s = t - end.hover, k = smooth(s / SETTLE), wobble = still((1 - k) ** 1.5);
    pose = { phase: 'settle', x: wobble.x, y: Math.max(0, HOVER * (1 - k) + wobble.y), yaw: 1, pitch: .02 * bell(s / SETTLE) + wobble.pitch, rotor: 1, gear: 1, light: 1, wash: 0 };
  } else if (t < end.ground) {
    const s = t - end.settle, back = end.ground - t;
    // The nose wheel gives a little, twice.
    pose = { phase: 'ground', x: 0, y: 0, yaw: 1, pitch: -.02 * Math.exp(-s * 2.4) * Math.sin(s * 6), rotor: 1 - (1 - IDLE) * smooth(s / WIND_DOWN) * smooth(back / WIND_UP), gear: 1, light: 1 - smooth(s / 1.2) + smooth((2.2 - back) / 1), wash: 0 };
  } else if (t < end.lift) {
    const s = t - end.ground, up = smooth(s / LIFT), wobble = still(up);
    pose = { phase: 'lift', x: wobble.x, y: Math.max(0, 7 * up + wobble.y), yaw: turns ? 1 - smooth((s - LIFT + .8) / TURN) : 1, pitch: wobble.pitch, rotor: 1, gear: 1, light: 1, wash: 0 };
  } else {
    const s = t - end.lift, x = PUSH * (s * s / 2 - LAG * s + LAG * LAG * (1 - Math.exp(-s / LAG))), wobble = still(Math.exp(-s));
    pose = { phase: 'leave', x: -pad.from * x + wobble.x, y: 7 + x * SLOPE * .9 + wobble.y, yaw: turns ? 0 : 1, pitch: -.15 * (1 - Math.exp(-s / .8)) + .07 * smooth((s - 3) / 5) + wobble.pitch, rotor: 1, gear: 1 - smooth((s - 4) / 3), light: 1 - smooth((s - 5) / 2), wash: 0 };
  }
  pose.wash = pose.rotor ** 2 * Math.exp(-((Math.hypot(pose.x * .7, pose.y) / 9) ** 2));
  return pose;
}
export const visitOver = (visit: Visit, t: number): boolean => t > plan(visit).leave;

/** The one passenger keeps in front of the blades that matter: to and from the nose side, never past the tail. */
export function passenger(visit: Visit, t: number): { x: number; /** Down the stairs at the edge of the deck. */ sunk: number; way: 1 | -1; step: number; seen: number } | null {
  const end = plan(visit), s = t - end.settle, door = -1.6, edge = -DECK.half + .6, far = door - edge;
  if (s < 0 || t > end.ground) return null;
  if (visit.pad.errand === 'pick-up') {
    const walks = (s - .9) * 1.75, x = edge + walks; // hurries, bent low
    return walks < -1.7 || walks > far + .5 ? null : { x: Math.min(door, Math.max(edge, x)), sunk: clamp(-walks / 1.7), way: 1, step: walks / 1.3, seen: clamp((far + .5 - walks) / .5) };
  }
  const walks = (s - 5) * 1.5;
  return walks < 0 || walks > far + 1.7 ? null : { x: Math.max(edge, door - walks), sunk: clamp((walks - far) / 1.7), way: -1, step: walks / 1.3, seen: clamp(walks / .4) };
}

/** helicopter.webp. In the first rows the machine turns from nose right to nose to us in steps of five degrees, then draws in its wheels; below that the blades in eight places and as a disc, and what belongs to the deck. */
export const HELI = {
  w: 1216, h: 408, cell: { w: 152, h: 64 }, columns: 8, /** Pixels a metre. */ metre: 7, /** From the middle of a cell down to the wheels. */ wheels: 2.2,
  blades: 24, disc: 32, places: 8,
  deck: { x: 0, y: 320, w: 208, h: 88, mast: 104, top: 364 }, sock: { x: 234, y: 333, w: 56, h: 18 }, man: { x: 320, y: 328, w: 24, h: 31, steps: 6 }
} as const;

/** The picture for a heading, whether it has to be seen in a mirror, and how much of its length shows. */
export function headingAt(yaw: number, gear: number): { cell: number; mirrored: boolean; way: number } {
  const angle = clamp(yaw) * 180, mirrored = angle > 90, turn = Math.round((mirrored ? 180 - angle : angle) / 5);
  return { cell: turn ? turn : gear > .83 ? 0 : gear > .5 ? 19 : gear > .17 ? 20 : 21, mirrored, way: Math.cos(angle * Math.PI / 180) };
}

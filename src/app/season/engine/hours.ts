import { litPart, moonUp } from './moon';

/** The five paintings of the lagoon. They are one view, relit, so any two can fade into each other. `night` still has the last of the sunset in it. */
export type Plate = 'late' | 'morning' | 'noon' | 'gold' | 'night';
export type Tint = readonly [number, number, number];

/** How the lagoon looks at one moment. */
export interface Hour {
  /** The painting on show and the one it is turning into. The same one when nothing is changing. */
  from: Plate;
  to: Plate;
  /** How far the change has come, 0 to 1. */
  mix: number;
  /** Lamps on the tree, the bus and the garland: 0 is off, 1 is on. */
  lamps: number;
  /** Daylight falling on whatever floats in front. */
  tint: Tint;
  /** Haze behind the words by day. */
  veil: Tint;
  /** Light enough for dark words. */
  bright: boolean;
  /** Where the sun stands in the painting, as fractions of it, and how strongly it shows. It rises behind the bridge and sets over the palms. */
  sun: { x: number; y: number; power: number; low: number };
  /** The moon of that night, or null while it is not up: its height from 0 to 1, how far over it is (-90 rising, 90 setting), how far from new in degrees, the part that is lit, and how strongly it shows. */
  moon: { climb: number; arc: number; turn: number; lit: number; power: number } | null;
}

/** Every painting holds for a while and then turns into the next one. */
const PLATES: readonly (readonly [hour: number, plate: Plate])[] = [
  [0, 'late'], [5.4, 'late'], [6.5, 'morning'], [7.75, 'morning'], [9.5, 'noon'], [15.25, 'noon'], [17, 'gold'], [17.9, 'gold'], [18.75, 'night'], [19.4, 'night'], [20.4, 'late'], [24, 'late']
];
const TINT: Record<Plate, Tint> = { late: [.92, .92, .98], night: [.96, .94, .96], morning: [.95, .93, 1], noon: [1, 1, 1], gold: [1.07, .93, .76] };
const HAZE: Record<Plate, Tint> = { late: [.94, .86, .8], night: [.94, .86, .8], morning: [.96, .93, .94], noon: [.88, .94, 1], gold: [1, .9, .78] };
export const LIT: Record<Plate, boolean> = { late: true, night: true, morning: false, noon: false, gold: false };

const clamp = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (a: number, b: number, t: number) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); };

/** The lagoon at an hour of the day, 0 to 24, under the moon of that date (see moonTurn). Without one the night has no moon. */
export function hourAt(clock: number, turn = 0): Hour {
  const hour = (clock % 24 + 24) % 24, next = PLATES.findIndex(([h]) => h > hour);
  const [h0, from] = PLATES[next - 1], [h1, to] = PLATES[next], mix = from === to ? 0 : (hour - h0) / (h1 - h0);
  const between = (of: Record<Plate, Tint>) => of[from].map((v, i) => v + (of[to][i] - v) * mix) as unknown as Tint;
  const rise = clamp((hour - 6.3) / 2.7), set = clamp((hour - 15.9) / 2.65), up = hour < 12 ? hour > 6.1 && hour < 9 : hour > 15.9 && hour < 18.6;
  const sun = hour < 12
    ? { x: .965 - .17 * rise, y: .6 - .78 * rise ** .85, power: up ? smooth(6.1, 6.7, hour) : 0, low: 1 - rise }
    : { x: .36 - .17 * set, y: -.16 + .79 * set ** 1.15, power: up ? 1 - smooth(18.3, 18.6, hour) : 0, low: set };
  // Only after dark: by day the sun has the sky to itself. A moon that is already up at dusk comes out as the glow goes.
  const over = moonUp(hour, turn), dark = hour < 12 ? 1 - smooth(5, 5.7, hour) : smooth(18.65, 19.6, hour);
  const moon = over && dark > 0 ? { ...over, turn, lit: litPart(turn), power: dark * Math.min(1, over.climb * 5) } : null;
  return {
    from, to, mix, sun, moon,
    lamps: hour < 12 ? 1 - smooth(5.75, 6.3, hour) : smooth(18.15, 18.7, hour),
    tint: between(TINT), veil: between(HAZE),
    bright: hour >= 5.9 && hour < 18.28
  };
}

/** Where a setting sun stands, in px: it slides clear of the words on its way down, because the shade behind them would turn it into a dull disc. */
export const besideWords = (x: number, low: number, words: number, size: number): number => x + (Math.min(x, words - size * 2.4) - x) * smooth(.35, .8, low);

/** How long "Run the day" takes, in seconds. */
export const DAY_RUN = 12;

/**
 * A whole day from an hour back to the same hour, for a progress of 0 to 1. The light does all its changing around dawn and
 * dusk, so those hours get most of the time and the long middle of the day and the night pass quickly.
 */
export function dayFrom(start: number): (t: number) => number {
  const step = .1, sum = [0];
  for (let i = 0; i < 240; i++) {
    const h = (start + (i + .5) * step) % 24, turning = h > 5 && h < 9 || h > 16.5 && h < 20.5;
    sum.push(sum[i] + (turning ? 1 : .32));
  }
  return t => {
    const k = clamp(t), at = (k - Math.sin(2 * Math.PI * k) / (4 * Math.PI)) * sum[240]; // sets off and arrives gently
    let i = 0;
    while (i < 239 && sum[i + 1] <= at) i++;
    return (start + (i + (at - sum[i]) / (sum[i + 1] - sum[i])) * step) % 24;
  };
}

/** The four lights of a day, for someone who asked for less motion: one press each instead of a run. */
export const LIGHTS: readonly (readonly [hour: number, name: string])[] = [[7.25, 'the morning'], [12.5, 'midday'], [17.5, 'the evening'], [21.5, 'the night']];

/** 18.25 is 6:15 PM. */
export function clockOf(hour: number): string {
  const m = Math.floor(hour * 4 + 1e-6) % 96 * 15, h = Math.floor(m / 60);
  return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

/** The slow swell everything afloat rides on: height in pixels (up is negative) and tilt in radians, at a place across the screen. */
export function swell(x: number, time: number): { lift: number; tilt: number } {
  const a = x * .0062 - time * 1.05, b = x * .0101 + time * .73 + 1.3, c = x * .019 - time * 1.71 + .4;
  return { lift: 3.1 * Math.sin(a) + 1.9 * Math.sin(b) + .8 * Math.sin(c), tilt: .011 * Math.cos(a) + .009 * Math.cos(b) + .005 * Math.cos(c) };
}

/** The hour of the day on a clock, 0 to 24. */
export const hourOf = (now: Date): number => now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600;

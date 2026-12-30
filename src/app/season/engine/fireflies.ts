/**
 * Fireflies over the lagoon. The flashes are those measured on flying males of Abscondita, a genus also found at Nsukka in
 * Nigeria: one pulse of about .2 s every .9 s, yellow-green, peak 563 nm. They fly low, and never faster than .3 m/s.
 */
export interface Firefly {
  /** Where it keeps to, in pixels, and the waterline under it. `metre` is pixels in a metre at that distance. */
  x: number; line: number; metre: number;
  /** Metres above the water. */
  high: number;
  /** Seconds from one flash to the next, and how long a flash lasts. */
  every: number; flash: number;
  /** Three slow turns: radians a second, and where each begins. */
  turns: readonly (readonly [pace: number, start: number])[];
  /** Its place in the order they come out, 0 to 1. The last to come is the first to leave. */
  order: number;
  /** Settled in a tree: it stays put and flashes slowly. */
  sits: boolean;
}

export const YELLOW_GREEN = [.74, 1, .2] as const;
/** The widest any of them strays from its place, in metres: along the water and up or down. */
export const STRAY = [1.6, .2] as const;

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (a: number, b: number, v: number) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const between = (a: number, b: number, k: number) => a + (b - a) * k;

export function firefly(x: number, line: number, metre: number, order: number, sits: boolean, random: () => number): Firefly {
  const turn = (slow: number, fast: number) => [between(slow, fast, random()) * (random() < .5 ? -1 : 1), random() * 6.28] as const;
  return {
    x, line, metre, order, sits, high: between(.35, 2.1, random() ** 1.3),
    every: sits ? between(1.3, 4.6, random()) : between(.7, 1.2, random()), flash: between(.14, .27, random()),
    turns: [turn(.06, .1), turn(.22, .36), turn(.28, .5)]
  };
}

/** Where a firefly is at a moment, and how bright: 1 at the height of a flash. In between only a trace is left. */
export function fireflyAt(f: Firefly, time: number): { x: number; y: number; light: number } {
  const [a, b, c] = f.turns.map(([pace, start]) => Math.sin(pace * time + start)), k = ((time + f.turns[0][1] * 3) % f.every) / f.flash;
  const light = k < .3 ? smooth(0, .3, k) : 1 - smooth(.3, 1, k);
  return {
    x: f.x + (f.sits ? 0 : (1.25 * a + .35 * b) * f.metre), y: f.line - (f.high + (f.sits ? 0 : .2 * c)) * f.metre,
    light: .035 + .965 * light
  };
}

/** How many are out at an hour, 0 to 1: they come with the dark, are busiest before midnight, thin out, and go before first light. */
export function outAt(clock: number): number {
  const hour = clock < 12 ? clock + 24 : clock;
  return smooth(18.5, 19.4, hour) * (1 - .4 * smooth(22.5, 25, hour)) * (1 - smooth(28.7, 29.7, hour));
}

/** One firefly's share of that: it fades in as its turn comes. */
export const shown = (f: Firefly, out: number): number => clamp((out - f.order) * 12);

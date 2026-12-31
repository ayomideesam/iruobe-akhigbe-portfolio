/**
 * "Rush the clock" on 31 December: the numerals race down to the last seconds, count to 1 and hang there,
 * then wind back up to the real time. Only what is shown moves. The real countdown runs on underneath.
 */
export interface Rush {
  /** Milliseconds to show. */
  left: number;
  /** `race` and `back` are a blur of numerals; `count` is one at a time. */
  act: 'race' | 'count' | 'back';
}

/** Milliseconds. A count takes .4 s because each numeral flashes as it turns, and more than three flashes a second can harm. */
const RACE = 2600, COUNTS = 5, COUNT = 400, HANG = 700, BACK = 900, STEP = 60;
const COUNTED = RACE + COUNTS * COUNT + HANG;

export const RUSH_LENGTH = COUNTED + BACK;

/** Nobody meddles with the last minute of the year: it is the real one that people came for. */
export const canRush = (left: number): boolean => left > 60_000;

/** What the clock shows `t` milliseconds into a rush, or null once it is over. */
export function rushAt(left: number, t: number): Rush | null {
  if (t >= RUSH_LENGTH) return null;
  if (t >= RACE && t < COUNTED) return { left: Math.max(1, COUNTS - Math.floor((t - RACE) / COUNT)) * 1000, act: 'count' };
  // In steps, so that a numeral can be seen before the next one. By ratio, so that hours, minutes and seconds all get their turn.
  const steady = Math.floor(t / STEP) * STEP, racing = t < RACE;
  const k = racing ? steady / RACE : 1 - (Math.floor((t - COUNTED) / STEP) + 1) * STEP / BACK, low = racing ? (COUNTS + 1) * 1000 : 1000;
  return { left: left * (low / left) ** k, act: racing ? 'race' : 'back' };
}

import { trimsFor } from './trims';

/** The Home page is one night in Lagos: seven in the evening at the first project, seven in the morning at the last panel. */
const START = 19 * 60, LENGTH = 12 * 60;
export const MIDNIGHT = 5 / 12;
/** First light. */
export const CLOCK_IN = 10.5 / 12;

const clamp = (t: number) => Math.min(1, Math.max(0, t));

/** How far through the night the page is, from the tops of its first and last sections. Below 0 is the hero, which has its own sky. */
export const nightAt = (first: number, last: number, view: number): number => (view * .55 - first) / Math.max(1, last - first);

export function clockAt(t: number): string {
  const m = (START + Math.round(clamp(t) * LENGTH / 5) * 5) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/** Height of the moon in percent of the window, highest in the small hours. It keeps to the margin, so it is never behind the words. */
export const moonAt = (t: number): number => 24 + (2 * clamp(t) - 1) ** 2 * 60;

export const crossesMidnight = (before: number, now: number): boolean => before < MIDNIGHT && now >= MIDNIGHT;

/** Where the cat lies: on which window, and facing which way (1 is right). It lies at the edge it faces, ready to jump to the next window. */
export interface Perch { slot: number; facing: 1 | -1 }

/** Where it goes when its window closes. It always leaves over the edge beside it, so it never has to cross the window that is going away. */
export function leapTo({ slot, facing }: Perch, inRow: number): Perch {
  if (inRow < 2) return { slot, facing: facing === 1 ? -1 : 1 }; // up and down again on the window that replaces it
  const free = (from: number, way: number) => from + way >= 0 && from + way < inRow, turn = (from: number, way: 1 | -1) => free(from, way) ? way : way === 1 ? -1 : 1;
  const way = turn(slot, facing), to = slot + way;
  return { slot: to, facing: turn(to, way) };
}

/** The poses in cat-leap.webp, left to right. */
export const POSE = { lie: 0, stand: 1, crouch: 2, spring: 3, stretch: 4, reach: 5, land: 6 } as const;
/** One pose, how long it shows, and where the cat has got to by the end of it: x along the windows, y up from them. */
export interface Beat { pose: number; ms: number; x: number; y: number }

/** Up on its feet, over the gap, a run along the new window if there is one to make, and down again. */
export function leapBeats(leap: number, run: number): Beat[] {
  const beats: Beat[] = [], far = Math.abs(leap), high = 34 + far * .09, air = 250 + far * .62;
  let x = 0;
  const hold = (pose: number, ms: number) => beats.push({ pose, ms, x, y: 0 });
  hold(POSE.lie, 70); hold(POSE.stand, 110); hold(POSE.crouch, 110);
  const steps = 14;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    beats.push({ pose: t <= .3 ? POSE.spring : t <= .68 ? POSE.stretch : POSE.reach, ms: air / steps, x: leap * t, y: high * 4 * t * (1 - t) });
  }
  x = leap;
  hold(POSE.land, 90);
  const strides = run ? Math.max(1, Math.round(Math.abs(run) / 165)) : 0;
  for (let i = 0; i < strides; i++) {
    const from = leap + run * i / strides, by = run / strides;
    beats.push({ pose: POSE.crouch, ms: 60, x: from + by * .16, y: 0 }, { pose: POSE.stretch, ms: 75, x: from + by * .46, y: 8 }, { pose: POSE.stretch, ms: 75, x: from + by * .76, y: 2 }, { pose: POSE.land, ms: 70, x: from + by, y: 0 });
  }
  x = leap + run;
  hold(POSE.stand, 420); hold(POSE.lie, 380);
  return beats;
}

export interface Sayings { midnight: string; morning: string; clock: string }
const SAYINGS: Record<'stars' | 'fireworks' | 'notes', Sayings> = {
  stars: { midnight: 'Merry Christmas!', morning: 'Kukurukuuu! Merry Christmas!', clock: 'It’s 7am. A good time to get in touch.' },
  fireworks: { midnight: 'Happy New Year!', morning: 'Kukurukuuu! Happy New Year!', clock: 'Good morning, 2027! A good time to get in touch.' },
  notes: { midnight: 'It’s Monday.', morning: 'Kukurukuuu! Work resumes today!', clock: 'Holiday over. A good time to get in touch.' }
};
export function sayingsFor(day: string): Sayings | null {
  const trims = trimsFor(day);
  return trims && SAYINGS[trims.sparks];
}

/** Plays one of the season's recordings, if the visitor has not switched the sound off. Call it from a press. */
export function play(name: 'cat' | 'cock' | 'gen' | 'train', muted: boolean, volume = .7): HTMLAudioElement | null {
  if (muted) return null;
  const audio = new Audio(`assets/season/${name}.m4a`);
  audio.volume = volume;
  audio.play().catch(() => undefined); // refused or offline: the picture still plays
  return audio;
}

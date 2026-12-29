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

/** The window the cat jumps to when the one it sleeps on is closed. */
export const leapTo = (from: number, inRow: number): number => inRow < 2 ? from : (from + 1) % inRow;

export interface Sayings { midnight: string; morning: string; clock: string }
const SAYINGS: Record<'stars' | 'fireworks' | 'notes', Sayings> = {
  stars: { midnight: 'Merry Christmas!', morning: 'Kukurukuuu! Merry Christmas!', clock: 'Five more minutes…' },
  fireworks: { midnight: 'Happy New Year!', morning: 'Kukurukuuu! Happy New Year!', clock: 'Good morning, 2027!' },
  notes: { midnight: 'It’s Monday.', morning: 'Kukurukuuu! Work resumes today!', clock: 'Holiday over. Up!' }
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

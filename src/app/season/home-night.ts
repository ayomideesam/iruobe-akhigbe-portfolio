import type { Heavens } from './engine/sky';
import { trimsFor } from './trims';

/** The sky behind the Home page is one night, from dusk at the first project to the last panel, where the sun or the moon stands as it does at the visitor's own hour. */
export const MIDNIGHT = 5 / 12;
/** From here the sun or the moon stands in the window over the last panel. */
export const CLOCK_IN = 10.5 / 12;

const clamp = (t: number) => Math.min(1, Math.max(0, t));

/** How far through the night the page is, from the tops of its first and last sections. Below 0 is the hero, which has its own sky. */
export const nightAt = (first: number, last: number, view: number): number => (view * .55 - first) / Math.max(1, last - first);

/** The visitor's own time, the same one the clock in the nav shows. */
export const timeOf = (now: Date): string => now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
/** Where the hands of a clock point, in degrees from twelve. */
export const handsAt = (now: Date) => ({ hour: (now.getHours() % 12) * 30 + now.getMinutes() / 2, minute: now.getMinutes() * 6 });

const LAGOS_HOUR = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Lagos', hour: '2-digit', hour12: false });
/** What the alarm clock says: the time where the visitor is, and what a message can expect in Lagos at that moment. */
export function alarmSays(now: Date): string {
  const hour = +LAGOS_HOUR.format(now) % 24;
  return `It’s ${timeOf(now)}. ${hour >= 7 && hour < 22 ? 'A good time to get in touch.' : 'Write now and it’s first in line in the morning.'}`;
}

/** The sky over the last panel at one moment. `light` runs from 0 to 1 with the height of the sun. */
export interface SkyNow extends Heavens { light: number; night: boolean; name: 'sunrise' | 'daylight' | 'sunset' | 'moonlight' }

type Path = readonly (readonly [hour: number, x: number, alt: number])[];
/** Up at six and dim, highest around two, clearly going down from half past four, gone by seven. */
const SUN: Path = [[0, .1, -30], [4.5, .18, -17], [5.5, .21, -6], [6, .22, .6], [7, .25, 4.6], [8, .28, 8], [10, .37, 14.6], [12, .45, 19.4], [14, .53, 21.6], [16.5, .62, 16.5], [17.25, .65, 10.6], [18, .68, 3.6], [18.5, .695, -1.6], [19, .71, -5.4], [20, .74, -11], [21, .77, -17], [24, .86, -30]];
/** Comes up on the right as the sun leaves, highest in the small hours, down by half past six. Hours past 24 are the next morning. */
const MOON: Path = [[18, .78, -7], [18.6, .775, -3], [19, .77, 1.5], [20, .755, 9], [22, .72, 18.6], [26, .62, 21], [28.5, .54, 14.5], [30, .49, 4], [30.6, .47, -7]];

function along(path: Path, hour: number): { x: number; alt: number } {
  const next = path.findIndex(([h]) => h > hour);
  if (next < 1) { const [, x, alt] = path[next === 0 ? 0 : path.length - 1]; return { x, alt }; }
  const [h0, x0, a0] = path[next - 1], [h1, x1, a1] = path[next], t = (hour - h0) / (h1 - h0);
  return { x: x0 + (x1 - x0) * t, alt: a0 + (a1 - a0) * t };
}

/** Where everything stands at an hour of the day, 0 to 24. */
export function skyAtHour(hour: number): SkyNow {
  const sun = along(SUN, hour), night = hour < 6 || hour >= 18.75;
  return { sun, moon: along(MOON, hour < 12 ? hour + 24 : hour), light: Math.max(0, sun.alt / 21.6), night, name: night ? 'moonlight' : hour < 8 ? 'sunrise' : hour < 16.5 ? 'daylight' : 'sunset' };
}
export const hourOf = (now: Date): number => now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600;

/** Runs at every full minute, until the returned function is called. */
export function everyMinute(run: () => void): () => void {
  let id: ReturnType<typeof setTimeout>;
  const wait = () => { id = setTimeout(() => { run(); wait(); }, 60_000 - Date.now() % 60_000); };
  wait();
  return () => clearTimeout(id);
}

/** Height of the sun or the moon in percent of the window, highest halfway. It keeps to the margin, so it is never behind the words. */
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

export interface Sayings { midnight: string; morning: string }
const SAYINGS: Record<'stars' | 'fireworks' | 'notes', Sayings> = {
  stars: { midnight: 'Merry Christmas!', morning: 'Kukurukuuu! Merry Christmas!' },
  fireworks: { midnight: 'Happy New Year!', morning: 'Kukurukuuu! Happy New Year!' },
  notes: { midnight: 'It’s Monday.', morning: 'Kukurukuuu! Work resumes today!' }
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

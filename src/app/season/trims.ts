import { Chapter, festiveDay, weekdayName } from './season-days';

/** The small festive touches every page shares: what each one looks like on each day. */
export interface Trims {
  hat: 'santa' | 'party' | null;
  /** Bulb colours along the nav, repeated in order. */
  bulbs: readonly string[];
  sparks: 'stars' | 'fireworks' | 'notes';
  bus: 'loaded' | 'office';
  /** What the conductor shouts when the danfo parks at the footer. */
  call: string;
  /** Strung across the street, one letter a flag: in English, then in French. */
  bunting: readonly [string, string];
  /** Cells of bunting.webp, repeated in order, and what ties the words together. */
  cloths: readonly number[];
  knot: Bit;
  /** Ten small things to leave around a page, one for each service card. */
  bits: readonly Bit[];
  /** The year being welcomed. It is on the card in the window of the bus. */
  year: string;
  weekday: string;
}

export interface Bit { name: string; width: number; height: number }

const bit = (name: string, width: number, height: number): Bit => ({ name, width, height });
const BELL = bit('bell', 100, 130), STAR = bit('star', 102, 130), BADGE = bit('badge', 110, 130);
const SWEETS = [bit('cane', 60, 130), bit('holly', 130, 110), bit('gingerbread', 113, 130), bit('gift', 119, 130), bit('snowman', 100, 130), bit('reindeer', 96, 130), bit('stocking', 89, 130), bit('nutcracker', 49, 130), BELL, bit('globe', 106, 130)];
const PARTY = [bit('popper', 130, 127), STAR, bit('flutes', 122, 130), bit('blower', 130, 55), bit('clock', 91, 130), bit('disco', 113, 130), bit('champagne', 111, 130), bit('rocket', 72, 130), bit('sparkler', 115, 130), bit('glasses', 130, 77)];
const DESK = [bit('mug', 115, 130), bit('note', 101, 130), BADGE, bit('flask', 89, 130), bit('laptop', 130, 108), bit('plant', 130, 119), bit('coffee', 95, 130), bit('headphones', 122, 130), bit('backpack', 111, 130), bit('briefcase', 130, 120)];

const CHRISTMAS = ['#ff4d4d', '#ffc94d', '#3ddc84', '#4da6ff'], GOLD = ['#ffc94d', '#fff1c9'], BRAND = ['#818cf8', '#22d3ee'];

const FOR_CHRISTMAS = { hat: 'santa', bulbs: CHRISTMAS, sparks: 'stars', bus: 'loaded', bunting: ['MERRY CHRISTMAS', 'JOYEUX NOËL'], cloths: [0, 4, 1, 2], knot: BELL, bits: SWEETS } as const;
const FOR_NEW_YEAR = { hat: 'party', bulbs: GOLD, sparks: 'fireworks', bus: 'loaded', bunting: ['HAPPY NEW YEAR', 'BONNE ANNÉE'], cloths: [2, 5, 4, 3], knot: STAR, bits: PARTY } as const;
const FOR_WORK = { hat: null, bulbs: BRAND, sparks: 'notes', bus: 'office', bunting: ['BACK TO BUSINESS', 'BONNE REPRISE'], cloths: [3, 2, 1, 4], knot: BADGE, bits: DESK } as const;

/** What the conductor shouts, chapter by chapter. */
const CALLS: Record<Chapter, (year: number) => string> = {
  trimming: () => 'Detty December! Enter!',
  christmas: () => 'Merry Christmas! Owa o!',
  lastBus: year => `Last bus to ${year}!`,
  eve: year => `Next stop, ${year}!`,
  newYear: year => `${year}! We don reach!`,
  holiday: year => `${year}! We don reach!`,
  workResumes: () => 'Office! Office straight!',
  secondDay: () => 'Office again! Enter!'
};

export function trimsFor(day: string): Trims | null {
  const festive = festiveDay(day);
  if (!festive) return null;
  const { chapter, year } = festive, look = chapter === 'workResumes' || chapter === 'secondDay' ? FOR_WORK : day.slice(5, 7) === '12' && chapter !== 'eve' ? FOR_CHRISTMAS : FOR_NEW_YEAR;
  return { ...look, call: CALLS[chapter](year), year: String(year), weekday: weekdayName(day) };
}

export const prefersStill = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

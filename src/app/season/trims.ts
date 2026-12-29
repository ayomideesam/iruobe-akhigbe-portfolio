/** The small festive touches every page shares: what each one looks like on each day. */
export interface Trims {
  hat: 'santa' | 'party' | null;
  /** Bulb colours along the nav, repeated in order. */
  bulbs: readonly string[];
  sparks: 'stars' | 'fireworks' | 'notes';
  bus: 'loaded' | 'office';
  /** What the conductor shouts when the danfo parks at the footer. */
  call: string;
  /** Strung across the street, one letter a flag. */
  bunting: string;
  /** Four small things to leave around a page. */
  bits: readonly Bit[];
}

export interface Bit { name: string; width: number; height: number }

const bit = (name: string, width: number, height: number): Bit => ({ name, width, height });
const SWEETS = [bit('cane', 60, 130), bit('holly', 130, 110), bit('gingerbread', 113, 130), bit('gift', 119, 130)];
const PARTY = [bit('popper', 130, 127), bit('star', 102, 130), bit('flutes', 122, 130), bit('blower', 130, 70)];
const DESK = [bit('mug', 115, 130), bit('note', 101, 130), bit('badge', 110, 130), bit('flask', 90, 130)];

const CHRISTMAS = ['#ff4d4d', '#ffc94d', '#3ddc84', '#4da6ff'], GOLD = ['#ffc94d', '#fff1c9'], BRAND = ['#818cf8', '#22d3ee'];

const TRIMS: Record<string, Trims> = {
  '2026-12-29': { hat: 'santa', bulbs: CHRISTMAS, sparks: 'stars', bus: 'loaded', call: 'Last bus to 2027!', bunting: 'MERRY CHRISTMAS', bits: SWEETS },
  '2026-12-30': { hat: 'santa', bulbs: CHRISTMAS, sparks: 'stars', bus: 'loaded', call: 'Last bus to 2027!', bunting: 'MERRY CHRISTMAS', bits: SWEETS },
  '2026-12-31': { hat: 'party', bulbs: GOLD, sparks: 'fireworks', bus: 'loaded', call: 'Next stop, 2027!', bunting: 'HAPPY NEW YEAR', bits: PARTY },
  '2027-01-01': { hat: 'party', bulbs: GOLD, sparks: 'fireworks', bus: 'loaded', call: '2027! We don reach!', bunting: 'HAPPY NEW YEAR', bits: PARTY },
  '2027-01-02': { hat: 'party', bulbs: GOLD, sparks: 'fireworks', bus: 'loaded', call: '2027! We don reach!', bunting: 'HAPPY NEW YEAR', bits: PARTY },
  '2027-01-03': { hat: 'party', bulbs: GOLD, sparks: 'fireworks', bus: 'loaded', call: '2027! We don reach!', bunting: 'HAPPY NEW YEAR', bits: PARTY },
  '2027-01-04': { hat: null, bulbs: BRAND, sparks: 'notes', bus: 'office', call: 'Office! Office straight!', bunting: 'BACK TO BUSINESS', bits: DESK }
};

export function trimsFor(day: string): Trims | null {
  return TRIMS[day] ?? null;
}

export const prefersStill = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

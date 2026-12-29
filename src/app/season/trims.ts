/** The small festive touches every page shares: what each one looks like on each day. */
export interface Trims {
  hat: 'santa' | 'party' | null;
  /** Bulb colours along the nav, repeated in order. */
  bulbs: readonly string[];
  sparks: 'stars' | 'fireworks' | 'notes';
  bus: 'loaded' | 'office';
  /** What the conductor shouts when the danfo parks at the footer. */
  call: string;
}

const CHRISTMAS = ['#ff4d4d', '#ffc94d', '#3ddc84', '#4da6ff'], GOLD = ['#ffc94d', '#fff1c9'], BRAND = ['#818cf8', '#22d3ee'];

const TRIMS: Record<string, Trims> = {
  '2026-12-29': { hat: 'santa', bulbs: CHRISTMAS, sparks: 'stars', bus: 'loaded', call: 'Last bus to 2027!' },
  '2026-12-30': { hat: 'santa', bulbs: CHRISTMAS, sparks: 'stars', bus: 'loaded', call: 'Last bus to 2027!' },
  '2026-12-31': { hat: 'party', bulbs: GOLD, sparks: 'fireworks', bus: 'loaded', call: 'Next stop, 2027!' },
  '2027-01-01': { hat: 'party', bulbs: GOLD, sparks: 'fireworks', bus: 'loaded', call: '2027! We don reach!' },
  '2027-01-02': { hat: 'party', bulbs: GOLD, sparks: 'fireworks', bus: 'loaded', call: '2027! We don reach!' },
  '2027-01-03': { hat: 'party', bulbs: GOLD, sparks: 'fireworks', bus: 'loaded', call: '2027! We don reach!' },
  '2027-01-04': { hat: null, bulbs: BRAND, sparks: 'notes', bus: 'office', call: 'Office! Office straight!' }
};

export function trimsFor(day: string): Trims | null {
  return TRIMS[day] ?? null;
}

export const prefersStill = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

import { festiveDay } from './season-days';

/** The Services page as a Nigerian Christmas hamper: every service is packed as a provision. */
export interface HamperItem {
  /** Matches `ServiceOffering.key`, where the title and the promise come from. */
  key: string;
  goods: string;
  line: string;
  /** Resting place, in % of the hamper's width: centre from the left, base from the bottom, height. */
  x: number;
  y: number;
  h: number;
  tilt: number;
  front: boolean;
  /** Width of the picture, which is 360 px tall. */
  width: number;
}

export const HAMPER: readonly HamperItem[] = [
  { key: 'business-systems', goods: 'Tin of tea', line: 'One pot for the whole office.', x: 21, y: 25, h: 33, tilt: -7, front: false, width: 220 },
  { key: 'web-apps', goods: 'Sparkling wine', line: 'Popped on launch day.', x: 35, y: 26, h: 43, tilt: -3, front: false, width: 110 },
  { key: 'fractional', goods: 'Cocoa drink', line: 'Energy for the whole team.', x: 47, y: 27, h: 34, tilt: 0, front: false, width: 290 },
  { key: 'payments', goods: 'Groundnut oil', line: 'Keeps the money moving.', x: 59, y: 25, h: 41, tilt: 3, front: false, width: 131 },
  { key: 'websites', goods: 'Box of chocolates', line: 'Looks good before it is opened.', x: 68, y: 26, h: 36, tilt: 4, front: false, width: 202 },
  { key: 'education', goods: 'Cornflakes', line: 'Ready for resumption morning.', x: 77, y: 24, h: 33, tilt: 8, front: false, width: 256 },
  { key: 'backend', goods: 'Bag of rice', line: 'Everything else sits on it.', x: 25, y: 30, h: 28, tilt: -3, front: true, width: 320 },
  { key: 'ai-enablement', goods: 'Seasoning cubes', line: 'One small cube, and the whole pot changes.', x: 43, y: 35, h: 21, tilt: 0, front: true, width: 389 },
  { key: 'rescue', goods: 'Tin of biscuits', line: 'You expected biscuits. I expected thread.', x: 62, y: 36, h: 21, tilt: 2, front: true, width: 454 },
  { key: 'pos-inventory', goods: 'Tins of milk', line: 'Every tin counted, in every branch.', x: 80, y: 32, h: 25, tilt: 5, front: true, width: 199 }
];

export interface HamperCopy { title: string; note: string }

export function hamperCopy(day: string): HamperCopy {
  const festive = festiveDay(day), untie = 'Ten services, packed as provisions. Untie the bow and take one out.';
  switch (festive?.chapter) {
    case 'workResumes': case 'secondDay': return { title: 'Back to work, with a hamper.', note: 'Ten services, packed as provisions. Take one out and let us get it moving.' };
    case 'newYear': case 'holiday': return { title: 'A New Year hamper for your business.', note: untie };
    case 'eve': return { title: `One last hamper for ${festive.year - 1}.`, note: untie };
    default: return { title: 'Your Christmas hamper has arrived.', note: untie };
  }
}

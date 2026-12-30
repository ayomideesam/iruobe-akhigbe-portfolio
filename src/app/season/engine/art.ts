import type { Hour, Plate } from './hours';
import type { StageMood } from './stage';

export type Art = Plate | 'skyline' | 'moon' | 'tree' | 'tree-day' | 'digits' | 'mug' | 'raft' | 'raft-day' | 'float' | 'buoy' | 'buoy-plain' | 'aircraft' | 'flag' | 'canoe' | 'fishers' | 'catch' | 'home' | 'mullet' | 'tarpon' | 'birds' | 'bells' | 'garland';
export type Scenery = Omit<StageMood, 'dark'>;

const tree = { piece: 'tree', office: false, fireworksEvery: 0 } as const;
const year = { piece: 'year', office: false, danfo: 'none' } as const;
const MOODS: Record<string, Omit<Scenery, 'campaign' | 'tag'>> = {
  '2026-12-29': { ...tree, danfo: 'crossing' },
  '2026-12-30': { ...tree, danfo: 'parked' },
  '2026-12-31': { piece: 'clock', office: false, danfo: 'none', fireworksEvery: 0 },
  '2027-01-01': { ...year, fireworksEvery: 1.7 },
  '2027-01-02': { ...year, fireworksEvery: 5 },
  '2027-01-03': { ...year, fireworksEvery: 9 },
  '2027-01-04': { piece: 'mug', office: true, danfo: 'none', fireworksEvery: 0 }
};
/** From 5 January: the lagoon by itself. */
const LAGOON: Omit<Scenery, 'campaign' | 'tag'> = { piece: 'none', office: false, danfo: 'none', fireworksEvery: 0 };

/** Presidential campaigning ends 24 hours before the vote on 16 January 2027, so the posters come down with it. */
export const LAST_CAMPAIGN_DAY = '2027-01-14';

/** What the tag on the mug says on a day, in two lines. */
export function dayTag(day: string): [string, string] {
  const year = day.slice(0, 4);
  return [`DAY ${Math.round((Date.parse(day) - Date.parse(`${year}-01-01`)) / 86_400_000) + 1}`, `OF ${year}`];
}

/** What stands on the water on a day in Lagos, or null before the season. */
export function sceneryOf(day: string): Scenery | null {
  const mood = MOODS[day] ?? (day > '2027-01-04' ? LAGOON : null);
  return mood && { ...mood, campaign: day <= LAST_CAMPAIGN_DAY, tag: mood.piece === 'mug' ? dayTag(day) : null };
}

/** The pictures a scene cannot do without. The other pages only hang up the bells. */
export function artFor({ piece, office, danfo, campaign }: Scenery, { from, to, lamps, moon }: Hour, home: boolean): Art[] {
  const list: Art[] = piece === 'none' ? [] : office ? ['bells'] : ['bells', 'garland'];
  if (!home) return list;
  const dressed = (name: 'tree' | 'raft') => { if (lamps > 0) list.push(name); if (lamps < 1) list.push(`${name}-day`); };
  list.push(from, 'skyline');
  if (piece !== 'none') list.push('float');
  if (to !== from) list.push(to);
  if (moon !== null) list.push('moon');
  if (piece === 'tree') dressed('tree'); else if (piece !== 'none') list.push(piece === 'mug' ? 'mug' : 'digits');
  if (danfo !== 'none') dressed('raft');
  if (campaign) list.push('buoy', 'flag'); else list.push('buoy-plain'); // the buoys stay for good, only the posters go
  return list;
}

/** Below this width the scene uses the lighter copies: a phone cannot show more. */
export const SMALL_BELOW = 600;
export const artUrl = (name: Art, small: boolean): string => `assets/season/${small ? 'small/' : ''}${name}.webp`;

/** Height of the horizon in the paintings, as a fraction from the top. */
export const HORIZON = .6268;
/** Where the horizon lies on the screen, under a centrepiece that ends at `base`. */
export const horizonAt = (base: number, slotHeight: number): number => base - Math.max(26, slotHeight * .1);

/** Height of the garland under the menu. */
export const garlandHeight = (w: number): number => Math.min(58, Math.max(38, w * .042));

/** Fits a painting so that its horizon sits on ours and it always covers the sky: left, top and scale. `beside`: the words stand next to the scene. */
export function fitPainting(w: number, horizon: number, middle: number, beside: boolean, pic: { w: number; h: number }): [x: number, y: number, scale: number] {
  const scale = Math.max(w * 1.02 / pic.w, horizon * (beside ? .82 : .5) / (HORIZON * pic.h)), wide = pic.w * scale;
  return [Math.max(w - wide + 8, Math.min(-8, middle - (beside ? .73 : .8) * wide)), horizon - HORIZON * pic.h * scale, scale];
}

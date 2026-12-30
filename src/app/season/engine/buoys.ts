/** Presidential campaigning ends 24 hours before the vote on 16 January 2027, so the posters come down with it. */
export const LAST_CAMPAIGN_DAY = '2027-01-14';

/** Width of the buoy picture for one unit of height. */
export const BUOY_SHAPE = 356 / 560;

export interface Water {
  w: number; horizon: number;
  /** The waterline of whatever floats nearest the viewer. */
  near: number;
  /** Right edge of the words when they stand beside the scene, null when they are stacked above it. */
  words: number | null;
  /** Left edge of those words: what lies before it is open water too. */
  margin: number;
  /** What already floats there, in pixels from the left. */
  left: number; right: number;
}
export interface Buoy { x: number; line: number; h: number; }

/** Free water for the buoys: one close by and, where there is room, one further out. The nearest comes last. */
export function buoyPlaces({ w, horizon, near, words, margin, left, right }: Water): Buoy[] {
  if (words === null) { // a phone or an upright tablet: one buoy, in front of the raft's left end
    const h = Math.min(170, Math.max(104, w * .29));
    return [{ x: Math.max(h * BUOY_SHAPE / 2 + 4, Math.min(left, w * .16)), line: near + 10, h }];
  }
  const h = Math.min(230, Math.max(120, w * .125)), wide = h * BUOY_SHAPE, far = .5, gap = left - words, between = (words + left) / 2;
  const beside = w - right > wide + 24;
  // First choice: the far left, before the words, well out on the water. The narrower that strip, the further out.
  const k = Math.min(.55, (margin - 12) / wide);
  if (k * wide >= 38) {
    const out: Buoy = { x: Math.max(margin * .46, k * wide / 2 + 5), line: horizon + (near - horizon) * k, h: h * k };
    return beside ? [out, { x: (right + w - 8) / 2, line: near, h }] : [out];
  }
  // Where the parked bus fills the right-hand side, the near buoy takes the water before the tree, and the bus sails in behind it.
  if (!beside && gap > wide + 24) return [{ x: between, line: near + 8, h }];
  const list: Buoy[] = [];
  if (gap > wide * far + 28) list.push({ x: between, line: horizon + (near - horizon) * far, h: h * far });
  if (beside) list.push({ x: (right + w - 8) / 2, line: near, h });
  return list;
}

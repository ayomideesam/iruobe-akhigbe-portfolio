/** Width of the buoy picture for one unit of height. */
export const BUOY_SHAPE = 356 / 560;

export interface Water {
  w: number; horizon: number;
  /** The waterline of whatever floats nearest the viewer. */
  near: number;
  /** The waterline of the tree's raft, further out. The bus sails between the two. */
  tree: number;
  /** Right edge of the words when they stand beside the scene, null when they are stacked above it. */
  words: number | null;
  /** Left edge of those words: what lies before it is open water too. */
  margin: number;
  /** What already floats there, in pixels from the left. */
  left: number; right: number;
  /** Right end of the canoe on the beach at the far left, where the strip before the words is wide enough for it. */
  shore?: number;
}
export interface Buoy { x: number; line: number; h: number; }

/** A buoy any narrower than this is not worth mooring. */
export const NARROWEST = 38;

/** Free water for the buoys: one close by and, where there is room, one further out. The nearest comes last. */
export function buoyPlaces({ w, horizon, near, tree, words, margin, left, right, shore }: Water): Buoy[] {
  // Nobody moors a buoy where a boat has to pass: it lies in line with the tree, and the bus goes by in front of it.
  const back = (tree - horizon) / (near - horizon);
  if (words === null) { // a phone or an upright tablet: one buoy, at the raft's left end
    const h = Math.min(170, Math.max(104, w * .29)) * back;
    return [{ x: Math.max(h * BUOY_SHAPE / 2 + 4, Math.min(left, w * .16)), line: tree, h }];
  }
  const h = Math.min(230, Math.max(120, w * .125)), wide = h * BUOY_SHAPE, far = .5, gap = left - words, between = (words + left) / 2;
  const moored = (x: number): Buoy => ({ x, line: tree, h: h * back });
  const beside = w - right > wide * back + 24;
  // First choice: the far left, before the words, well out on the water. The narrower that strip, the further out.
  // Where a canoe is carried down to the water there, it lies just past the landing.
  const from = shore === undefined ? 0 : shore + 6, k = Math.min(.46, (margin - 12 - from) / wide);
  if (k * wide >= NARROWEST) {
    const out: Buoy = { x: Math.max(margin * .46, from + k * wide / 2 + 5), line: horizon + (near - horizon) * k, h: h * k };
    return beside ? [out, moored((right + w - 8) / 2)] : [out];
  }
  // Where the parked bus fills the right-hand side, the near buoy takes the water before the tree.
  if (!beside && gap > wide * back + 24) return [moored(between)];
  const list: Buoy[] = [];
  if (gap > wide * far + 28) list.push({ x: between, line: horizon + (near - horizon) * far, h: h * far });
  if (beside) list.push(moored((right + w - 8) / 2));
  return list;
}

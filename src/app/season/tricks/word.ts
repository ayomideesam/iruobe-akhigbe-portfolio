export interface Box { x: number; y: number; w: number; h: number }
export interface Word {
  text: string;
  range: Range;
  parent: HTMLElement;
  box: Box;
  /** One box for each letter, in window pixels. */
  letters: Box[];
  /** False for text painted by a gradient: its letters cannot be lifted off the page. */
  solid: boolean;
}

const IN_WORD = /[\p{L}\p{N}'’+#.%&-]/u;
/** Things with effects of their own, things people type in, and text that changes by itself. */
export const LEAVE_ALONE = 'app-season, app-cv-live, app-peek, app-channel-card, input, textarea, select, option, canvas, video, iframe, svg, [contenteditable], [aria-live], [role="timer"], .touch-clock-row, .quick-links, .connect-link';

/** Start and end of the word around this place in the text, without the punctuation at its ends, or null between words. */
export function wordSpan(text: string, at: number): [number, number] | null {
  let from = at, to = at;
  while (from > 0 && IN_WORD.test(text[from - 1])) from--;
  while (to < text.length && IN_WORD.test(text[to])) to++;
  while (from < to && !/[\p{L}\p{N}]/u.test(text[from])) from++;
  while (to > from && !/[\p{L}\p{N}%+#]/u.test(text[to - 1])) to--;
  return to - from >= 3 && to - from <= 18 ? [from, to] : null;
}

export const boxOf = (r: DOMRect): Box => ({ x: r.left, y: r.top, w: r.width, h: r.height });
export const holds = (b: Box, x: number, y: number, slack = 2): boolean => x >= b.x - slack && x <= b.x + b.w + slack && y >= b.y - slack && y <= b.y + b.h + slack;

function painted(from: HTMLElement): boolean {
  for (let e: HTMLElement | null = from, i = 0; e && i < 4; e = e.parentElement, i++) {
    const s = getComputedStyle(e);
    if (s.backgroundClip === 'text' || s.webkitBackgroundClip === 'text' || /, 0\)$|transparent/.test(s.webkitTextFillColor || s.color)) return false;
  }
  return true;
}

/** The word under this point of the window, if there is one to play with. */
export function wordAt(x: number, y: number): Word | null {
  const doc = document as Document & { caretRangeFromPoint?: (x: number, y: number) => Range | null };
  const caret = doc.caretPositionFromPoint?.(x, y), old = caret ? null : doc.caretRangeFromPoint?.(x, y);
  const node = caret?.offsetNode ?? old?.startContainer, at = caret?.offset ?? old?.startOffset ?? 0;
  if (!(node instanceof Text) || !node.parentElement || node.parentElement.closest(LEAVE_ALONE)) return null;
  const span = wordSpan(node.data, at);
  if (!span) return null;
  const range = document.createRange();
  range.setStart(node, span[0]);
  range.setEnd(node, span[1]);
  const word = measure(range, node.parentElement);
  // The nearest caret can be a line away from the pointer, and a word broken over two lines has no one place.
  return range.getClientRects().length === 1 && holds(word.box, x, y) && word.box.h >= 8 ? word : null;
}

/** Where a word is now. Measured again when its trick starts, because the page can move while pictures load. */
export function measure(range: Range, parent: HTMLElement): Word {
  const node = range.startContainer as Text, from = range.startOffset, text = range.toString(), letters: Box[] = [], one = document.createRange();
  for (let i = 0; i < text.length; i++) {
    one.setStart(node, from + i);
    one.setEnd(node, from + i + 1);
    letters.push(boxOf(one.getBoundingClientRect()));
  }
  return { text, range, parent, box: boxOf(range.getBoundingClientRect()), letters, solid: painted(parent) };
}

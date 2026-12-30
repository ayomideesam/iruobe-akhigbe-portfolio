import type { Trims } from '../trims';
import type { Box, Word } from './word';

const NAME = 'iru-lifted';
const loaded = new Map<string, Promise<HTMLImageElement | null>>();

/** Fetches a festive picture once and keeps it. Null when it cannot be had. */
export function fetchArt(name: string): Promise<HTMLImageElement | null> {
  let art = loaded.get(name);
  if (!art) {
    const img = new Image();
    img.src = `assets/season/${name}.webp`;
    loaded.set(name, art = img.decode().then(() => img, () => { loaded.delete(name); return null; }));
  }
  return art;
}

/** Whether this browser can hide a word without touching the page. If not, only visitors come to it. */
export const canLift = (): boolean => typeof Highlight === 'function' && typeof CSS !== 'undefined' && !!CSS.highlights;

export interface Place { x: number; y: number }
interface Set { trims: Trims; dark: boolean; art: ReadonlyMap<string, HTMLImageElement> }

/**
 * What a trick works with: a box to decorate or a point that was pressed, and a few ways to put things on the layer
 * and move them. Everything it makes sits in one element, so ending the trick clears it whatever happened.
 */
export class Scene {
  private readonly stand = document.createElement('div');
  private readonly moves: Animation[] = [];
  private readonly frame: { x: number; y: number; z: number };
  private over = false;
  /** The copied letters, once `lift` has been called. */
  letters: HTMLElement[] = [];
  readonly box: Box;
  readonly at: Place;

  constructor(private readonly layer: HTMLElement, box: Box, private readonly word: Word | null, readonly set: Set) {
    const r = layer.getBoundingClientRect();
    this.frame = { x: r.left, y: r.top, z: r.width / layer.offsetWidth || 1 };
    this.box = this.inLayer(box);
    this.at = { x: this.box.x + this.box.w / 2, y: this.box.y + this.box.h / 2 };
    this.stand.className = 'trick';
    layer.append(this.stand);
  }

  get trims(): Trims { return this.set.trims; }
  get text(): string { return this.word?.text ?? ''; }
  /** Size of the window in the layer's own pixels. */
  get view(): { w: number; h: number } { return { w: innerWidth / this.frame.z, h: innerHeight / this.frame.z }; }

  private inLayer(b: Box): Box {
    const { x, y, z } = this.frame;
    return { x: (b.x - x) / z, y: (b.y - y) / z, w: b.w / z, h: b.h / z };
  }

  /** Puts an exact copy of each letter over the page's own, and hides those while the copies play. */
  lift(): HTMLElement[] {
    const word = this.word;
    if (!word) return [];
    const s = getComputedStyle(word.parent);
    this.letters = word.letters.map((box, i) => {
      const b = this.inLayer(box), e = this.make('b', b.x, b.y, 'letter');
      e.textContent = word.text[i];
      Object.assign(e.style, { width: `${b.w}px`, height: `${b.h}px`, lineHeight: `${b.h}px`, color: s.color, fontFamily: s.fontFamily, fontSize: s.fontSize, fontWeight: s.fontWeight, fontStyle: s.fontStyle, fontStretch: s.fontStretch, textTransform: s.textTransform });
      return e;
    });
    CSS.highlights.set(NAME, new Highlight(word.range));
    return this.letters;
  }

  /** A coloured copy on top of a letter, unseen until it is faded in. */
  tint(letter: HTMLElement, colour: string): HTMLElement {
    const e = document.createElement('b');
    e.textContent = letter.textContent;
    e.className = 'tint';
    e.style.color = colour;
    letter.append(e);
    return e;
  }

  make(tag: string, x: number, y: number, name = '', parent: HTMLElement = this.stand): HTMLElement {
    const e = document.createElement(tag);
    e.className = name;
    e.style.left = `${x}px`;
    e.style.top = `${y}px`;
    parent.append(e);
    return e;
  }

  /** A picture this wide. `ax` and `ay` say which part of it stands on the point: 0 left or top, 1 right or bottom. */
  pic(name: string, width: number, x: number, y: number, ax = .5, ay = 1, parent?: HTMLElement): HTMLElement {
    const art = this.set.art.get(name), height = art ? width * art.naturalHeight / art.naturalWidth : width;
    const e = this.make('img', x - width * ax, y - height * ay, '', parent) as HTMLImageElement;
    if (art) e.src = art.src;
    e.alt = '';
    Object.assign(e.style, { width: `${width}px`, height: `${height}px`, transformOrigin: `${ax * 100}% ${ay * 100}%` });
    return e;
  }

  /** A box that hides whatever leaves it, for things that rise from behind a word. */
  window(x: number, y: number, w: number, h: number): HTMLElement {
    const e = this.make('div', x, y, 'window');
    Object.assign(e.style, { width: `${w}px`, height: `${h}px` });
    return e;
  }

  dot(colour: string, size: number, x: number, y: number, round = true, parent?: HTMLElement): HTMLElement {
    const e = this.make('i', x - size / 2, y - size / 2, '', parent);
    Object.assign(e.style, { width: `${size}px`, height: `${round ? size : size * .62}px`, background: colour, borderRadius: round ? '50%' : '1px' });
    return e;
  }

  label(text: string, x: number, y: number, name: string): HTMLElement {
    const e = this.make('span', x, y, name);
    e.textContent = text;
    // Kept on the screen wherever it was called for. The browser holds it there, not a number worked out once: a
    // phone can be turned or folded while someone is still reading.
    const w = e.offsetWidth, h = e.offsetHeight;
    e.style.left = `clamp(8px, ${x - w / 2}px, 100% - ${w + 8}px)`;
    e.style.top = `clamp(8px, ${y}px, 100% - ${h + 8}px)`;
    return e;
  }

  async go(e: HTMLElement, frames: Keyframe[], ms: number, delay = 0, easing = 'ease', repeat = 1): Promise<void> {
    if (this.over) return;
    const move = e.animate(frames, { duration: ms, delay, easing, iterations: repeat, fill: 'both' });
    this.moves.push(move);
    await move.finished.catch(() => undefined);
  }

  /** Every letter in turn. */
  each(frames: (i: number, n: number) => Keyframe[], ms: number, gap: number, easing = 'ease'): Promise<unknown> {
    return Promise.all(this.letters.map((letter, i) => this.go(letter, frames(i, this.letters.length), ms, i * gap, easing)));
  }

  /** Throws something from where it stands and lets it fall. Speeds are in pixels a second. */
  toss(e: HTMLElement, vx: number, vy: number, ms: number, spin = 0, delay = 0, pull = 900): Promise<void> {
    const t = ms / 1000;
    return this.go(e, Array.from({ length: 11 }, (_, i) => {
      const s = i / 10 * t;
      return { transform: `translate(${vx * s}px, ${vy * s + pull * s * s / 2}px) rotate(${spin * i / 10}deg)`, opacity: !i && delay ? 0 : i < 8 ? 1 : (10 - i) / 3 };
    }), ms, delay, 'linear');
  }

  hold(ms: number): Promise<void> {
    return this.go(this.stand, [{ opacity: 1 }, { opacity: 1 }], ms);
  }

  end(): void {
    if (this.over) return;
    this.over = true;
    this.moves.forEach(move => move.cancel());
    if (this.letters.length) CSS.highlights.delete(NAME);
    this.stand.remove();
  }
}

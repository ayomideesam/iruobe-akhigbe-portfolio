import type { Trims } from './trims';

/** The sky holds this many characters before the letters get too small to read. */
export const LONGEST = 28;
/** Where the water starts, as a share of the panel's height, and of the skyline picture's own height. */
export const HORIZON = .76, PICTURE_HORIZON = .622;

export interface Show {
  picture: 'night' | 'dawn';
  /** One colour per letter, repeated in order. */
  colours: readonly string[];
  /** The two colours of the airmail edge. */
  edge: readonly [string, string];
  invite: string;
  /** Written on the picture a visitor keeps. */
  greeting: string;
}

export const SHOWS: Record<Trims['sparks'], Show> = {
  stars: { picture: 'night', colours: ['#ffd76a', '#ff6b6b', '#fff3cf', '#5be39b'], edge: ['#c81e2c', '#12804a'], invite: 'Type your name below and watch the sky over Lagos.', greeting: 'Compliments of the season' },
  fireworks: { picture: 'night', colours: ['#ffd76a', '#ff7ac6', '#6ee7ff', '#c4b5fd', '#ffffff'], edge: ['#d9a531', '#27348b'], invite: 'Type your name below and Lagos will light it up.', greeting: 'Happy New Year' },
  notes: { picture: 'dawn', colours: ['#a5f3fc', '#ffffff', '#c7d2fe'], edge: ['#c81e2c', '#2448c8'], invite: 'Type your name below. The drones are awake.', greeting: 'A good first day back' }
};

/** What the sky writes for what was typed: tidy spaces, and no longer than it can hold. */
export function skyName(typed: string | null | undefined): string {
  return [...(typed ?? '').replace(/\s+/g, ' ').trim()].slice(0, LONGEST).join('').trim();
}

/** One line, or two of similar length when the name is long and has a space to break at. */
export function skyLines(name: string, roomy: boolean): string[] {
  if ([...name].length <= (roomy ? 14 : 9)) return [name];
  let at = -1;
  for (let i = 1; i < name.length - 1; i++) if (name[i] === ' ' && (at < 0 || Math.abs(i - name.length / 2) < Math.abs(at - name.length / 2))) at = i;
  return at < 0 ? [name] : [name.slice(0, at), name.slice(at + 1)];
}

/**
 * Which of the letters already in the sky each new letter is, or -1 for one that has to be launched.
 * Matches from both ends, so fixing a typo in the middle only relights the letter that changed.
 */
export function keepLetters(before: readonly string[], after: readonly string[]): number[] {
  const kept = after.map(() => -1), most = Math.min(before.length, after.length);
  let head = 0, tail = 0;
  while (head < most && before[head] === after[head]) { kept[head] = head; head++; }
  while (tail < most - head && before[before.length - 1 - tail] === after[after.length - 1 - tail]) { kept[after.length - 1 - tail] = before.length - 1 - tail; tail++; }
  return kept;
}

/** The part of the skyline picture to draw, so that its waterline always meets the panel's. */
export function skylineBox(w: number, h: number, pw: number, ph: number): { x: number; y: number; w: number; h: number } {
  // Wide enough for the panel, tall enough above the waterline and below it.
  const scale = Math.max(w / pw, h * HORIZON / (ph * PICTURE_HORIZON), h * (1 - HORIZON) / (ph * (1 - PICTURE_HORIZON)));
  return { x: (w - pw * scale) * .72, y: h * HORIZON - ph * scale * PICTURE_HORIZON, w: pw * scale, h: ph * scale };
}

export interface Glyph { ch: string; x: number; y: number; points: [number, number][] }

const FACE = 'Outfit, Sora, sans-serif';

/** Turns words into the points of light that spell them, one glyph at a time. */
export function glyphs(name: string, w: number, h: number, budget: number): { glyphs: Glyph[]; size: number } {
  const pad = document.createElement('canvas'), ctx = pad.getContext('2d', { willReadFrequently: true });
  if (!ctx || !name) return { glyphs: [], size: 0 };
  const lines = skyLines(name, w > 560), sky = h * HORIZON, gap = .045;
  ctx.font = `600 100px ${FACE}`;
  const long = Math.max(...lines.map(l => ctx.measureText(l).width + gap * 100 * (l.length - 1)));
  const size = Math.min(w * .86 / long * 100, sky * (lines.length > 1 ? .4 : .6)), font = `600 ${size}px ${FACE}`;
  // Light needs room between the points, but thin strokes need at least two across.
  const step = Math.max(2.6, Math.min(size * .062, Math.sqrt(size * size * .3 * name.length / budget)));
  const out: Glyph[] = [];
  lines.forEach((line, row) => {
    ctx.font = font;
    let x = (w - (ctx.measureText(line).width + gap * size * ([...line].length - 1))) / 2;
    const y = sky * .5 + (row - (lines.length - 1) / 2) * size * 1.06;
    for (const ch of line) {
      ctx.font = font;
      const wide = ctx.measureText(ch).width, points: [number, number][] = [];
      if (ch !== ' ') {
        const pw = Math.ceil(wide + size * .3), ph = Math.ceil(size * 1.7);
        pad.width = pw; pad.height = ph;
        ctx.font = font; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff';
        ctx.fillText(ch, size * .15, ph / 2);
        const px = ctx.getImageData(0, 0, pw, ph).data;
        for (let gy = step / 2, odd = 0; gy < ph; gy += step * .88, odd ^= 1) for (let gx = odd ? step : step / 2; gx < pw; gx += step) {
          if (px[((gy | 0) * pw + (gx | 0)) * 4 + 3] > 120) points.push([x - size * .15 + gx, y - ph / 2 + gy]);
        }
      }
      out.push({ ch, x: x + wide / 2, y, points });
      x += wide + gap * size;
    }
  });
  return { glyphs: out, size: step };
}

const sprites = new Map<string, HTMLCanvasElement>();

/** A soft point of light, drawn once per colour. */
export function glow(colour: string): HTMLCanvasElement {
  let s = sprites.get(colour);
  if (s) return s;
  s = document.createElement('canvas');
  s.width = s.height = 48;
  const ctx = s.getContext('2d')!, g = ctx.createRadialGradient(24, 24, 0, 24, 24, 24);
  g.addColorStop(0, '#fff'); g.addColorStop(.1, '#fff'); g.addColorStop(.24, colour); g.addColorStop(.36, `${colour}48`); g.addColorStop(.62, `${colour}14`); g.addColorStop(1, `${colour}00`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 48, 48);
  sprites.set(colour, s);
  return s;
}

/** A light in the sky, and its broken twin on the water. */
export function light(ctx: CanvasRenderingContext2D, colour: string, x: number, y: number, r: number, alpha: number, h: number, t: number, mirror: boolean): void {
  const s = glow(colour), line = h * HORIZON;
  ctx.globalAlpha = alpha;
  ctx.drawImage(s, x - r, y - r, r * 2, r * 2);
  if (!mirror || y > line) return;
  const wy = line + (line - y) * (1 - HORIZON) / HORIZON * .98;
  ctx.globalAlpha = alpha * .34;
  ctx.drawImage(s, x - r * 1.3 + Math.sin(wy * .32 + t * 2.1) * 3.4, wy - r * .55, r * 2.6, r * 1.1);
}

/** The finished sky in one go: the still version for reduced motion, and the picture a visitor keeps. */
export function paintStill(ctx: CanvasRenderingContext2D, w: number, h: number, name: string, show: Show, picture: CanvasImageSource & { width: number; height: number }): void {
  const box = skylineBox(w, h, picture.width, picture.height);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  ctx.drawImage(picture, box.x, box.y, box.w, box.h);
  ctx.globalCompositeOperation = 'lighter';
  const { glyphs: letters, size } = glyphs(name, w, h, 1900);
  letters.forEach((g, i) => { for (const [x, y] of g.points) light(ctx, show.colours[i % show.colours.length], x, y, size * 1.5, .95, h, 0, true); });
  if (name && show.picture === 'night') {
    for (const [cx, cy, r, c] of [[.1, .2, .13, 0], [.9, .17, .15, 1], [.8, .5, .08, 2], [.2, .53, .07, 3]] as const) {
      const colour = show.colours[c % show.colours.length];
      for (let i = 0; i < 90; i++) {
        const a = i * 2.39996, d = Math.sqrt(i / 90) * r * h * 1.1;
        light(ctx, colour, cx * w + Math.cos(a) * d, cy * h + Math.sin(a) * d, h * .008, .25 + .6 * d / (r * h), h, 0, i % 2 === 0);
      }
    }
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}

/** The same sky as a 1600 by 1120 postcard, with an airmail edge and a line to say where it came from. */
export function paintPostcard(ctx: CanvasRenderingContext2D, name: string, show: Show, picture: CanvasImageSource & { width: number; height: number }): void {
  const paper = '#fbf6e9';
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, 1600, 1120);
  // Slanted stripes across the whole card, then paper over all but the edge.
  for (let x = -1200, i = 0; x < 1700; x += 52, i++) {
    ctx.fillStyle = show.edge[i % 2];
    ctx.beginPath(); ctx.moveTo(x + 1120, 0); ctx.lineTo(x + 1148, 0); ctx.lineTo(x + 28, 1120); ctx.lineTo(x, 1120); ctx.fill();
  }
  ctx.fillStyle = paper;
  ctx.fillRect(24, 24, 1552, 1072);
  ctx.save();
  ctx.beginPath(); ctx.rect(52, 52, 1496, 924); ctx.clip();
  ctx.translate(52, 52);
  paintStill(ctx, 1496, 924, name, show, picture);
  ctx.restore();
  ctx.fillStyle = '#1c2140'; ctx.textBaseline = 'middle';
  ctx.textAlign = 'left'; ctx.font = '700 44px Outfit, Sora, sans-serif'; ctx.fillText(`${show.greeting}, from Lagos`, 58, 1037);
  ctx.textAlign = 'right'; ctx.font = '500 25px Sora, sans-serif'; ctx.fillText('iruobeakhigbe.netlify.app', 1542, 1039);
}

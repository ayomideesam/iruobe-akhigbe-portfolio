import { festiveDay } from './season-days';
import type { Trims } from './trims';

/** The marks of the rubber stamp on the Resume page. */

export interface Mark { shape: 'round' | 'bar'; words: string; under: string; middle?: readonly [string, string] }

/** The first mark is the greeting that lands on arrival. The visitor stamps the others. */
export function marksFor(style: Trims['sparks'], day: string): readonly Mark[] {
  const [year, month, date] = day.split('-'), stamp = [`${month === '01' ? 'JAN' : 'DEC'} ${Number(date)}`, year] as const;
  const bar = (words: string, under: string): Mark => ({ shape: 'bar', words, under });
  if (style === 'stars') return [{ shape: 'round', words: 'MERRY CHRISTMAS', under: 'LAGOS NIGERIA', middle: stamp }, bar('NICE LIST', 'checked twice'), bar('TOP OF THE PILE', 'festive priority'), bar('CALL IN JANUARY', 'before the others do')];
  if (style === 'fireworks') return [{ shape: 'round', words: 'HAPPY NEW YEAR', under: 'LAGOS NIGERIA', middle: stamp }, bar(`APPROVED FOR ${festiveDay(day)?.year ?? year}`, 'no rollback plan'), bar('TOP OF THE PILE', 'first of the year'), bar('NEW YEAR, NEW HIRE', 'start as you mean to go on')];
  return [{ shape: 'round', words: 'BACK TO BUSINESS', under: 'LAGOS NIGERIA', middle: stamp }, bar('CALL TODAY', 'the kettle is on'), bar('TOP OF THE PILE', 'ahead of the inbox'), bar('FREEZE LIFTED', 'cleared for release')];
}

/** One dip in the pad is good for three presses, each paler than the last. */
export const PRESSES = [1, .78, .5] as const;

export const MARK_SIZE = { round: [176, 176], bar: [236, 92] } as const;

/** Draws the mark in worn ink: missing specks, a dry patch, and one side pressed harder than the other. */
export function paintMark(ctx: CanvasRenderingContext2D, mark: Mark, colour: string, random = Math.random): void {
  const [w, h] = MARK_SIZE[mark.shape];
  ctx.strokeStyle = ctx.fillStyle = colour;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (mark.shape === 'round') {
    const c = w / 2;
    ring(ctx, c, 84, 4); ring(ctx, c, 77, 1.5); ring(ctx, c, 52, 1.5);
    lettering(ctx, mark.words, mark.under, c, 64);
    ctx.font = '800 26px Outfit, Sora, sans-serif'; ctx.fillText(mark.middle?.[0] ?? '', c, c - 12);
    ctx.font = '700 23px Outfit, Sora, sans-serif'; ctx.fillText(mark.middle?.[1] ?? '', c, c + 16);
    ctx.fillRect(c - 30, c + 1, 60, 1.6);
  } else {
    ctx.lineWidth = 4; box(ctx, 5, 5, w - 10, h - 10, 11);
    ctx.lineWidth = 1.5; box(ctx, 11, 11, w - 22, h - 22, 7);
    let size = 30;
    do ctx.font = `800 ${size--}px Outfit, Sora, sans-serif`; while (ctx.measureText(mark.words).width > w - 40 && size > 12);
    ctx.fillText(mark.words, w / 2, h / 2 - 7);
    ctx.font = '600 13px Outfit, Sora, sans-serif'; ctx.fillText(mark.under, w / 2, h / 2 + 20);
  }
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = '#000';
  for (let i = 0; i < w * h / 46; i++) { ctx.globalAlpha = .25 + random() * .75; const s = random() ** 4 * 2.6 + .35; ctx.fillRect(random() * w, random() * h, s, s * (.6 + random())); }
  for (let i = 0; i < 4; i++) {
    const x = random() * w, y = random() * h, r = 20 + random() * 34, dry = ctx.createRadialGradient(x, y, 0, x, y, r);
    dry.addColorStop(0, `rgba(0,0,0,${.25 + random() * .35})`); dry.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 1; ctx.fillStyle = dry; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
}

function ring(ctx: CanvasRenderingContext2D, c: number, r: number, width: number): void {
  ctx.lineWidth = width; ctx.beginPath(); ctx.arc(c, c, r, 0, 7); ctx.stroke();
}
function box(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.stroke();
}
/**
 * Two lines around the ring, the first over the top and the second along the bottom. Each letter takes the room it needs,
 * and the top line opens up only as far as the bottom one leaves it, with a star in the gap on either side.
 */
function lettering(ctx: CanvasRenderingContext2D, over: string, under: string, c: number, r: number): void {
  const top = '700 16px Outfit, Sora, sans-serif', bottom = '600 11px Outfit, Sora, sans-serif', gap = 30;
  const measure = (words: string, font: string) => { ctx.font = font; return [...words].map(l => ctx.measureText(l).width); };
  const wide = (w: readonly number[], space: number) => w.reduce((a, b) => a + b, 0) + space * (w.length - 1);
  const a = measure(over, top), b = measure(under, bottom), lower = wide(b, 2.4);
  const space = Math.min(5, (2 * Math.PI * r - lower - gap * 2 - wide(a, 0)) / (a.length - 1)), upper = wide(a, space);
  const at = (angle: number, draw: () => void) => { ctx.save(); ctx.translate(c, c); ctx.rotate(angle); draw(); ctx.restore(); };
  const line = (words: string, w: readonly number[], font: string, length: number, spacing: number, side: 1 | -1) => {
    ctx.font = font;
    let x = -length / 2;
    [...words].forEach((letter, i) => { const angle = (x + w[i] / 2) / r * side; at(angle, () => ctx.fillText(letter, 0, -r * side)); x += w[i] + spacing; });
  };
  line(over, a, top, upper, space, 1);
  line(under, b, bottom, lower, 2.4, -1);
  const middle = (upper / 2 / r + Math.PI - lower / 2 / r) / 2;
  for (const angle of [middle, -middle]) at(angle, () => star(ctx, -r, 4.6));
}
function star(ctx: CanvasRenderingContext2D, y: number, size: number): void {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, s = i % 2 ? size * .45 : size; ctx.lineTo(Math.sin(a) * s, y - Math.cos(a) * s); }
  ctx.fill();
}

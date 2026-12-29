import { marksFor, paintMark } from './stamp-marks';

/** Records where every letter of the ring lands. A letter is as wide as it is in print, so M is wide and I is thin. */
function lettersOf(words: Parameters<typeof paintMark>[1]) {
  const letters: { from: number; to: number; letter: string }[] = [];
  let angle = 0, size = 0;
  const width = (t: string) => [...t].reduce((w, l) => w + size * (l === 'M' || l === 'W' ? .95 : l === 'I' ? .3 : l === ' ' ? .25 : .7), 0);
  const ctx = new Proxy({} as Record<string, unknown>, {
    set: (_, key, value) => { if (key === 'font') size = Number(/(\d+)px/.exec(value)?.[1]); return true; },
    get: (_, key) => key === 'measureText' ? (t: string) => ({ width: width(t) })
      : key === 'rotate' ? (a: number) => { angle = a; }
      : key === 'fillText' ? (t: string, x: number, y: number) => {
          if (x !== 0 || t === ' ') return;
          const at = y > 0 ? angle + Math.PI : angle, half = width(t) / 2 / Math.abs(y);
          letters.push({ letter: t, from: at - half, to: at + half });
        }
      : key === 'createRadialGradient' ? () => ({ addColorStop: () => undefined }) : () => undefined
  });
  paintMark(ctx as unknown as CanvasRenderingContext2D, words, '#c00', () => .5);
  const turn = Math.PI * 2;
  return letters.map(l => { const from = ((l.from % turn) + turn) % turn; return { ...l, from, to: from + l.to - l.from }; }).sort((a, b) => a.from - b.from);
}

describe('rubber stamp', () => {
  it('should keep every letter of the ring clear of its neighbours', () => {
    for (const style of ['stars', 'fireworks', 'notes'] as const) {
      const letters = lettersOf(marksFor(style, '2026-12-29')[0]);
      expect(letters.length).toBeGreaterThan(20);
      letters.forEach((l, i) => {
        const next = letters[(i + 1) % letters.length], start = i + 1 < letters.length ? next.from : next.from + Math.PI * 2;
        expect(start - l.to, `${style}: ${l.letter} and ${next.letter}`).toBeGreaterThan(0);
      });
    }
  });
});

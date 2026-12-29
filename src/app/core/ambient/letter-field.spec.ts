import { FieldInputs, FieldMood, LetterField, nameStation } from './letter-field';

function fakeContext() {
  const drawn: string[] = [];
  const target: Record<string, unknown> = { fillText: (ch: string) => drawn.push(ch) };
  const ctx = new Proxy(target, { get: (t, k: string) => t[k] ?? (() => undefined), set: (t, k: string, v) => { t[k] = v; return true; } });
  return { ctx: ctx as unknown as CanvasRenderingContext2D, drawn };
}

function build(over: Partial<FieldInputs> = {}) {
  const { ctx, drawn } = fakeContext();
  const canvas = document.createElement('canvas');
  vi.spyOn(canvas, 'getContext').mockReturnValue(ctx as never);
  const field = new LetterField(canvas, null, { dark: () => true, mood: () => null, presence: () => 1, scale: () => 1, still: true, ...over });
  return { field, drawn };
}

describe('nameStation', () => {
  for (const [w, h] of [[320, 700], [390, 844], [640, 900], [820, 1180], [1440, 900], [2560, 1440]]) {
    it(`should keep all thirteen letters on screen, apart and clear of the WhatsApp button at ${w}px`, () => {
      const spots = Array.from({ length: 13 }, (_, i) => nameStation(i, { w, h }));
      for (const s of spots) {
        expect(s.x - s.size / 2).toBeGreaterThanOrEqual(0);
        expect(s.x + s.size / 2).toBeLessThanOrEqual(w - 78);
        expect(s.y + s.size / 2).toBeLessThanOrEqual(h);
      }
      spots.forEach((a, i) => spots.slice(i + 1).forEach(b => expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(a.size * 0.9)));
    });
  }
});

describe('LetterField', () => {
  it('should draw one still picture and never animate under reduced motion', () => {
    const frame = vi.spyOn(window, 'requestAnimationFrame');
    const { field, drawn } = build();
    field.start();
    expect(drawn.join('')).toBe('AKHIGBEIRUOBE');
    expect(frame).not.toHaveBeenCalled();
    field.destroy();
    frame.mockRestore();
  });

  it('should leave the letters out while something else spells the name', () => {
    const { field, drawn } = build({ presence: () => 0 });
    field.start();
    expect(drawn).toEqual([]);
    field.destroy();
  });

  it('should let the mood draw instead of the stars', () => {
    const mood: FieldMood = { rgb: () => '1,2,3', station: () => null, drawMotes: vi.fn() };
    const { field } = build({ mood: () => mood });
    field.start();
    expect(mood.drawMotes).toHaveBeenCalledTimes(1);
    field.destroy();
  });

  it('should stop animating once destroyed', () => {
    vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(7);
    const cancel = vi.spyOn(window, 'cancelAnimationFrame');
    const { field } = build({ still: false });
    field.start();
    field.destroy();
    expect(cancel).toHaveBeenCalledWith(7);
    vi.restoreAllMocks();
  });
});

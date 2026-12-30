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

  describe('over the hero of Home', () => {
    const wiped = (clearTo: number, over: Partial<FieldMood> = {}) => {
      const mood: FieldMood = { rgb: () => '1,2,3', station: () => null, drawMotes: vi.fn(), ...over };
      const { ctx } = fakeContext(), clear = vi.fn(), canvas = document.createElement('canvas');
      (ctx as unknown as Record<string, unknown>)['clearRect'] = clear;
      (ctx as unknown as Record<string, unknown>)['createLinearGradient'] = () => ({ addColorStop: () => undefined });
      vi.spyOn(canvas, 'getContext').mockReturnValue(ctx as never);
      const field = new LetterField(canvas, null, { dark: () => true, mood: () => mood, presence: () => 0, scale: () => 1, still: true, clearTo: () => clearTo });
      field.start(); field.destroy();
      return { drawn: (mood.drawMotes as ReturnType<typeof vi.fn>).mock.calls.length, heights: clear.mock.calls.map(c => c[3]) };
    };

    it('should leave out the dots while the hero fills the window', () => { expect(wiped(window.innerHeight + 40).drawn).toBe(0); });
    it('should let them begin where the hero ends', () => { const { drawn, heights } = wiped(300); expect(drawn).toBe(1); expect(heights).toContain(300); });
    it('should draw them everywhere once the hero is gone', () => { const { drawn, heights } = wiped(-20); expect(drawn).toBe(1); expect(heights).toEqual([window.innerHeight]); });
    it('should bring them back as the hero scrolls away under reduced motion, where nothing else redraws', () => {
      const frame = vi.spyOn(window, 'requestAnimationFrame').mockImplementation(run => { run(0); return 1; }), drawMotes = vi.fn();
      let hero = window.innerHeight + 40;
      const { field } = build({ mood: () => ({ rgb: () => '1,2,3', station: () => null, drawMotes }), clearTo: () => hero });
      field.start();
      expect(drawMotes).not.toHaveBeenCalled();
      hero = -20;
      window.dispatchEvent(new Event('scroll'));
      expect(drawMotes).toHaveBeenCalledTimes(1);
      field.destroy(); frame.mockRestore();
    });
    it('should still let confetti fall over the hero', () => { const { drawn, heights } = wiped(300, { everywhere: true }); expect(drawn).toBe(1); expect(heights).not.toContain(300); });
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

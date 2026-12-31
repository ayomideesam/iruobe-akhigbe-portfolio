import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FADE, LAP_SECONDS, LINGER, WaterSound, bubble, chop, knock, lapping, splash, wings } from './water-sound';

const RATE = 24000, dice = (seed: number) => () => (seed = seed * 16807 % 2147483647) / 2147483647;
const loud = (a: Float32Array, from = 0, to = a.length) => Math.sqrt(a.slice(from, to).reduce((s, v) => s + v * v, 0) / (to - from));

describe('the sounds of the lagoon', () => {
  it('should ring a bubble at the pitch it was given', () => {
    const out = new Float32Array(RATE);
    bubble(out, RATE, 0, 600, 1, 0);
    let ups = 0;
    for (let i = 1; i < RATE * .02; i++) if (out[i - 1] <= 0 && out[i] > 0) ups++;
    expect(ups).toBeGreaterThanOrEqual(11); expect(ups).toBeLessThanOrEqual(13);
  });

  it('should lap round and round without a seam, and never quite fall silent', () => {
    const a = lapping(RATE, dice(11)), steps = a.slice(1).map((v, i) => Math.abs(v - a[i]));
    expect(a.length).toBe(RATE * LAP_SECONDS);
    expect(Math.abs(a[0] - a[a.length - 1])).toBeLessThanOrEqual(steps.reduce((m, v) => Math.max(m, v), 0));
    for (let s = 0; s < LAP_SECONDS; s++) expect(loud(a, s * RATE, (s + 1) * RATE)).toBeGreaterThan(.004);
  });

  it.each([
    ['a small splash', () => splash(RATE, .25, dice(3))], ['a big splash', () => splash(RATE, 1, dice(3))], ['wings', () => wings(RATE, 5, dice(3))],
    ['the canoe', () => knock(RATE, 'canoe', dice(3))], ['a buoy', () => knock(RATE, 'buoy', dice(3))]
  ])('should start and end %s without a click, and never distort', (_, make) => {
    const a = make();
    expect(a.every(v => Number.isFinite(v) && Math.abs(v) <= .95)).toBe(true);
    expect(Math.abs(a[0])).toBeLessThan(.05); expect(Math.abs(a[a.length - 1])).toBeLessThan(.01);
    expect(loud(a, 0, a.length / 2)).toBeGreaterThan(loud(a, a.length / 2));
  });

  it('should beat the air twenty-five times a second, one blade in five the hardest, and go round without a click', () => {
    const a = chop(RATE, dice(5)), beat = RATE / 25, power = Array.from({ length: 25 }, (_, i) => loud(a, i * beat, (i + 1) * beat)), steps = a.slice(1).map((v, i) => Math.abs(v - a[i]));
    expect(a.length).toBe(RATE);
    expect(a.every(v => Number.isFinite(v) && Math.abs(v) <= .95)).toBe(true);
    const mean = (hard: boolean) => { const some = power.filter((_, i) => (i % 5 === 0) === hard); return some.reduce((x, y) => x + y, 0) / some.length; };
    expect(mean(true)).toBeGreaterThan(mean(false) * 1.2);
    expect(Math.abs(a[0] - a[a.length - 1])).toBeLessThanOrEqual(steps.reduce((m, v) => Math.max(m, v), 0));
  });

  it('should let a bigger splash last longer', () => { expect(splash(RATE, 1, dice(3)).length).toBeGreaterThan(splash(RATE, .25, dice(3)).length); });
});

describe('WaterSound', () => {
  const param = () => ({ value: 0, setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), setTargetAtTime: vi.fn(), cancelScheduledValues: vi.fn() });
  const context = () => {
    const sources: { loop: boolean; start: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn> }[] = [];
    const node = (more: object) => { const n = { connect: (next: unknown) => next, ...more }; return n; };
    const ctx = {
      state: 'running', currentTime: 0, destination: {}, resume: () => Promise.resolve(),
      createGain: () => node({ gain: param() }), createStereoPanner: () => node({ pan: param() }),
      createBuffer: (_: number, n: number) => ({ getChannelData: () => new Float32Array(n) }),
      createBufferSource: () => { const s = node({ buffer: null, loop: false, playbackRate: param(), start: vi.fn(), stop: vi.fn() }) as never; sources.push(s); return s; }
    };
    return { ctx: ctx as unknown as AudioContext, sources };
  };
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('should stay silent until a press has unlocked it', () => {
    const water = new WaterSound();
    expect(() => { water.wake(); water.play('splash', .5, 1); vi.advanceTimersByTime(1000); }).not.toThrow();
    expect(water.awake).toBe(false);
  });

  it('should be heard after a touch, once, and fade when nobody touches it any more', () => {
    const water = new WaterSound(), { ctx, sources } = context();
    water.use(ctx); water.wake(); water.wake();
    vi.advanceTimersByTime(1000);
    water.wake();
    expect(water.awake).toBe(true);
    expect(sources.filter(s => s.loop).length).toBe(1);
    vi.advanceTimersByTime((LINGER + FADE) * 1000);
    expect(water.awake).toBe(false);
    expect(sources[0].stop).toHaveBeenCalledOnce();
  });

  it('should obey the mute button at once, for the water and for every splash', () => {
    const water = new WaterSound(), { ctx, sources } = context();
    water.use(ctx); water.wake();
    water.muted = true; // before the water has even begun
    vi.advanceTimersByTime(1000);
    water.play('splash', .5, 1); water.wake();
    vi.advanceTimersByTime(1000);
    expect(sources.length).toBe(0);
    water.muted = false;
    water.play('splash', .5, 1);
    expect(sources.length).toBe(1);
  });

  describe('the helicopter', () => {
    const near = { across: .5, loud: 1, speed: 1 };
    it('should not be played to somebody who only reads', () => {
      const water = new WaterSound(), { ctx, sources } = context();
      water.use(ctx);
      expect(water.rotor(near)).toBe(false);
      expect(sources.length).toBe(0);
    });
    it('should be heard once the pilot is greeted, as one sound that lasts until it has gone', () => {
      const water = new WaterSound(), { ctx, sources } = context();
      water.use(ctx); water.board();
      for (let i = 0; i < 5; i++) expect(water.rotor(near)).toBe(true);
      expect(sources.length).toBe(1); expect(sources[0].loop).toBe(true);
      expect(water.rotor(null)).toBe(false);
      expect(sources[0].stop).toHaveBeenCalledOnce();
      expect(water.rotor(near)).toBe(false); // the next one waits for a greeting of its own
    });
    it('should join the water, and obey the mute button and a page that is scrolled away', () => {
      const water = new WaterSound(), { ctx, sources } = context();
      water.use(ctx); water.wake(); vi.advanceTimersByTime(1000);
      expect(water.rotor(near)).toBe(true);
      water.hush(1.5);
      expect(sources.every(x => x.stop.mock.calls.length === 1)).toBe(true);
      water.wake(); vi.advanceTimersByTime(1000); water.rotor(near);
      water.muted = true;
      expect(water.rotor(near)).toBe(false);
    });
  });
});

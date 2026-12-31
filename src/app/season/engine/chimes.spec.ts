import { afterEach, describe, expect, it, vi } from 'vitest';
import { Chimes } from './chimes';

describe('Chimes on a phone', () => {
  afterEach(() => vi.unstubAllGlobals());

  /** A browser that only starts the audio a moment after the finger is lifted. */
  const phone = () => {
    const made: unknown[] = [], param = { value: 0, setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn(), setTargetAtTime: vi.fn() };
    const node = () => ({ gain: param, frequency: param, pan: param, connect: (next: unknown) => next, start: vi.fn(), stop: vi.fn() });
    const ctx = {
      state: 'suspended', currentTime: 0, sampleRate: 100, destination: {}, createGain: node, createConvolver: node, createBiquadFilter: node, createStereoPanner: node,
      createBuffer: () => ({ getChannelData: () => new Float32Array(180) }), createOscillator: () => { const o = node(); made.push(o); return o; },
      resume: () => Promise.resolve().then(() => { ctx.state = 'running'; }), close: () => Promise.resolve()
    };
    vi.stubGlobal('AudioContext', class { constructor() { return ctx; } });
    return Object.assign(made, { param });
  };

  it('should let the very first tap on a bell be heard', async () => {
    const made = phone(), chimes = new Chimes();
    chimes.unlock();
    chimes.ring(0, 1);
    await new Promise(r => setTimeout(r));
    expect(made.length).toBeGreaterThan(0);
  });

  it('should stay silent when it is muted', async () => {
    const made = phone(), chimes = new Chimes();
    chimes.muted = true;
    chimes.unlock();
    chimes.ring(0, 1); chimes.horn(); chimes.toot('car', .5);
    await new Promise(r => setTimeout(r));
    expect(made.length).toBe(0);
  });

  it('should give a truck, a car and a bike horns of their own', async () => {
    const made = phone(), chimes = new Chimes(), count = (horn: 'truck' | 'car' | 'bike') => { const before = made.length; chimes.toot(horn, .8); return made.length - before; };
    chimes.unlock();
    await new Promise(r => setTimeout(r));
    expect([count('truck'), count('car'), count('bike')]).toEqual([3, 4, 2]);
  });

  it('should cut off a bell that is still ringing, and open again', () => {
    const { param } = phone(), chimes = new Chimes();
    chimes.unlock();
    chimes.muted = true;
    expect(param.setTargetAtTime).toHaveBeenLastCalledWith(0, 0, expect.any(Number));
    chimes.muted = false;
    expect(param.setTargetAtTime).toHaveBeenLastCalledWith(1, 0, expect.any(Number));
  });
});

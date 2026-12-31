import { describe, expect, it } from 'vitest';
import { follow, pinDistance, pinProgress, pinTop } from './pin-scroll';

describe('the recommendations gliding as the page scrolls', () => {
  it('should rest on the first and the last card for a moment, and glide in between', () => {
    expect(pinProgress(-10, 800)).toBe(0);
    expect(pinProgress(20, 800)).toBe(0);
    expect(pinProgress(400, 800)).toBeGreaterThan(.4);
    expect(pinProgress(400, 800)).toBeLessThan(.6);
    expect(pinProgress(770, 800)).toBe(1);
    expect(pinProgress(2000, 800)).toBe(1);
    expect(pinProgress(10, 0)).toBe(0);
  });

  it('should never go back while the page goes forward, nor jump', () => {
    const steps = Array.from({ length: 801 }, (_, i) => pinProgress(i, 800) * 804);
    for (let i = 1; i < steps.length; i++) {
      expect(steps[i]).toBeGreaterThanOrEqual(steps[i - 1]);
      expect(steps[i] - steps[i - 1]).toBeLessThan(2);
    }
  });

  it('should send an arrow to an exact card, and never past the first or the last', () => {
    for (const progress of [0, .25, .5, 1]) expect(pinProgress(pinDistance(progress, 800), 800)).toBeCloseTo(progress, 6);
    expect(pinDistance(1.5, 800)).toBe(pinDistance(1, 800));
    expect(pinDistance(-1, 800)).toBe(pinDistance(0, 800));
    expect(pinDistance(1, 800)).toBeLessThan(800); // still held in place, so the way back starts at once
  });

  it('should cover the same ground in the same time on a 60 Hz and a 120 Hz screen', () => {
    const after = (frames: number, ms: number) => { let at = 0; for (let i = 0; i < frames; i++) at = follow(at, 100, ms); return at; };
    expect(after(12, 1000 / 60)).toBeCloseTo(after(24, 1000 / 120), 6);
    expect(after(120, 1000 / 60)).toBeCloseTo(100, 0);
  });

  it('should hold a tall section higher on a short screen, but never under the nav', () => {
    expect(pinTop(1000, 700, 100)).toBe(96);
    expect(pinTop(760, 700, 100)).toBe(48);
    expect(pinTop(600, 700, 100)).toBe(46);
  });
});

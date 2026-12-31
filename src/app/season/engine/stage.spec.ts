import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Stage } from './stage';

describe('Stage', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('should answer a hand in the water, and stay silent for a press further down the page', () => {
    const heard = vi.fn(), scene = {
      L: { slot: {}, w: 1440, h: 900 }, horizon: 560, taps: 1, leaps: [], hatch: null, still: true, art: new Map(),
      ripple: vi.fn(), hear: heard, canoe: () => null, fishers: () => null
    } as unknown as Stage;
    const press = (y: number): boolean => Stage.prototype.splash.call(scene, 700, y);
    expect(press(720)).toBe(true);
    expect(heard).toHaveBeenCalledTimes(1);
    expect(press(2900)).toBe(false);
    expect(heard).toHaveBeenCalledTimes(1);
  });
});

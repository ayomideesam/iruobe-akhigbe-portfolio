import { describe, expect, it } from 'vitest';
import { LIT, hourAt, swell } from './hours';

describe('the hours of the lagoon', () => {
  it('should show the light of the visitor\'s own hour', () => {
    const plate = (hour: number) => { const h = hourAt(hour); return h.mix < .5 ? h.from : h.to; };
    expect([2, 7, 12.15, 17.5, 19, 23].map(plate)).toEqual(['late', 'morning', 'noon', 'gold', 'night', 'late']);
  });

  it('should never jump from one minute to the next', () => {
    const weight = (hour: number, plate: string) => { const h = hourAt(hour); return (h.from === plate ? 1 - h.mix : 0) + (h.to === plate && h.to !== h.from ? h.mix : 0); };
    for (let m = 0; m < 1440; m++) {
      const now = m / 60, then = (m + 1) / 60;
      for (const plate of Object.keys(LIT)) expect(Math.abs(weight(then, plate) - weight(now, plate)), `${plate} at ${now}`).toBeLessThan(.03);
      expect(Math.abs(hourAt(then).lamps - hourAt(now).lamps)).toBeLessThan(.06);
    }
  });

  it('should keep every lamp off by day and on by night', () => {
    for (let hour = 6.5; hour <= 18; hour += .25) expect(hourAt(hour).lamps, `at ${hour}`).toBe(0);
    for (const hour of [0, 3, 5.5, 18.75, 20, 23.9]) expect(hourAt(hour).lamps, `at ${hour}`).toBe(1);
  });

  it('should have dark words only while the picture behind them is light', () => {
    for (const hour of [6.5, 9, 13, 17, 18]) expect(hourAt(hour).bright, `at ${hour}`).toBe(true);
    for (const hour of [5, 18.5, 19, 0]) expect(hourAt(hour).bright, `at ${hour}`).toBe(false);
  });

  it('should raise the sun on the right, set it on the left, and never show it with the moon', () => {
    expect(hourAt(7).sun.x).toBeGreaterThan(.7);
    expect(hourAt(18).sun.x).toBeLessThan(.3);
    expect(hourAt(8.5).sun.y).toBeLessThan(hourAt(7).sun.y);
    expect(hourAt(18).sun.y).toBeGreaterThan(hourAt(17).sun.y);
    for (let hour = 0; hour < 24; hour += .1) { const h = hourAt(hour); expect(h.moon !== null && h.sun.power > 0, `at ${hour}`).toBe(false); }
  });

  it('should float things by a few pixels and about a degree', () => {
    for (let t = 0; t < 60; t += .3) for (const x of [0, 400, 1200]) {
      const { lift, tilt } = swell(x, t);
      expect(Math.abs(lift)).toBeLessThan(6.5);
      expect(Math.abs(tilt)).toBeLessThan(.027);
    }
  });
});

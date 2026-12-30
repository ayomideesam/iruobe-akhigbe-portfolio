import { describe, expect, it } from 'vitest';
import { moonTurn } from './moon';
import { besideWords, LIT, hourAt, swell, clockOf, dayFrom } from './hours';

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

  it('should let the sun go down beside the words, never behind them', () => {
    const words = 352, size = 37;
    for (let hour = 18.1; hour < 18.6; hour += .02) { const { sun } = hourAt(hour); expect(besideWords(sun.x * 1905, sun.low, words, size) + size * 2, `at ${hour}`).toBeLessThan(words); }
    expect(besideWords(600, 0, words, size)).toBe(600); // high up it keeps its own way
    expect(besideWords(100, 1, words, size)).toBe(100); // and where there is room already it is left alone
  });

  it('should raise the sun on the right, set it on the left, and never show it with the moon', () => {
    expect(hourAt(7).sun.x).toBeGreaterThan(.7);
    expect(hourAt(18).sun.x).toBeLessThan(.3);
    expect(hourAt(8.5).sun.y).toBeLessThan(hourAt(7).sun.y);
    expect(hourAt(18).sun.y).toBeGreaterThan(hourAt(17).sun.y);
    for (let turn = 0; turn < 360; turn += 15) for (let hour = 0; hour < 24; hour += .1) { const h = hourAt(hour, turn); expect(h.moon !== null && h.sun.power > 0, `at ${hour}`).toBe(false); }
  });

  it('should show the moon that is really up that night, not a full one every night', () => {
    const night = (day: string, clock: number) => hourAt(clock, moonTurn(new Date(`${day}T${String(Math.floor(clock)).padStart(2, '0')}:00:00+01:00`))).moon;
    expect(night('2026-12-30', 20), 'the last quarter rises about midnight').toBeNull();
    expect(night('2026-12-31', 3)!.climb).toBeGreaterThan(.4);
    expect(night('2027-01-07', 21), 'new moon').toBeNull();
    expect(night('2027-01-22', 22)!.climb).toBeGreaterThan(.6);
    expect(night('2027-01-15', 20)!.climb).toBeGreaterThan(.6);
  });

  it('should float things by a few pixels and about a degree', () => {
    for (let t = 0; t < 60; t += .3) for (const x of [0, 400, 1200]) {
      const { lift, tilt } = swell(x, t);
      expect(Math.abs(lift)).toBeLessThan(6.5);
      expect(Math.abs(tilt)).toBeLessThan(.027);
    }
  });

  it('should run a whole day forward and end at the hour it began', () => {
    for (const start of [0, 6.4, 14.8, 23.9]) {
      const at = dayFrom(start);
      let gone = 0, last = at(0);
      expect(last).toBeCloseTo(start, 5);
      for (let i = 1; i <= 720; i++) { const hour = at(i / 720), step = (hour - last + 24) % 24; expect(step).toBeLessThan(.2); gone += step; last = hour; }
      expect(gone).toBeCloseTo(24, 3);
    }
  });

  it('should give dawn and dusk most of the run, because that is when the light changes', () => {
    const at = dayFrom(13);
    let turning = 0;
    for (let i = 0; i < 1000; i++) { const h = at(i / 1000); if (h > 5 && h < 9 || h > 16.5 && h < 20.5) turning++; }
    expect(turning).toBeGreaterThan(500);
  });

  it('should tell the hour in quarters', () => {
    expect([0, 6.99, 12, 18.25, 23.99].map(clockOf)).toEqual(['12:00 AM', '6:45 AM', '12:00 PM', '6:15 PM', '11:45 PM']);
  });
});

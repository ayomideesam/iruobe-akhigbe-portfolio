import { describe, expect, it } from 'vitest';
import { CAR, DECK, PAINTS, TRAFFIC_GLSL, deckAt, trafficAt } from './traffic';

describe('the traffic', () => {
  it('should never stop, day or night', () => {
    for (let h = 0; h < 24; h += .25) { const { dense, pace } = trafficAt(h); expect(dense, `at ${h}`).toBeGreaterThan(.2); expect(pace, `at ${h}`).toBeGreaterThan(4); }
  });
  it('should be thickest and slowest at rush hour, and quick at night', () => {
    expect(trafficAt(17.5).dense).toBeGreaterThan(trafficAt(12.5).dense);
    expect(trafficAt(17.5).pace).toBeLessThan(trafficAt(12.5).pace);
    expect(trafficAt(2).pace).toBeGreaterThan(trafficAt(12.5).pace);
  });
  it('should keep to a speed a car can do in the city', () => {
    for (let h = 0; h < 24; h += .5) expect(trafficAt(h).pace * 3.6).toBeLessThanOrEqual(60);
  });
  it('should change without a jump, across midnight as well', () => {
    for (let m = 0; m < 1440; m++) expect(Math.abs(trafficAt(m / 60).pace - trafficAt((m + 1) % 1440 / 60).pace)).toBeLessThan(.12);
  });
  it('should drive on the deck, which climbs to the right', () => {
    for (let i = 1; i < DECK.length; i++) { expect(DECK[i][0]).toBeGreaterThan(DECK[i - 1][0]); expect(DECK[i][1]).toBeLessThan(DECK[i - 1][1]); }
    expect(deckAt(1604)).toBeCloseTo(575 - 10 * 4 / 66, 0);
  });
  it('should keep its lamps on the car, not out in front of it or behind', () => {
    for (const at of [CAR.head, CAR.tail]) { expect(at).toBeLessThan(CAR.half); expect(at + CAR.spot).toBeLessThan(CAR.half + .25); }
  });
  it('should paint cars in colours, with Lagos yellow among them', () => {
    expect(PAINTS.reduce((sum, [share]) => sum + share, 0)).toBeCloseTo(1, 5);
    const bright = PAINTS.filter(([, c]) => Math.max(...c) - Math.min(...c) > .25);
    expect(bright.reduce((sum, [share]) => sum + share, 0)).toBeGreaterThan(.3);
  });
  it('should light no lamp by day: every lamp waits for the dark', () => {
    expect(TRAFFIC_GLSL).toContain('c+=on*out_*(lamps.x');
    expect(TRAFFIC_GLSL).toContain('on=smoothstep(late,late+.35,uRoad.z)');
  });
});

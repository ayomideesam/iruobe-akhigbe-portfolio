import { describe, expect, it } from 'vitest';
import { DECK, deckAt, trafficAt } from './traffic';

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
});

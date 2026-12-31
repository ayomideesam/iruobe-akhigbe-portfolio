import { describe, expect, it } from 'vitest';
import { DANFO, DECK, LAMP_SPOT, PAINTS, PLACE, SHEET, Side, TRAFFIC_GLSL, VEHICLES, WAVE, deckAt, restDay, swayAt, trafficAt } from './traffic';

const both = (hour: number, rest = false): Side[] => { const { ikoyi, lekki } = trafficAt(hour, rest); return [ikoyi, lekki]; };

describe('the traffic', () => {
  it('should never stop, day or night', () => {
    for (let h = 0; h < 24; h += .25) for (const { dense, pace } of both(h)) { expect(dense, `at ${h}`).toBeGreaterThan(.08); expect(pace, `at ${h}`).toBeGreaterThan(4); }
  });
  it('should queue to Ikoyi in the morning and to Lekki in the evening', () => {
    expect(trafficAt(8).ikoyi.dense).toBeGreaterThan(trafficAt(8).lekki.dense + .2);
    expect(trafficAt(18).lekki.dense).toBeGreaterThan(trafficAt(18).ikoyi.dense + .2);
    expect(trafficAt(8).ikoyi.pace).toBeLessThan(trafficAt(12).ikoyi.pace);
    expect(trafficAt(18).lekki.pace).toBeLessThan(trafficAt(12).lekki.pace);
  });
  it('should be thin and quick in the small hours', () => {
    for (const side of [0, 1]) { expect(both(3)[side].dense).toBeLessThan(both(12)[side].dense / 3); expect(both(3)[side].pace).toBeGreaterThan(both(12)[side].pace); }
  });
  it('should not queue for work on a day off', () => {
    expect(['2027-01-01', '2026-12-25', '2027-01-02', '2027-01-03'].every(restDay)).toBe(true);
    expect(['2026-12-31', '2027-01-04'].some(restDay)).toBe(false);
    for (let h = 0; h < 24; h += .5) for (const { dense, pace } of both(h, true)) { expect(dense).toBeLessThan(.41); expect(swayAt(pace)).toBe(0); }
  });
  it('should keep to a speed a car can do in the city', () => {
    for (let h = 0; h < 24; h += .5) for (const { pace } of both(h)) expect(pace * 3.6).toBeLessThanOrEqual(60);
  });
  it('should change without a jump, across midnight as well', () => {
    for (let m = 0; m < 1440; m++) both(m / 60).forEach((side, i) => expect(Math.abs(side.pace - both((m + 1) % 1440 / 60)[i].pace)).toBeLessThan(.12));
  });
  it('should never push a car backwards in a queue, or into the one ahead', () => {
    for (let h = 0; h < 24; h += .25) for (const { pace } of both(h)) {
      expect(swayAt(pace) * WAVE.turn).toBeLessThan(pace * .9); // the slowest lane does .9 of the pace
      const place = PLACE / 2 / (1 + swayAt(pace) * WAVE.bend);
      for (const { half, name } of VEHICLES) expect(half, `${name} at ${h}`).toBeLessThan(place);
    }
  });
  it('should drive on the deck, which climbs to the right', () => {
    for (let i = 1; i < DECK.length; i++) { expect(DECK[i][0]).toBeGreaterThan(DECK[i - 1][0]); expect(DECK[i][1]).toBeLessThan(DECK[i - 1][1]); }
    expect(deckAt(1604)).toBeCloseTo(575 - 10 * 4 / 66, 0);
  });
});

describe('the vehicles', () => {
  it('should share out each road and the paints', () => {
    for (const road of ['bridge', 'shore'] as const) expect(VEHICLES.reduce((sum, v) => sum + v[road], 0)).toBeCloseTo(1, 5);
    expect(PAINTS).toHaveLength(SHEET.paints);
    expect(PAINTS.reduce((sum, share) => sum + share, 0)).toBeCloseTo(1, 5);
  });
  it('should keep danfos off the bridge, where they are not allowed', () => {
    expect(VEHICLES[DANFO.vehicle].name).toBe('minibus');
    expect(TRAFFIC_GLSL).toContain(`if(kind==${DANFO.vehicle}) return shore?${DANFO.paint}:h<.7?0:1;`);
    expect(TRAFFIC_GLSL.match(/px,false\)/g)).toHaveLength(4);
    expect(TRAFFIC_GLSL.match(/px,true\)/g)).toHaveLength(2);
  });
  it('should fit in their cell of the sheet, lamps and all', () => {
    for (const { half, head, tail, name } of VEHICLES) {
      expect(half, name).toBeLessThan(SHEET.wide / 2 - .4);
      for (const [x1, y1, x2, y2] of [head, tail]) { expect(Math.max(x1, x2), name).toBeLessThanOrEqual(half); expect(Math.min(y1, y2), name).toBeGreaterThan(.6); }
    }
    expect(LAMP_SPOT).toBeLessThan(.4);
  });
  it('should light no lamp by day: every lamp waits for the dark', () => {
    expect(TRAFFIC_GLSL).toContain('on=smoothstep(late,late+.35,dark)');
    expect(TRAFFIC_GLSL).toContain('c+=on*edge*');
  });
});

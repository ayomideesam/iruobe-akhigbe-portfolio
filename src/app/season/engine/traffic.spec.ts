import { describe, expect, it } from 'vitest';
import { BRAKE, CABLES, DANFO, DECK, LAMP_SPOT, PAINTS, Flow, LANES, PLACE, Passing, SHEET, Side, TRAFFIC_GLSL, VEHICLES, WAVE, dayPlan, deckAt, hornOf, roll, swayAt, trafficAt, vehicleAt, vehicleIn } from './traffic';

const both = (hour: number, day?: string): Side[] => { const { ikoyi, lekki } = trafficAt(hour, day ? dayPlan(day) : undefined); return [ikoyi, lekki]; };
/** Monday to Sunday of an ordinary week, a holiday, and a working day between days off. */
const [MONDAY, , WEDNESDAY, , FRIDAY, SATURDAY, SUNDAY] = Array.from({ length: 7 }, (_, i) => `2027-02-${String(i + 8).padStart(2, '0')}`);
const DAYS = [MONDAY, WEDNESDAY, FRIDAY, SATURDAY, SUNDAY, '2026-12-25', '2027-01-01', '2026-12-31', '2028-01-05'];
const worst = (day: string, side: 0 | 1, from: number, to: number) => Math.min(...Array.from({ length: (to - from) * 4 + 1 }, (_, i) => both(from + i / 4, day)[side].pace));
const queueing = (day: string, side: 0 | 1) => Array.from({ length: 96 }, (_, i) => both(i / 4, day)[side].pace).filter(pace => pace < 7.5).length / 4;

describe('the traffic', () => {
  it('should never stop, day or night', () => {
    for (const day of DAYS) for (let h = 0; h < 24; h += .25) for (const { dense, pace } of both(h, day)) { expect(dense, `at ${h}`).toBeGreaterThan(.08); expect(pace, `at ${h}`).toBeGreaterThan(4); }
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
    for (const day of ['2027-01-01', '2026-12-25', '2027-03-26', '2027-05-03', SUNDAY]) for (let h = 0; h < 24; h += .5) for (const { dense, pace } of both(h, day)) { expect(dense, day).toBeLessThan(.6); expect(swayAt(pace), day).toBe(0); }
    expect(worst(SATURDAY, 0, 0, 24)).toBeGreaterThan(8); // slow in the evening, never standing
  });
  it('should be worst on Monday morning and Friday evening', () => {
    expect(queueing(MONDAY, 0)).toBeGreaterThan(queueing(WEDNESDAY, 0));
    expect(queueing(FRIDAY, 1)).toBeGreaterThan(queueing(WEDNESDAY, 1) + 1);
    expect(worst(MONDAY, 0, 6, 10)).toBeLessThan(worst(WEDNESDAY, 0, 6, 10));
    expect(both(8, FRIDAY)).toEqual(both(8, WEDNESDAY));
    expect(both(18, MONDAY)).toEqual(both(18, WEDNESDAY));
  });
  it('should give every kind of day its own evening', () => {
    expect(new Set([WEDNESDAY, FRIDAY, SATURDAY, SUNDAY, '2026-12-25'].map(day => JSON.stringify(both(19, day)))).size).toBe(5);
    expect(both(18, SUNDAY)[0].dense).toBeGreaterThan(both(18, SUNDAY)[1].dense); // home from the beach
  });
  it('should treat the days round a holiday like the days round a weekend', () => {
    expect(both(17, '2026-12-31')).toEqual(both(17, FRIDAY)); // New Year's Eve, a Thursday
    expect(both(7, '2027-03-30')).toEqual(both(7, MONDAY)); // the Tuesday after Easter
  });
  it('should keep to a speed a car can do in the city', () => {
    for (const day of DAYS) for (let h = 0; h < 24; h += .5) for (const { pace } of both(h, day)) expect(pace * 3.6).toBeLessThanOrEqual(60);
  });
  it('should change without a jump, across midnight as well', () => {
    const week = Array.from({ length: 21 }, (_, i) => dayPlan(new Date(Date.parse('2026-12-21') + i * 864e5).toISOString().slice(0, 10)));
    const sides = (m: number) => { const { ikoyi, lekki } = trafficAt(m % 1440 / 60, week[Math.floor(m / 1440)]); return [ikoyi, lekki]; };
    let jump = 0;
    for (let m = 0; m < 20 * 1440; m++) { const now = sides(m), next = sides(m + 1); now.forEach((side, i) => jump = Math.max(jump, Math.abs(side.pace - next[i].pace), Math.abs(side.dense - next[i].dense) * 10)); }
    expect(jump).toBeLessThan(.12);
  });
  it('should never push a car backwards in a queue, or into the one ahead', () => {
    for (const day of DAYS) for (let h = 0; h < 24; h += .25) for (const { pace } of both(h, day)) {
      expect(swayAt(pace) * WAVE.turn).toBeLessThan(pace * .9); // the slowest lane does .9 of the pace
      const place = PLACE / 2 / (1 + swayAt(pace) * WAVE.bend);
      for (const { half, name } of VEHICLES) expect(half, `${name} at ${h}`).toBeLessThan(place);
    }
  });
  it('should show a foot on the brake by day as well, weaker than at night, and only from behind', () => {
    expect(BRAKE.day).toBeGreaterThan(.5);
    expect(BRAKE.day).toBeLessThan(BRAKE.night / 2);
    expect(TRAFFIC_GLSL).toMatch(/slows=go<0\.&&sway/); // those who come towards us show their headlamps
    expect(TRAFFIC_GLSL).toContain('if(max(on,slows)>0.)'); // not only when the lamps are on
    expect(TRAFFIC_GLSL).toMatch(/\*slows\*edge\*\(1\.-on\)/); // and it hands over to the night one as they come on
    expect(swayAt(trafficAt(8).ikoyi.pace)).toBeGreaterThan(6); // the morning queue brakes in full
    expect(swayAt(trafficAt(12).ikoyi.pace)).toBe(0); // no queue at noon, nobody brakes
  });
  it('should carry each cable down to the road on its own side of the tower', () => {
    for (const [x, lean] of CABLES) { expect(Math.sign(lean)).toBe(x < 1722 ? 1 : -1); expect(x).toBeGreaterThan(DECK[0][0]); }
    for (let i = 1; i < CABLES.length; i++) expect(CABLES[i][0] - CABLES[i - 1][0]).toBeGreaterThan(20); // or two would share a foot
  });
  it('should drive on the deck, which climbs to the right', () => {
    for (let i = 1; i < DECK.length; i++) { expect(DECK[i][0]).toBeGreaterThan(DECK[i - 1][0]); expect(DECK[i][1]).toBeLessThan(DECK[i - 1][1]); }
    expect(deckAt(1604)).toBeCloseTo(575 - 10 * 4 / 66, 0);
  });
});

describe('pointing at the traffic', () => {
  const rush: Flow = { ikoyi: 812.4, lekki: 655.1, full: [.42, .97], sway: [0, swayAt(4.5)], time: 41.3 };
  const road = (flow: Flow): Passing[] => LANES.flatMap(({ seed }) => Array.from({ length: 700 }, (_, i) => vehicleIn(seed, i - 350, flow)).filter(v => v !== null));

  it('should find the vehicle that is drawn there, and nobody above the roofs or below the road', () => {
    const cars = road(rush);
    expect(cars.length).toBeGreaterThan(40);
    for (const car of cars) {
      const found = vehicleAt(car.x, (car.top + car.base) / 2, rush);
      expect(found).not.toBeNull();
      if (found) expect(Math.abs(found.x - car.x)).toBeLessThanOrEqual(found.half); // itself, or whoever is in front of it
      expect(vehicleAt(car.x, car.top - 40, rush)).toBeNull();
      expect(vehicleAt(car.x, car.base + 25, rush)).toBeNull();
    }
  });
  it('should keep the same vehicle under its number while it drives on', () => {
    for (const car of road(rush)) {
      const later = vehicleIn(car.seed, car.id, { ...rush, ikoyi: rush.ikoyi + .5, lekki: rush.lekki + .5, time: rush.time + .1 });
      if (later) { expect(later.vehicle).toBe(car.vehicle); expect(Math.abs(later.x - car.x)).toBeLessThan(6); }
    }
  });
  it('should find more of them in the rush than at 3 AM, and danfos only along the shore', () => {
    expect(road(rush).length).toBeGreaterThan(road({ ...rush, full: [.09, .09], sway: [0, 0] }).length * 3);
    const danfos = Array.from({ length: 40 }, (_, i) => road({ ...rush, ikoyi: i * 211, lekki: i * 173 })).flat().filter(v => v.danfo);
    expect(danfos.length).toBeGreaterThan(20);
    expect(danfos.every(v => v.x < 1196 && hornOf(v) === 'Obalende! CMS!')).toBe(true);
  });
  it('should throw fair dice', () => {
    const throws = Array.from({ length: 3904 }, (_, i) => roll(i - 2000, 42));
    for (let tenth = 0; tenth < 10; tenth++) { const share = throws.filter(v => Math.floor(v * 10) === tenth).length / 3904; expect(share).toBeGreaterThan(.07); expect(share).toBeLessThan(.13); }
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

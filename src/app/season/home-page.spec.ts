import { describe, expect, it } from 'vitest';
import { CLOCK_IN, MIDNIGHT, POSE, Perch, alarmSays, crossesMidnight, handsAt, leapBeats, leapTo, moonAt, nightAt, sayingsFor, skyAtHour, timeOf } from './home-night';

describe('festive Home page', () => {
  it('should tell the real time, in words and on the dial', () => {
    const evening = new Date(2026, 11, 29, 18, 49), noon = new Date(2026, 11, 29, 12, 0);
    expect(timeOf(evening)).toMatch(/^6:49\sPM$/);
    expect(alarmSays(evening)).toMatch(/^It’s 6:49\sPM\. /);
    expect(handsAt(evening)).toEqual({ hour: 204.5, minute: 294 });
    expect(handsAt(noon)).toEqual({ hour: 0, minute: 0 });
  });

  it('should not promise an answer while it is night in Lagos', () => {
    expect(alarmSays(new Date('2026-12-30T10:00:00+01:00'))).toContain('A good time to get in touch.');
    expect(alarmSays(new Date('2026-12-30T03:00:00+01:00'))).toContain('first in line in the morning');
  });

  it('should strike midnight on the way down only', () => {
    expect(crossesMidnight(.3, .5)).toBe(true);
    expect(crossesMidnight(.5, .3)).toBe(false);
    expect(crossesMidnight(.5, .6)).toBe(false);
  });

  it('should bring the moon up, over and down again', () => {
    const [rise, top, set] = [0, .5, 1].map(moonAt);
    expect(top).toBeLessThan(rise);
    expect(top).toBeLessThan(set);
    expect(moonAt(-1)).toBe(rise);
  });

  it('should be day before the first project and after the last panel, and never leave the range between', () => {
    expect(nightAt(900, 5000, 700)).toBeLessThan(0);
    expect(nightAt(-2000, 2000, 700)).toBeGreaterThan(0);
    expect(nightAt(-4000, 100, 700)).toBeGreaterThanOrEqual(1);
  });

  it('should never let the cat land on the window that is closing', () => {
    let at: Perch = { slot: 0, facing: 1 };
    const visited = [0];
    for (let i = 0; i < 6; i++) {
      const next = leapTo(at, 3);
      expect(next.slot - at.slot).toBe(at.facing); // the neighbour on the side it lies on
      visited.push((at = next).slot);
    }
    expect(visited).toEqual([0, 1, 2, 1, 0, 1, 2]);
    expect(leapTo({ slot: 0, facing: 1 }, 1)).toEqual({ slot: 0, facing: -1 }); // one window in the row: it comes down on the new one
  });

  it('should turn the cat round when the screen changed and there is no window on the side it faces', () => {
    expect(leapTo({ slot: 0, facing: -1 }, 3).slot).toBe(1); // a phone turned on its side: one column became three
    expect(leapTo({ slot: 1, facing: 1 }, 2).slot).toBe(0); // three columns became two
  });

  it('should get the cat to its feet before it jumps, and lie it down only where it stops', () => {
    for (const [leap, run] of [[280, 420], [-280, -420], [-110, 0]]) {
      const beats = leapBeats(leap, run), up = beats.findIndex(b => b.y > 0);
      expect(beats.slice(0, up).map(b => b.pose)).toEqual([POSE.lie, POSE.stand, POSE.crouch]);
      expect(beats.filter(b => b.y > 0).every(b => b.pose !== POSE.lie)).toBe(true);
      expect(beats.at(-1)).toMatchObject({ pose: POSE.lie, x: leap + run, y: 0 });
      expect(beats.slice(0, up).reduce((ms, b) => ms + b.ms, 0)).toBeLessThan(320); // the window is gone by then
    }
  });

  it('should have something to say on every day of the season, and nothing after it', () => {
    for (const day of ['2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03', '2027-01-04']) {
      const say = sayingsFor(day)!;
      expect(say.midnight, day).toBeTruthy();
      expect(say.morning, day).toBeTruthy();
    }
    expect(sayingsFor('2027-01-04')!.midnight).not.toMatch(/christmas|new year/i);
    expect(sayingsFor('2027-01-05')).toBeNull();
    expect([sayingsFor('2027-01-04')!.midnight, sayingsFor('2028-01-04')!.midnight]).toEqual(['It’s Monday.', 'It’s Tuesday.']);
    expect(CLOCK_IN).toBeGreaterThan(MIDNIGHT);
  });
});

describe('skyAtHour()', () => {
  it('should keep the sun low and dim at six and lift it hour by hour until two', () => {
    const hours = [6, 7, 8, 9, 10, 11, 12, 13, 14].map(h => skyAtHour(h, 0).light);
    expect(hours[0]).toBeLessThan(.1);
    for (let i = 1; i < hours.length; i++) expect(hours[i]).toBeGreaterThan(hours[i - 1]);
  });

  it('should bring the sun down from half past four and under the sea by seven', () => {
    const down = [14, 16.5, 17, 17.5, 18, 18.5, 19].map(h => skyAtHour(h, 0).sun.alt);
    for (let i = 1; i < down.length; i++) expect(down[i]).toBeLessThan(down[i - 1]);
    expect(down[4]).toBeGreaterThan(0);
    expect(down[6]).toBeLessThan(-4);
  });

  it('should let the moon take the path of the sun, later by its phase', () => {
    const moon = (hour: number, turn: number) => skyAtHour(hour, turn);
    expect(moon(20, 270).moonUp).toBe(false); // the last quarter rises about midnight
    expect(moon(3, 270).moonUp).toBe(true);
    expect(moon(20, 180).moonUp).toBe(true);
    expect(moon(20, 180).moon.x).toBeLessThan(moon(4, 180).moon.x);
    expect(moon(20, 0).moonUp).toBe(false);
    expect(moon(13, 270).moonUp).toBe(false); // by day the sun has the sky to itself
  });

  it('should have no jump anywhere in the 24 hours, midnight included', () => {
    for (let m = 0; m < 1440; m++) {
      const a = skyAtHour(m / 60, 180), b = skyAtHour((m + 1) % 1440 / 60, 180);
      expect(Math.abs(a.moon.alt - b.moon.alt), `moon at minute ${m}`).toBeLessThan(.4);
      if (m < 1439) expect(Math.abs(a.sun.alt - b.sun.alt), `sun at minute ${m}`).toBeLessThan(.4);
    }
  });

  it('should name what the visitor is about to see', () => {
    expect([6, 12, 17, 21, 3].map(h => skyAtHour(h, 180).name)).toEqual(['sunrise', 'daylight', 'sunset', 'moonlight', 'moonlight']);
    expect(skyAtHour(21, 270).name).toBe('starlight');
  });
});

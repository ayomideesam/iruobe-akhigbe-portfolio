import { artFor, dayTag, fitPainting, sceneryOf } from './art';
import { hourAt } from './hours';

describe('sceneryOf()', () => {
  it('should have a scene for every festive day, and the lagoon the rest of the year', () => {
    expect(sceneryOf('2027-11-30').piece).toBe('none');
    expect(['2026-12-29', '2026-12-31', '2027-01-01', '2027-01-04', '2027-01-05', '2028-06-01'].map(d => sceneryOf(d).piece)).toEqual(['tree', 'clock', 'year', 'mug', 'none', 'none']);
  });
  it('should take the campaign down before the vote', () => {
    expect(sceneryOf('2027-01-14')?.campaign).toBe(true);
    expect(sceneryOf('2027-01-15')?.campaign).toBe(false);
  });
  it('should count the days on the tag of the mug', () => {
    expect(sceneryOf('2027-01-04')?.tag).toEqual(['DAY 4', 'OF 2027']);
    expect([dayTag('2027-01-01'), dayTag('2027-02-01'), dayTag('2028-12-31')]).toEqual([['DAY 1', 'OF 2027'], ['DAY 32', 'OF 2027'], ['DAY 366', 'OF 2028']]);
  });
});

describe('artFor()', () => {
  const day = sceneryOf('2026-12-30');
  it('should ask only for the light of that hour', () => {
    expect(artFor(day, hourAt(13), true)).toEqual(['bells', 'garland', 'noon', 'skyline', 'cars', 'float', 'tree-day', 'raft-day', 'buoy', 'flag']);
    expect(artFor(day, hourAt(23), true)).toContain('late');
    expect(artFor(day, hourAt(23), true)).not.toContain('tree-day');
  });
  it('should hang only the bells on the other pages', () => { expect(artFor(day, hourAt(13), false)).toEqual(['bells', 'garland']); });
  it('should leave the festive pictures out once the season is over', () => { expect(artFor(sceneryOf('2027-02-01'), hourAt(13), true)).toEqual(['noon', 'skyline', 'cars', 'buoy-plain']); });
  it('should keep the buoys for good, without a poster once the campaign is over', () => {
    for (const day of ['2027-01-15', '2027-01-17', '2027-08-01', '2029-03-03']) {
      const list = artFor(sceneryOf(day), hourAt(13), true);
      expect(list, day).toContain('buoy-plain');
      expect(list, day).not.toContain('buoy');
      expect(list, day).not.toContain('flag');
    }
    expect(artFor(sceneryOf('2027-01-14'), hourAt(13), true)).not.toContain('buoy-plain');
  });
});

describe('fitPainting()', () => {
  it.each([[320, 380], [390, 560], [673, 600], [1440, 578], [2560, 900]])('should cover a screen %i wide from edge to edge', (w, horizon) => {
    for (const beside of [true, false]) {
      const [x, , k] = fitPainting(w, horizon, w * .7, beside, { w: 1920, h: 1080 });
      expect(x).toBeLessThanOrEqual(-7); expect(x + 1920 * k).toBeGreaterThanOrEqual(w);
    }
  });
});

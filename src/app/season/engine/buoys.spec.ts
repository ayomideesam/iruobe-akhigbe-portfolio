import { BUOY_SHAPE, buoyPlaces, Water } from './buoys';

const laptop: Water = { w: 1440, horizon: 690, near: 780, tree: 756, words: 720, margin: 0, left: 910, right: 1230 };

describe('buoyPlaces', () => {
  it('should float a near and a far buoy clear of the words, the tree and the bus', () => {
    const [far, near] = buoyPlaces(laptop), half = (b: { h: number }) => b.h * BUOY_SHAPE / 2;
    expect(far.x - half(far)).toBeGreaterThan(laptop.words as number);
    expect(far.x + half(far)).toBeLessThan(laptop.left);
    expect(near.x - half(near)).toBeGreaterThan(laptop.right);
    expect(near.x + half(near)).toBeLessThan(laptop.w);
  });

  it('should shrink the far buoy as much as it is nearer the horizon', () => {
    const [far, near] = buoyPlaces(laptop);
    expect(far.h / near.h).toBeCloseTo((far.line - laptop.horizon) / (near.line - laptop.horizon));
  });

  it('should bring the near buoy before the tree when the parked bus fills the right side', () => {
    const list = buoyPlaces({ ...laptop, right: 1393 });
    expect(list.length).toBe(1);
    expect(list[0].h).toBeCloseTo(180 * 66 / 90);
    expect(list[0].x).toBe((720 + 910) / 2);
    expect(list[0].line).toBe(laptop.tree);
  });

  it('should lie past the beach where a canoe is carried down to the water, still before the words', () => {
    for (const [margin, shore] of [[148, 86], [230, 95], [340, 110]]) {
      const [out] = buoyPlaces({ ...laptop, margin, shore }), half = out.h * BUOY_SHAPE / 2;
      expect(out.x - half).toBeGreaterThan(shore);
      expect(out.x + half).toBeLessThan(margin);
    }
  });

  it('should put a buoy in the open water left of the words when it fits there', () => {
    for (const margin of [62, 99, 340]) {
      const [out] = buoyPlaces({ ...laptop, margin, right: 1393 }), half = out.h * BUOY_SHAPE / 2;
      expect(out.x - half).toBeGreaterThan(0);
      expect(out.x + half).toBeLessThan(margin);
      expect(out.h / 180).toBeCloseTo((out.line - laptop.horizon) / (laptop.near - laptop.horizon));
      expect(out.h).toBeLessThanOrEqual(99.1);
    }
  });

  it('should keep every buoy beside the words out of the water the bus sails through', () => {
    for (const w of [1100, 1280, 1440, 1920, 2560]) for (const margin of [0, 62, 340]) for (const right of [w * .7, w * .85, w - 40]) {
      for (const b of buoyPlaces({ ...laptop, w, margin, right })) expect(b.line).toBeLessThanOrEqual(laptop.tree);
    }
  });

  it('should leave a buoy out where there is no free water for it', () => {
    expect(buoyPlaces({ ...laptop, words: 890, right: 1400 })).toEqual([]);
  });

  it('should keep the one buoy of a phone whole on the screen', () => {
    for (const w of [320, 344, 390, 430, 673]) {
      const list = buoyPlaces({ w, horizon: 700, near: 740, tree: 726, words: null, margin: 0, left: w * .1, right: w });
      expect(list.length).toBe(1);
      expect(list[0].line).toBe(726); // behind the bus that sails past
      expect(list[0].x - list[0].h * BUOY_SHAPE / 2).toBeGreaterThanOrEqual(4);
    }
  });
});

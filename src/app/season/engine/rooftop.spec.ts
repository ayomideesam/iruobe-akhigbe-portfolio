import { describe, expect, it } from 'vitest';
import { DECK, PADS, Phase, Visit, headingAt, landingHour, passenger, plan, poseAt, turnOf, visitOver } from './rooftop';

const visit = (i: number): Visit => ({ pad: PADS[i], at: 0, far: 480, away: 600 });
const run = (v: Visit, step = 1 / 60) => Array.from({ length: Math.ceil(plan(v).leave / step) }, (_, i) => ({ t: i * step, ...poseAt(v, i * step) }));

describe('helicopters on the roofs', () => {
  it('should land in four parts of the day and never after dark', () => {
    expect([8, 11.5, 15, 17].every(landingHour)).toBe(true);
    expect([0, 5, 7, 10, 13, 16, 18, 18.7, 21, 23.9].some(landingHour)).toBe(false);
  });
  it('should take turns, also when only one of the roofs can be seen', () => {
    expect([0, 1, 2].map(n => turnOf(n, PADS))).toEqual([PADS[0], PADS[1], PADS[0]]);
    const one = [0, 1, 2].map(n => turnOf(n, [PADS[1]])!);
    expect(one.map(p => p.from)).toEqual([1, -1, 1]);
    expect(one.map(p => p.waits)).toEqual([10, 20, 10]);
    expect(one.every(p => p.x === PADS[1].x && p.y === PADS[1].y)).toBe(true);
    expect(turnOf(0, [])).toBeNull();
  });
  it('should come in from one side, stand for as long as asked, and leave by the other', () => {
    for (const [i, side, waits] of [[0, 1, 10], [1, -1, 20]] as const) {
      const poses = run(visit(i)), ground = poses.filter(p => p.phase === 'ground');
      expect(Math.sign(poses[0].x)).toBe(side);
      expect(Math.sign(poses[poses.length - 1].x)).toBe(-side);
      expect(ground.length / 60).toBeCloseTo(waits, 1);
      expect(ground.every(p => p.x === 0 && p.y === 0)).toBe(true);
      expect(visitOver(visit(i), plan(visit(i)).leave + .1)).toBe(true);
    }
  });
  it('should go through its parts in order', () => {
    const order: Phase[] = [];
    for (const { phase } of run(visit(1))) if (order[order.length - 1] !== phase) order.push(phase);
    expect(order).toEqual(['approach', 'hover', 'settle', 'ground', 'lift', 'leave']);
  });
  it('should fly without a jump, and never faster than such a machine can', () => {
    for (const i of [0, 1]) {
      const poses = run(visit(i));
      poses.slice(1).forEach((p, n) => {
        const was = poses[n];
        expect(Math.hypot(p.x - was.x, p.y - was.y) * 60).toBeLessThan(75);
        expect(Math.abs(p.pitch - was.pitch)).toBeLessThan(.012);
        expect(Math.abs(p.yaw - was.yaw)).toBeLessThan(.01);
        expect(Math.abs(p.y - was.y)).toBeLessThan(.25);
      });
    }
  });
  it('should stand with its nose into the wind, which blows to the right', () => {
    for (const i of [0, 1]) expect(run(visit(i)).filter(p => p.phase === 'settle' || p.phase === 'ground').every(p => p.yaw === 1)).toBe(true);
  });
  it('should fly nose first, and turn above the roof if it came with the wind', () => {
    const [near, far] = [0, 1].map(i => run(visit(i)));
    expect(near.every(p => p.yaw === 1)).toBe(true);
    expect(far.filter(p => p.phase === 'approach' || p.phase === 'leave').every(p => p.yaw === 0)).toBe(true);
    expect(far.filter(p => p.yaw > .02 && p.yaw < .98).every(p => Math.abs(p.x) < 1 && p.y > 2)).toBe(true);
  });
  it('should have its wheels down on the deck and the blades turning all the time', () => {
    for (const p of run(visit(0))) {
      if (p.y < 6) expect(p.gear).toBe(1);
      expect(p.rotor).toBeGreaterThanOrEqual(.6);
    }
    expect(Math.min(...run(visit(0)).map(p => p.rotor))).toBeLessThan(.65);
    expect(run(visit(0)).filter(p => p.y > .01).every(p => p.rotor > .99)).toBe(true);
  });
  it('should lift its nose to slow down and lower it to leave', () => {
    const poses = run(visit(0));
    expect(poses.filter(p => p.phase === 'approach').every(p => p.pitch > .05)).toBe(true);
    expect(Math.min(...poses.filter(p => p.phase === 'leave').map(p => p.pitch))).toBeLessThan(-.1);
  });
  it('should blow hardest on the deck while it is close to it', () => {
    const poses = run(visit(0)), top = (phase: Phase) => Math.max(...poses.filter(p => p.phase === phase).map(p => p.wash));
    expect(poses[0].wash).toBeLessThan(.01);
    expect(top('settle')).toBeGreaterThan(.9);
    expect(poses[poses.length - 1].wash).toBeLessThan(.01);
  });
  it('should fetch one passenger and bring another, both on the deck, at the nose, and clear before it leaves', () => {
    for (const i of [0, 1]) {
      const v = visit(i), end = plan(v), seen = run(v).map(({ t }) => ({ t, who: passenger(v, t) })).filter(s => s.who);
      expect(seen.length).toBeGreaterThan(200);
      for (const { t, who } of seen) {
        expect(who!.x).toBeGreaterThanOrEqual(-DECK.half);
        expect(who!.x).toBeLessThan(0);
        expect(t).toBeGreaterThan(end.settle);
        expect(t).toBeLessThan(end.ground - 1);
      }
    }
  });
  it('should show every heading from nineteen pictures and their mirror images', () => {
    expect(headingAt(0, 1)).toMatchObject({ cell: 0, mirrored: false, way: 1 });
    expect(headingAt(.5, 1).cell).toBe(18);
    expect(headingAt(1, 1)).toMatchObject({ cell: 0, mirrored: true, way: -1 });
    expect([1, .6, .3, 0].map(g => headingAt(1, g).cell)).toEqual([0, 19, 20, 21]);
    for (let k = 0; k <= 1; k += .01) expect(headingAt(k, 1).cell).toBeLessThanOrEqual(18);
  });
});

import { describe, expect, it } from 'vitest';
import { exchange, saying } from './talk';

describe('exchange()', () => {
  it('should not repeat itself the next time they meet', () => {
    for (const first of ['canoe', 'fishers'] as const) for (let n = 0; n < 8; n++) expect(exchange(first, n, 10)).not.toEqual(exchange(first, n + 1, 10));
  });
  it('should greet by the clock', () => {
    expect(exchange('fishers', 3, 9)[0]).toBe('Good morning ma! Good morning sir!');
    expect(exchange('fishers', 3, 13)[0]).toBe('Good afternoon ma! Good afternoon sir!');
    expect(exchange('canoe', 3, 17)[0]).toBe('Good evening o!');
  });
});

describe('saying()', () => {
  it('should have other words the next time', () => { expect(saying('catch', 0)).not.toBe(saying('catch', 1)); expect(saying('full', 5)).toBe('E don full!'); });
});

import { describe, expect, it } from 'vitest';
import { lettersShown } from './presence';

describe('the drifting letters', () => {
  it('should stay away from the hero from the first frame, while its scene is still loading', () => {
    expect(lettersShown({ home: true, scene: true, scrolled: 0 })).toBe(0);
  });
  it('should take over as the hero scrolls away', () => {
    expect(lettersShown({ home: true, scene: true, scrolled: .8 })).toBeGreaterThan(.5);
    expect(lettersShown({ home: true, scene: true, scrolled: 1.2 })).toBe(1);
  });
  it('should be there on the other pages, and on Home when no scene is coming', () => {
    expect(lettersShown({ home: false, scene: true, scrolled: 0 })).toBe(1);
    expect(lettersShown({ home: true, scene: false, scrolled: 0 })).toBe(1);
  });
});

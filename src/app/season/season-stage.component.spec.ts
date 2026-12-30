import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NEW_YEAR, SeasonService } from '../core/services/season.service';
import { AULD_LANG_SYNE, JINGLE_BELLS } from './engine/chimes';
import { LETTERS } from './engine/stage';
import { SeasonStageComponent, boxed, countdown } from './season-stage.component';

describe('SeasonStageComponent', () => {
  afterEach(() => vi.restoreAllMocks());

  it('should count down to midnight in Lagos and stop at zero', () => {
    expect(countdown(NEW_YEAR - 1000)).toBe('000001');
    expect(countdown(NEW_YEAR - (3 * 3600 + 25 * 60 + 9) * 1000)).toBe('032509');
    expect(countdown(NEW_YEAR + 5000)).toBe('000000');
  });

  it('should leave the everyday hero in place when WebGL2 is missing', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const season = TestBed.inject(SeasonService);
    const fixture = TestBed.createComponent(SeasonStageComponent);
    fixture.detectChanges();
    season.plays.set(1);
    season.tunes.set(1);
    expect(() => fixture.detectChanges()).not.toThrow();
    expect(season.sceneReady()).toBe(false);
    expect(season.tunePlaying()).toBe(false);
    fixture.destroy();
  });

  it('should know the buttons on a phone, where the wrappers around them have no box', () => {
    const hero = document.createElement('div');
    hero.innerHTML = '<h1></h1><div class="row"><a></a><button></button></div>';
    expect(boxed(hero)).toEqual([hero]);
    for (const el of [hero, hero.querySelector<HTMLElement>('.row')!]) el.style.display = 'contents';
    document.body.append(hero);
    expect(boxed(hero).map(e => e.tagName)).toEqual(['H1', 'A', 'BUTTON']);
    hero.remove();
  });

  it('should spell the owner\'s name and only use bells that exist', () => {
    expect(LETTERS).toBe('AKHIGBEIRUOBE');
    for (const [bell, beats] of [...JINGLE_BELLS, ...AULD_LANG_SYNE]) {
      expect(LETTERS[bell]).toBeDefined();
      expect(beats).toBeGreaterThan(0);
    }
  });
});

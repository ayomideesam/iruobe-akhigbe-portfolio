import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SeasonService } from '../core/services/season.service';
import { SeasonSoundComponent } from './season-sound.component';

describe('SeasonSoundComponent', () => {
  const at = (iso: string): { f: ComponentFixture<SeasonSoundComponent>; host: HTMLElement; button: HTMLButtonElement; season: SeasonService } => {
    vi.setSystemTime(new Date(iso));
    const f = TestBed.createComponent(SeasonSoundComponent), host = f.nativeElement as HTMLElement;
    f.detectChanges();
    return { f, host, button: host.querySelector('button') as HTMLButtonElement, season: TestBed.inject(SeasonService) };
  };

  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); localStorage.removeItem('iru-season-muted'); });

  it('should silence everything, remember it, and say so to assistive technology', () => {
    const { f, button, season } = at('2026-12-31T13:00:00+01:00');
    button.click();
    f.detectChanges();
    expect(season.muted()).toBe(true);
    expect(localStorage.getItem('iru-season-muted')).toBe('true');
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(button.textContent).toContain('Sounds are off');
    button.click();
    expect(season.muted()).toBe(false);
  });

  it('should be there all down the page in the season, and only beside the water after it', () => {
    const during = at('2026-12-31T13:00:00+01:00');
    expect(during.host.classList).not.toContain('on'); // nothing can sound yet
    during.season.sceneReady.set(true);
    during.season.sceneInView.set(false);
    during.f.detectChanges();
    expect(during.host.classList).toContain('on');
    TestBed.resetTestingModule();

    const after = at('2027-02-01T13:00:00+01:00');
    after.season.sceneReady.set(true);
    after.season.sceneInView.set(true);
    after.f.detectChanges();
    expect(after.host.classList).toContain('on');
    after.season.sceneInView.set(false);
    after.f.detectChanges();
    expect(after.host.classList).not.toContain('on');
  });

  it('should say what it is for the first time something is heard, and then leave it', () => {
    const { f, host, season } = at('2026-12-31T13:00:00+01:00');
    season.sceneReady.set(true);
    f.detectChanges();
    expect(host.classList).not.toContain('telling');
    season.heard.set(true);
    f.detectChanges();
    expect(host.classList).toContain('telling');
    vi.advanceTimersByTime(5001);
    f.detectChanges();
    expect(host.classList).not.toContain('telling');
  });
});

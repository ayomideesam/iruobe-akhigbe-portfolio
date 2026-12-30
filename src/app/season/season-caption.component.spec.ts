import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SeasonService } from '../core/services/season.service';
import { GREETINGS, SeasonCaptionComponent } from './season-caption.component';

describe('SeasonCaptionComponent', () => {
  const at = async (iso: string): Promise<ComponentFixture<SeasonCaptionComponent>> => {
    vi.setSystemTime(new Date(iso));
    const fixture = TestBed.createComponent(SeasonCaptionComponent);
    fixture.detectChanges();
    return fixture;
  };
  const text = (f: ComponentFixture<unknown>, selector: string) => (f.nativeElement as HTMLElement).querySelector(selector)?.textContent?.trim();
  const press = (f: ComponentFixture<unknown>, selector: string) => {
    (f.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(selector)?.click();
    f.detectChanges();
  };

  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); localStorage.removeItem('iru-season-muted'); });

  it('should greet in the next language on every press on 1 January', async () => {
    const f = await at('2027-01-01T10:00:00+01:00');
    for (const greeting of [...GREETINGS, GREETINGS[0]]) {
      expect(text(f, '.title')).toBe(greeting.text);
      expect((f.nativeElement as HTMLElement).querySelector('.title')?.getAttribute('lang')).toBe(greeting.lang);
      press(f, '.act');
    }
  });

  it('should keep its title and ask the scene to play on other days', async () => {
    const f = await at('2027-01-04T08:00:00+01:00');
    press(f, '.act');
    expect(text(f, '.title')).toBe('Work resumes today.');
    expect(TestBed.inject(SeasonService).plays()).toBe(1);
  });

  it('should speak of the lagoon after the season, and only once there is water to tap', async () => {
    const f = await at('2027-01-05T08:00:00+01:00'), host = f.nativeElement as HTMLElement;
    expect(text(f, '.title')).toBe('The Lagos lagoon, on your time');
    expect([...host.querySelectorAll('button')].map(b => b.getAttribute('aria-label') ?? b.textContent?.trim())).toEqual(['Run the day', 'Mute the sounds']);
    expect(host.classList).toContain('waiting');
    TestBed.inject(SeasonService).sceneReady.set(true);
    f.detectChanges();
    expect(host.classList).not.toContain('waiting');
  });

  it('should show the running hour on the day button and offer to stop it', async () => {
    const f = await at('2026-12-30T08:00:00+01:00'), season = TestBed.inject(SeasonService);
    press(f, '.day');
    expect(season.days()).toBe(1);
    season.dayRunning.set(true);
    season.dayLabel.set('6:15 PM');
    f.detectChanges();
    expect(text(f, '.day')).toBe('6:15 PM');
    expect((f.nativeElement as HTMLElement).querySelector('.day')?.getAttribute('aria-label')).toBe('Stop the day');
  });

  it('should offer to stop the bells while a tune plays', async () => {
    const f = await at('2026-12-30T08:00:00+01:00');
    press(f, '.controls button:nth-child(2)');
    expect(TestBed.inject(SeasonService).tunes()).toBe(1);
    TestBed.inject(SeasonService).tunePlaying.set(true);
    f.detectChanges();
    expect(text(f, '.controls button:nth-child(2)')).toBe('Stop the bells');
  });

  it('should expose the mute state to assistive technology', async () => {
    const f = await at('2026-12-30T08:00:00+01:00');
    press(f, '.mute');
    expect((f.nativeElement as HTMLElement).querySelector('.mute')?.getAttribute('aria-pressed')).toBe('true');
  });

  it('should offer the controls only while there is a scene to play with', async () => {
    const f = await at('2026-12-30T08:00:00+01:00');
    const controls = (f.nativeElement as HTMLElement).querySelector('.controls') as HTMLElement;
    expect(getComputedStyle(controls).visibility).toBe('hidden');
    TestBed.inject(SeasonService).sceneReady.set(true);
    f.detectChanges();
    expect(getComputedStyle(controls).visibility).toBe('visible');
  });

  it('should put the bells and the tree away once the season is over', async () => {
    const f = await at('2027-01-05T00:00:00+01:00');
    expect((f.nativeElement as HTMLElement).querySelector('.controls')).toBeNull();
  });

  it('should still silence the water after the season', async () => {
    const f = await at('2027-02-01T10:00:00+01:00'), season = TestBed.inject(SeasonService);
    press(f, '.mute');
    expect(season.muted()).toBe(true);
    press(f, '.mute');
    expect(season.muted()).toBe(false);
  });
});

import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SeasonService } from '../core/services/season.service';
import { SeasonTrainComponent } from './season-train.component';
import { SteamLoop } from './engine/steam-loop';

describe('SeasonTrainComponent', () => {
  let leave: () => void;
  beforeEach(() => {
    vi.stubGlobal('IntersectionObserver', class { constructor(cb: (e: { isIntersecting: boolean }[]) => void) { leave = () => cb([{ isIntersecting: false }]); } observe() {} disconnect() {} });
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
    vi.spyOn(SteamLoop.prototype, 'start').mockResolvedValue(undefined);
    vi.spyOn(SteamLoop.prototype, 'stop').mockReturnValue(undefined);
  });
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); document.body.innerHTML = ''; localStorage.clear(); });

  function cord() {
    const section = document.createElement('section');
    section.className = 'companies-section';
    section.innerHTML = '<div class="logos-container"></div>';
    document.body.append(section);
    const fixture = TestBed.createComponent(SeasonTrainComponent);
    section.append(fixture.nativeElement);
    fixture.componentRef.setInput('kind', 'whistle');
    fixture.detectChanges();
    const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    return { fixture, button, press: () => { button.click(); fixture.detectChanges(); }, on: () => button.getAttribute('aria-pressed') };
  }

  it('should keep the train sounding after the whistle until the cord is pulled again', () => {
    const { press, on } = cord();
    expect(on()).toBe('false');
    press();
    expect(SteamLoop.prototype.start).toHaveBeenCalledOnce();
    expect(on()).toBe('true');
    press();
    expect(on()).toBe('false');
  });

  it('should fall silent when the train is scrolled out of sight', () => {
    const { fixture, press, on } = cord();
    press();
    vi.mocked(SteamLoop.prototype.stop).mockClear();
    leave(); fixture.detectChanges();
    expect(SteamLoop.prototype.stop).toHaveBeenCalled();
    expect(on()).toBe('false');
  });

  it('should fall silent when the visitor turns the sound off, and stay silent', () => {
    const { fixture, press, on } = cord();
    press();
    TestBed.inject(SeasonService).toggleMute();
    fixture.detectChanges();
    expect(on()).toBe('false');
    vi.mocked(SteamLoop.prototype.start).mockClear();
    press();
    expect(SteamLoop.prototype.start).not.toHaveBeenCalled();
  });
});

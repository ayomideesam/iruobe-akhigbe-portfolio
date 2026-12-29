import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { JaraComponent } from './jara.component';

describe('JaraComponent', () => {
  let play: ReturnType<typeof vi.spyOn>, pause: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
    pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockReturnValue(undefined);
  });
  afterEach(() => vi.restoreAllMocks());

  function open() {
    const fixture = TestBed.createComponent(JaraComponent), host: HTMLElement = fixture.nativeElement;
    fixture.detectChanges();
    const press = (selector: string, at = 0) => { host.querySelectorAll<HTMLElement>(selector)[at].click(); fixture.detectChanges(); };
    const drag = (to: string) => { const line = host.querySelector<HTMLInputElement>('input[type=range]')!; line.value = to; line.dispatchEvent(new Event('input')); fixture.detectChanges(); };
    return { fixture, host, press, drag, heap: () => +host.querySelector<HTMLElement>('.scale')!.style.getPropertyValue('--heap') };
  }

  it('should add one measure for each part tried, once, and then offer the call', () => {
    const { host, press, drag, heap } = open();
    const seen = [heap()];
    drag('30'); seen.push(heap());
    drag('70'); expect(heap()).toBe(seen[1]); // the same part again is not another measure
    press('app-jara-film .play'); seen.push(heap());
    press('app-jara-sound button'); seen.push(heap());
    expect(host.querySelector('.talk')).toBeNull();
    press('app-jara-team .jobs button', 1); seen.push(heap());
    expect(seen).toEqual([...seen].sort((a, b) => a - b));
    expect(new Set(seen).size).toBe(5);
    expect(host.querySelector('.talk')?.getAttribute('href')).toContain('calendly.com');
  });

  it('should play one sound at a time and stop when the same one is pressed again', () => {
    const { host, press } = open();
    const on = () => [...host.querySelectorAll('app-jara-sound [aria-pressed=true] .name')].map(n => n.textContent);
    press('app-jara-sound button', 4); press('app-jara-sound button', 5);
    expect(on()).toEqual(['Cat']);
    expect(pause).toHaveBeenCalled();
    press('app-jara-sound button', 5);
    expect(on()).toEqual([]);
    expect(play).toHaveBeenCalledTimes(2);
  });

  it('should seat the roles a job needs, and let one role speak for itself', () => {
    const { host, press } = open();
    expect(host.querySelectorAll('app-jara-team li.up')).toHaveLength(4);
    press('app-jara-team li button', 9);
    expect(host.querySelectorAll('app-jara-team li.up')).toHaveLength(0);
    expect(host.querySelector('app-jara-team .said')?.textContent).toContain('Security will not let through');
  });

  it('should fetch no film until one is asked for', () => {
    const { host, press } = open();
    const video = host.querySelector('video')!;
    expect(video.getAttribute('src')).toBeNull();
    press('app-jara-film li button', 2);
    expect(video.getAttribute('src')).toContain('fp-gta');
  });
});

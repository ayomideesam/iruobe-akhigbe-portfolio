import { Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SeasonLanternComponent } from './season-lantern.component';
import { SeasonService } from '../core/services/season.service';
import { SeasonMorningComponent } from './season-morning.component';
import { SeasonNightComponent } from './season-night.component';
import { SeasonPowerComponent } from './season-power.component';
import { SeasonToolboxComponent } from './season-toolbox.component';
import { SeasonWindowsComponent } from './season-windows.component';

class Quiet { observe() {} unobserve() {} disconnect() {} }

/** Puts a part where the page puts it: inside its own section. */
function place<T>(type: Type<T>, markup: string, inside: string, inputs: Record<string, unknown> = {}): { fixture: ComponentFixture<T>; host: HTMLElement; section: HTMLElement } {
  const section = document.createElement('section');
  section.innerHTML = markup;
  document.body.append(section);
  const fixture = TestBed.createComponent(type);
  (section.querySelector(inside) ?? section).append(fixture.nativeElement);
  for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
  fixture.detectChanges();
  return { fixture, host: fixture.nativeElement, section };
}

describe('festive parts of the Home page', () => {
  beforeEach(() => {
    vi.stubGlobal('IntersectionObserver', Quiet);
    vi.stubGlobal('ResizeObserver', Quiet);
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockReturnValue(undefined);
    vi.useFakeTimers();
  });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); document.body.innerHTML = ''; });

  it('should wake the cat when it is pressed and let it fall asleep again', () => {
    const { fixture, host } = place(SeasonWindowsComponent, '<div class="projects-grid"><article class="project-card"></article></div>', '.projects-grid');
    const cat = host.querySelector<HTMLElement>('.cat')!;
    cat.click(); fixture.detectChanges();
    expect(cat.classList).toContain('awake');
    expect(cat.querySelector('q')?.textContent).toBeTruthy();
    vi.advanceTimersByTime(5000); fixture.detectChanges();
    expect(cat.classList).not.toContain('awake');
    expect(cat.querySelector('q')).toBeNull();
  });

  it('should start the generator on the first press and stop it on the second', () => {
    const { fixture, host } = place(SeasonPowerComponent, '<div class="cb-panel"></div>', '.cb-panel');
    const button = host.querySelector('button')!;
    button.click(); fixture.detectChanges();
    expect(button.getAttribute('aria-pressed')).toBe('true');
    button.click(); fixture.detectChanges();
    expect(button.getAttribute('aria-pressed')).toBe('false');
    expect(HTMLMediaElement.prototype.pause).toHaveBeenCalled();
  });

  it('should put the tools on the cards when the box opens and take them back when it shuts', () => {
    const { fixture, host, section } = place(SeasonToolboxComponent, '', 'section');
    const button = host.querySelector('button')!;
    button.click(); fixture.detectChanges();
    expect(section.classList).toContain('tools-out');
    expect(button.getAttribute('aria-expanded')).toBe('true');
    button.click(); fixture.detectChanges();
    expect(section.classList).not.toContain('tools-out');
  });

  it('should send one lantern to the role that was picked and take it away with the page', () => {
    const { fixture, section } = place(SeasonLanternComponent, '<button class="arc-step"></button><div id="role-zenith"><i class="timeline-badge"></i></div>', '.arc-step', { role: 'zenith' });
    const step = section.querySelector<HTMLElement>('.arc-step')!;
    step.click(); step.click();
    expect(section.querySelectorAll('.sent-lantern')).toHaveLength(1);
    fixture.destroy();
    expect(section.querySelectorAll('.sent-lantern')).toHaveLength(0);
  });

  it('should let the cockerel crow once at a time', () => {
    const { fixture, host } = place(SeasonMorningComponent, '<div class="cta-panel"></div>', 'section');
    const cock = host.querySelector<HTMLElement>('.cock')!;
    cock.click(); cock.click(); fixture.detectChanges();
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(1);
    expect(host.classList).toContain('crowing');
    vi.advanceTimersByTime(3000); fixture.detectChanges();
    expect(host.classList).not.toContain('crowing');
  });

  it('should let the cockerel sleep at night until somebody wakes it', () => {
    const crowed = [10, 22].map(h => {
      vi.setSystemTime(new Date(2026, 11, 30, h));
      let see = (_: unknown[]) => undefined as void;
      const seers: typeof see[] = [];
      vi.stubGlobal('IntersectionObserver', class { constructor(cb: typeof see) { seers.push(see = cb); } observe() {} disconnect() {} });
      const { fixture, host, section } = place(SeasonMorningComponent, '<div class="cta-panel"></div>', '.cta-panel');
      seers.forEach(s => s([{ isIntersecting: true }]));
      vi.advanceTimersByTime(1600); fixture.detectChanges();
      const loud = host.classList.contains('crowing');
      fixture.destroy(); section.remove();
      return loud;
    });
    expect(crowed).toEqual([true, false]);
  });

  it('should keep the alarm clock on the current time', () => {
    vi.setSystemTime(new Date(2026, 11, 29, 18, 49, 30));
    const { fixture, host } = place(SeasonMorningComponent, '<div class="cta-panel"></div>', 'section');
    const alarm = host.querySelector<HTMLButtonElement>('.alarm')!;
    expect(alarm.getAttribute('aria-label')).toMatch(/6:49\sPM/);
    vi.advanceTimersByTime(31_000); fixture.detectChanges();
    expect(alarm.getAttribute('aria-label')).toMatch(/6:50\sPM/);
    alarm.click(); fixture.detectChanges();
    expect(host.querySelector('.by-clock')?.textContent).toMatch(/6:50\sPM/);
  });

  it('should point the alarm at the button that gets in touch', () => {
    const { host, section } = place(SeasonMorningComponent, '<div class="slot"></div><p class="cta-buttons"><a class="btn-primary"></a></p>', '.slot');
    const button = section.querySelector<HTMLElement>('.btn-primary')!, shake = vi.fn();
    button.animate = shake;
    host.querySelector<HTMLButtonElement>('.alarm')!.click();
    expect(shake).toHaveBeenCalledOnce();
  });

  it('should bring the cat back to the first row when the windows are stacked for a phone', () => {
    let resized = () => undefined as void;
    vi.stubGlobal('ResizeObserver', class { constructor(cb: () => void) { resized = cb; } observe() {} disconnect() {} });
    const { fixture, host, section } = place(SeasonWindowsComponent, `<div class="projects-grid">${'<article class="project-card"></article>'.repeat(3)}</div>`, '.projects-grid');
    const cards = [...section.querySelectorAll('.project-card')], cat = host.querySelector<HTMLElement>('.cat')!;
    const lay = (stacked: boolean) => cards.forEach((c, i) => { for (const [k, v] of Object.entries({ offsetTop: stacked ? i * 500 : 0, offsetLeft: stacked ? 0 : i * 400, offsetWidth: 380 })) Object.defineProperty(c, k, { value: v, configurable: true }); });
    lay(false); resized();
    fixture.componentRef.setInput('at', 0); fixture.detectChanges();
    expect(cat.style.left).toBe('754px'); // on the second window: 400 + 380 - 26
    lay(true); resized();
    expect([cat.style.left, cat.style.top]).toEqual(['354px', '7px']);
  });

  describe('midnight', () => {
    /** Tops of the first and last sections for a place in the night. */
    const at = (section: HTMLElement, t: number) => ['#projects', '#cta'].forEach((id, i) => { section.querySelector(id)!.getBoundingClientRect = () => ({ top: innerHeight * .55 - t * 1000 + i * 1000 }) as DOMRect; });
    const go = (section: HTMLElement, t: number) => { at(section, t); dispatchEvent(new Event('scroll')); vi.advanceTimersByTime(100); };
    function night() {
      const section = document.createElement('section');
      section.innerHTML = '<i id="projects"></i><i id="cta"></i>';
      document.body.append(section); at(section, .3);
      const fixture = TestBed.createComponent(SeasonNightComponent);
      section.append(fixture.nativeElement); fixture.detectChanges();
      return { fixture, section, clock: fixture.nativeElement.querySelector('.clock') as HTMLElement, bursts: vi.spyOn(TestBed.inject(SeasonService).bursts, 'set') };
    }

    it('should explain itself the first time the clock appears, and only then', () => {
      vi.setSystemTime(new Date(2026, 11, 30, 13));
      const { fixture, section, clock } = night();
      expect(clock.textContent).toContain('comes with you');
      vi.advanceTimersByTime(7000); go(section, .2); fixture.detectChanges();
      expect(clock.textContent).not.toContain('comes with you');
    });

    it('should show the sun by day, the moon when it is up and the stars when it is not', () => {
      const bodies = [[30, 7], [30, 13], [30, 17], [24, 21], [30, 3], [30, 21]].map(([day, h]) => {
        vi.setSystemTime(new Date(2026, 11, day, h));
        const { fixture, section } = night(), found = [...fixture.nativeElement.querySelectorAll('img')].map((i: HTMLImageElement) => /(sun|moon)/.exec(i.src)![1]);
        fixture.destroy(); section.remove();
        return found.join();
      });
      expect(bodies).toEqual(['sun,sun', 'sun,sun', 'sun,sun', 'moon,moon', 'moon,moon', '']);
    });

    it('should not offer to follow a moon that has not risen', () => {
      vi.setSystemTime(new Date(2026, 11, 30, 21));
      const { clock } = night();
      expect(clock.textContent).toContain('the stars come with you');
      expect(clock.getAttribute('aria-label')).toContain('Follow the stars');
    });

    it('should show the real time however far down the page is', () => {
      vi.setSystemTime(new Date(2026, 11, 29, 18, 49, 5));
      const { fixture, section, clock } = night();
      for (const t of [.2, .6, .95]) {
        go(section, t); fixture.detectChanges();
        expect(clock.querySelector('.time')?.textContent, `${t}`).toMatch(/6:49\sPM/);
      }
    });

    it('should not let off its fireworks on the next page', () => {
      const { fixture, section, bursts } = night();
      go(section, .45);
      const before = bursts.mock.calls.length;
      fixture.destroy();
      vi.advanceTimersByTime(3000);
      expect(bursts.mock.calls.length).toBe(before);
    });

    it('should keep the greeting up for its full time when midnight is passed twice', () => {
      const { fixture, section, clock } = night();
      go(section, .45); go(section, .9); go(section, .3);
      vi.advanceTimersByTime(3000);
      go(section, .45); vi.advanceTimersByTime(3000); fixture.detectChanges();
      expect(clock.classList).toContain('struck');
    });
  });
});

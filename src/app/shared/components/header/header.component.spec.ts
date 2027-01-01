import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, RouterModule } from '@angular/router';
import { SeasonHero, SeasonService } from '../../../core/services/season.service';
import { SharedModule } from '../../shared.module';
import { HeaderComponent } from './header.component';

@Component({ template: '', standalone: true })
class PageComponent {}

describe('HeaderComponent', () => {
  it('should mark the page being read in the phone menu, not always Home', async () => {
    TestBed.configureTestingModule({ imports: [SharedModule, RouterModule.forRoot([{ path: '', component: PageComponent }, { path: 'services', component: PageComponent }])] });
    const f = TestBed.createComponent(HeaderComponent), marked = () => [...(f.nativeElement as HTMLElement).querySelectorAll('.mm-link[aria-current="page"] .mm-label')].map(e => e.textContent?.trim());
    for (const [url, name] of [['/services', 'Services'], ['/', 'Home']]) {
      await TestBed.inject(Router).navigateByUrl(url); // which closes the menu
      f.componentInstance.isMenuOpen.set(true);
      f.detectChanges();
      await vi.waitFor(() => expect(marked()).toEqual([name]));
    }
  }, 15_000); // the first test here compiles the whole shared module, which a busy machine cannot do in 5 seconds

  it('should mark the page being read in the desktop bar, by more than white glass on a white bar', async () => {
    TestBed.configureTestingModule({ imports: [SharedModule, RouterModule.forRoot([{ path: 'projects', component: PageComponent }])] });
    vi.stubGlobal('innerWidth', 1366);
    const f = TestBed.createComponent(HeaderComponent);
    await TestBed.inject(Router).navigateByUrl('/projects');
    f.detectChanges();
    await vi.waitFor(() => expect([...(f.nativeElement as HTMLElement).querySelectorAll('.nav-links a[aria-current="page"]')].map(e => e.textContent?.trim())).toEqual(['Projects']));
    const css = (HeaderComponent as unknown as { ɵcmp: { styles: string[] } }).ɵcmp.styles.join('');
    const active = /\.nav-links[^{},]*\.active[^{},]*\{([^}]*)\}/.exec(css)?.[1];
    expect(active).toMatch(/background: var\(--\S*nav-on\)/); // the build may put a prefix on the name
    expect(active).not.toMatch(/glass\)/);
    f.destroy();
    vi.unstubAllGlobals();
  }, 15_000);

  describe('the light and dark switch on the lagoon', () => {
    const page = (bottom: number | null) => {
      TestBed.configureTestingModule({ imports: [SharedModule, RouterModule.forRoot([])] });
      const season = TestBed.inject(SeasonService), section = document.createElement('section');
      section.getBoundingClientRect = () => ({ bottom }) as DOMRect;
      season.hero.set(bottom === null ? null : { section } as unknown as SeasonHero);
      season.sceneReady.set(bottom !== null);
      const f = TestBed.createComponent(HeaderComponent);
      f.detectChanges();
      const flip = () => { f.componentInstance.toggleTheme(); f.detectChanges(); };
      return { flip, note: () => (f.nativeElement as HTMLElement).querySelector('.sky-note')!.textContent!.trim(), done: () => f.destroy() };
    };
    beforeEach(() => { vi.useFakeTimers(); });
    afterEach(() => { vi.useRealTimers(); localStorage.removeItem('iru-v2-theme'); });

    it('should say once why the view above does not change', () => {
      const { flip, note, done } = page(700);
      expect(note()).toBe('');
      flip();
      expect(note()).toContain('your own time of day');
      vi.advanceTimersByTime(8000); flip();
      expect(note()).toBe('');
      done();
    });
    it('should keep quiet where the switch changes everything in sight', () => {
      for (const bottom of [null, 40]) { const { flip, note, done } = page(bottom); flip(); expect(note()).toBe(''); done(); TestBed.resetTestingModule(); }
    });
  });

  describe('phone menu on the keyboard', () => {
    const open = () => {
      TestBed.configureTestingModule({ imports: [SharedModule, RouterModule.forRoot([])] });
      vi.stubGlobal('innerWidth', 390);
      const f = TestBed.createComponent(HeaderComponent), el = f.nativeElement as HTMLElement;
      document.body.append(el);
      f.detectChanges();
      const burger = el.querySelector<HTMLElement>('.burger')!;
      burger.focus();
      burger.click();
      f.detectChanges();
      const press = (key: string, shiftKey = false) => { document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key, shiftKey, bubbles: true, cancelable: true })); f.detectChanges(); };
      return { f, el, burger, press, menu: () => el.querySelector<HTMLElement>('.mobile-menu') };
    };
    afterEach(() => { vi.unstubAllGlobals(); document.body.style.overflow = ''; });

    it('should close on Escape, give focus back to the menu button and let the page scroll again', () => {
      const { burger, press, menu } = open();
      expect(burger.getAttribute('aria-expanded')).toBe('true');
      press('Escape');
      expect(menu()).toBeNull();
      expect(document.activeElement).toBe(burger);
      expect(burger.getAttribute('aria-expanded')).toBe('false');
      expect(document.body.style.overflow).toBe('');
    });

    it('should take focus when it opens and keep Tab inside it', () => {
      const { press, menu } = open();
      const stops = [...menu()!.querySelectorAll<HTMLElement>('a[href], button')];
      expect(document.activeElement).toBe(menu()!.querySelector('.mm-close'));
      stops[0].focus();
      press('Tab', true);
      expect(document.activeElement).toBe(stops.at(-1));
      press('Tab');
      expect(document.activeElement).toBe(stops[0]);
    });

    it('should close when a foldable or tablet opens up wide enough for the full bar', () => {
      const { f, menu } = open();
      vi.stubGlobal('innerWidth', 1100);
      window.dispatchEvent(new Event('resize'));
      f.detectChanges();
      expect(menu()).toBeNull();
      expect(document.body.style.overflow).toBe('');
    });
  });
});

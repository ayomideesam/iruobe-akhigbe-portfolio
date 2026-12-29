import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SeasonService } from '../core/services/season.service';
import { ServicesDataService } from '../core/services/services-data.service';
import { bellPlaces } from './engine/stage';
import { HAMPER, hamperCopy } from './hamper';
import { SeasonBuntingComponent } from './season-bunting.component';
import { settle } from './season-finale.component';
import { burnt, SeasonFuseComponent } from './season-fuse.component';
import { SeasonHamperComponent } from './season-hamper.component';
import { SeasonOrnamentComponent } from './season-ornaments.component';
import { trimsFor } from './trims';

const on = (day: string) => vi.spyOn(Date, 'now').mockReturnValue(Date.parse(`${day}T09:00:00+01:00`));

describe('name bells', () => {
  it('should part AKHIGBE from IRUOBE by more than the space between letters', () => {
    for (const width of [680, 900, 1144, 1700]) {
      const { x, oneRow } = bellPlaces(width, 62), pitch = x[1] - x[0];
      expect(oneRow).toBe(true);
      expect(x[7] - x[6]).toBeGreaterThan(pitch * 2);
    }
  });

  it('should keep every bell inside the nav, never touching its neighbour, at every width', () => {
    for (const width of [288, 328, 358, 600, 680, 748, 1144, 1700]) {
      const { x, size } = bellPlaces(width, 62);
      expect(size).toBeLessThanOrEqual(62);
      expect(x[1] - x[0]).toBeGreaterThan(size);
      expect(Math.min(...x) - size / 2).toBeGreaterThanOrEqual(0);
      expect(Math.max(...x) + size / 2).toBeLessThanOrEqual(width);
    }
  });
});

describe('festive Services page', () => {
  afterEach(() => { vi.restoreAllMocks(); document.body.querySelectorAll('.under-test').forEach(e => e.remove()); });

  it('should pack every service in the hamper exactly once', () => {
    const keys = TestBed.inject(ServicesDataService).getServices().map(s => s.key);
    expect(HAMPER.map(i => i.key).sort()).toEqual([...keys].sort());
  });

  it('should greet the right occasion', () => {
    expect(hamperCopy('2026-12-30').title).toContain('Christmas');
    expect(hamperCopy('2026-12-31').title).toContain('2026');
    expect(hamperCopy('2027-01-01').title).toContain('New Year');
    expect(hamperCopy('2027-01-04').title).toContain('work');
  });

  it('should open on the featured service, then hand out the rest one by one', () => {
    on('2026-12-30');
    const f = TestBed.createComponent(SeasonHamperComponent), el: HTMLElement = f.nativeElement;
    f.detectChanges();
    const services = TestBed.inject(ServicesDataService).getServices(), press = (n: number) => {
      el.querySelectorAll<HTMLButtonElement>('.acts button')[n].click();
      f.detectChanges();
    };
    expect(el.querySelector('ul')!.hasAttribute('inert')).toBe(true);
    press(0);
    expect(el.querySelector('ul')!.hasAttribute('inert')).toBe(false);
    expect(el.querySelector('h3')!.textContent).toBe(services.find(s => s.featured)!.title);
    const seen = new Set<string>();
    for (let i = 0; i < services.length; i++) { seen.add(el.querySelector('h3')!.textContent!); press(1); }
    expect(seen.size).toBe(services.length);
  });

  it('should take the visitor to the service in hand', () => {
    on('2026-12-30');
    const f = TestBed.createComponent(SeasonHamperComponent), el: HTMLElement = f.nativeElement, card = document.createElement('article');
    card.id = 'service-backend'; card.tabIndex = -1; card.className = 'under-test'; card.scrollIntoView = vi.fn();
    document.body.append(card);
    f.detectChanges();
    el.querySelector<HTMLButtonElement>('.acts .act')!.click();
    f.detectChanges();
    el.querySelector<HTMLButtonElement>('li button[aria-label^="Bag of rice"]')!.click();
    f.detectChanges();
    el.querySelector<HTMLButtonElement>('.acts .act')!.click();
    expect(card.scrollIntoView).toHaveBeenCalled();
    expect(document.activeElement).toBe(card);
  });

  it('should string the greeting of the day', () => {
    for (const [day, words] of [['2026-12-30', 'MERRYCHRISTMAS'], ['2027-01-01', 'HAPPYNEWYEAR'], ['2027-01-04', 'BACKTOBUSINESS']]) {
      on(day);
      TestBed.resetTestingModule();
      const f = TestBed.createComponent(SeasonBuntingComponent);
      f.detectChanges();
      expect(f.nativeElement.textContent.replace(/\s/g, '')).toBe(words);
      expect(f.nativeElement.querySelectorAll('.flag').length).toBe(words.length);
    }
  });

  it('should burn the fuse only while its line is being read', () => {
    expect(burnt(700, 400, 560)).toBe(0);
    expect(burnt(360, 400, 560)).toBe(.5);
    expect(burnt(-900, 400, 560)).toBe(1);
    expect(burnt(0, 0, 560)).toBe(0);
  });

  it('should launch one rocket when the reader reaches the last step', () => {
    on('2026-12-31');
    vi.useFakeTimers();
    try {
      const wrap = document.createElement('div'), badge = document.createElement('span'), f = TestBed.createComponent(SeasonFuseComponent);
      wrap.className = 'proc-wrap under-test'; badge.className = 'proc-badge';
      wrap.append(f.nativeElement, badge); document.body.append(wrap);
      let scroll = 0;
      const box = (y: () => number) => () => ({ top: y(), bottom: y() + 46, left: 0, height: 46 }) as DOMRect;
      f.nativeElement.getBoundingClientRect = box(() => 700 - scroll);
      badge.getBoundingClientRect = box(() => 1100 - scroll);
      const flights = vi.fn(() => ({ set onfinish(done: () => void) { done(); } }));
      f.detectChanges();
      f.nativeElement.querySelector('.rocket').animate = flights;
      const read = (to: number) => { scroll = to; dispatchEvent(new Event('scroll')); vi.advanceTimersByTime(120); };
      read(400);
      expect(flights).not.toHaveBeenCalled();
      read(680); read(690);
      expect(flights).toHaveBeenCalledTimes(1);
      expect(TestBed.inject(SeasonService).bursts()).not.toBeNull();
      read(100); read(680); // reading it again earns another
      expect(flights).toHaveBeenCalledTimes(2);
    } finally { vi.useRealTimers(); }
  });

  it('should end the fuse at the last step on a large display, where the page is enlarged', () => {
    on('2026-12-31');
    const wrap = document.createElement('div'), badge = document.createElement('span'), f = TestBed.createComponent(SeasonFuseComponent), root = document.documentElement;
    wrap.className = 'proc-wrap under-test'; badge.className = 'proc-badge';
    wrap.append(f.nativeElement, badge); document.body.append(wrap);
    // What the browser reports for a 400px run of steps on a page enlarged 1.75 times.
    f.nativeElement.getBoundingClientRect = () => ({ top: 0 }) as DOMRect;
    badge.getBoundingClientRect = () => ({ top: 665, height: 70 }) as DOMRect;
    root.style.setProperty('--z', '1.75');
    try {
      f.detectChanges();
      expect(f.nativeElement.style.height).toBe('400px');
    } finally { root.style.removeProperty('--z'); wrap.remove(); }
  });

  it('should let snow slide to the lowest place near where it lands', () => {
    const heap = [0, 0, 10, 0, 0];
    settle(heap, 2, 1, 26);
    expect(heap[2]).toBe(10);
    expect(heap.reduce((a, b) => a + b)).toBe(11);
  });

  it('should dress ornaments for the day and leave no Santa hat after 30 December', () => {
    for (const [day, kind, file] of [['2026-12-30', 'cap', 'hat-santa'], ['2027-01-01', 'cap', 'hat-party'], ['2027-01-04', 'cap', null], ['2026-12-30', 'perch', 'bit-cane'], ['2027-01-04', 'perch', 'bit-mug']] as const) {
      on(day);
      TestBed.resetTestingModule();
      const f = TestBed.createComponent(SeasonOrnamentComponent);
      f.componentRef.setInput('kind', kind);
      f.detectChanges();
      const src = f.nativeElement.querySelector('img')?.getAttribute('src') ?? null;
      expect(src?.includes(file ?? '?') ?? null).toBe(file ? true : null);
    }
  });

  it('should keep a soft, uneven top once the panel is full, not a flat slab', () => {
    const heap = Array.from({ length: 150 }, () => 5);
    for (let n = 0; n < 40000; n++) settle(heap, n * 37 % heap.length, 1, 67);
    expect(Math.max(...heap)).toBeLessThanOrEqual(67);
    expect(Math.min(...heap)).toBeGreaterThan(67 * .7);
    expect(Math.max(...heap) - Math.min(...heap)).toBeGreaterThan(6);
  });

  it('should never bury the text: the heap stops at its limit', () => {
    const heap = [10, 10, 10];
    for (let i = 0; i < 50; i++) settle(heap, 1, 3, 20);
    expect(Math.max(...heap)).toBeLessThanOrEqual(20);
    expect(Math.min(...heap)).toBeGreaterThan(14);
  });

  it('should peek a different ornament over each of the ten service cards, every day', () => {
    const services = TestBed.inject(ServicesDataService).getServices().length;
    for (let d = 29; d < 36; d++) {
      const day = d < 32 ? `2026-12-${d}` : `2027-01-0${d - 31}`, bits = trimsFor(day)!.bits;
      expect(new Set(Array.from({ length: services }, (_, i) => bits[i % bits.length].name)).size).toBe(services);
    }
  });
});

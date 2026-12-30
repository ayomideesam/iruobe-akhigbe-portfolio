import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ProjectDataService } from '../core/services/project-data.service';
import { SeasonService } from '../core/services/season.service';
import { dustLines, handwriting, missingLetters, wipeCells, wiped } from './dust';
import { SeasonBuntingComponent } from './season-bunting.component';
import { SeasonDustComponent } from './season-dust.component';
import { SeasonFrameComponent } from './season-frame.component';
import { route } from './season-parcel.component';
import { SeasonWrapComponent } from './season-wrap.component';
import { trimsFor } from './trims';

/** Every greeting, over years whose digits are all different. */
const ALL_LINES = ['2026-12-30', '2027-01-04', '2029-01-02', ...[2027, 2028, 2031, 2034, 2035, 2036, 2039].map(year => `${year}-01-01`)].map(day => dustLines(trimsFor(day)!));

describe('festive Projects page', () => {
  afterEach(() => { vi.restoreAllMocks(); document.body.querySelectorAll('.under-test').forEach(e => e.remove()); });

  it('should be able to write every message in the dust', () => {
    for (const line of ALL_LINES.flat()) expect(missingLetters(line), line).toEqual([]);
  });

  it('should have different words on both screens of every project, every day', () => {
    const count = TestBed.inject(ProjectDataService).getProjects().length * 2;
    for (const lines of ALL_LINES) expect(new Set(Array.from({ length: count }, (_, i) => lines[i % lines.length])).size).toBe(count);
  });

  it('should keep the writing inside the picture at every size', () => {
    for (const [w, h] of [[150, 96], [290, 170], [560, 302]]) for (const line of ALL_LINES.flat()) {
      for (const [x, y] of handwriting(line, w, h).strokes.flat()) {
        expect(x > 0 && x < w && y > 0 && y < h, `${line} at ${w}px`).toBe(true);
      }
    }
  });

  it('should count a spot once, however often it is rubbed', () => {
    const cells = wipeCells(), once = wiped(cells, .5, .5, .1, .15);
    expect(once).toBeGreaterThan(0);
    expect(wiped(cells, .5, .5, .1, .15)).toBe(once);
    expect(wiped(cells, .5, .5, 2, 2)).toBe(1);
  });

  it('should leave the wiping to the visitor, and only celebrate when the whole screen is clean', () => {
    vi.stubGlobal('IntersectionObserver', class { constructor(private readonly tell: (e: unknown[]) => void) {} observe() { this.tell([{ isIntersecting: true }]); } disconnect() { /* nothing to stop */ } });
    vi.stubGlobal('AbortController', class { signal = undefined; abort() { /* zone.js and jsdom disagree about signals */ } });
    const pen = new Proxy({}, { get: (_, key) => key === 'createRadialGradient' ? () => ({ addColorStop: () => undefined }) : key === 'createImageData' ? () => ({ data: [] }) : () => undefined, set: () => true });
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(pen as never);
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(600);
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(360);
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 600, height: 360 } as DOMRect);
    const shot = document.createElement('div');
    shot.className = 'fp-shot under-test';
    document.body.append(shot);
    const fixture = TestBed.createComponent(SeasonDustComponent), host = fixture.nativeElement as HTMLElement, season = TestBed.inject(SeasonService);
    shot.append(host);
    fixture.detectChanges();
    const rub = (y: number) => { for (let x = 0; x <= 600; x += 20) shot.dispatchEvent(new MouseEvent('pointermove', { clientX: x, clientY: y })); shot.dispatchEvent(new MouseEvent('pointerleave')); };
    for (const y of [40, 110, 180, 250]) rub(y);
    expect(host.classList).not.toContain('clean');
    expect(season.bursts()).toBeNull();
    for (const y of [300, 345]) rub(y);
    expect(host.classList).toContain('clean');
    expect(season.bursts()).not.toBeNull();
    fixture.destroy();
    vi.unstubAllGlobals();
  });

  it('should take the parcel through every step in order and leave it on the last', () => {
    const stops = [{ x: 0, y: 5 }, { x: 100, y: 5 }, { x: 200, y: 5 }], frames = route(stops, 13);
    expect(frames.map(f => f.offset)).toEqual([0, .25, .5, .75, 1]);
    expect(frames[4]['transform']).toContain('translate(200px, 5px)');
    expect(route([{ x: 7, y: 5 }], 13)).toHaveLength(1);
  });

  it('should dress an opened picture on every day of the season and leave it alone afterwards', () => {
    for (const [day, garland] of [['2026-12-30', 'pine'], ['2027-01-01', 'tinsel'], ['2027-01-04', 'cable'], ['2027-01-05', null]] as const) {
      vi.spyOn(Date, 'now').mockReturnValue(Date.parse(`${day}T09:00:00+01:00`));
      TestBed.resetTestingModule();
      const f = TestBed.createComponent(SeasonFrameComponent);
      f.detectChanges();
      const string = f.nativeElement.querySelector('.string') as HTMLElement | null;
      expect(string?.style.backgroundImage ?? null, day).toEqual(garland && expect.stringContaining(`nav-${garland}`));
    }
  });

  it('should untie a gift for the mouse and for the keyboard', () => {
    for (const reach of ['pointerenter', 'focusin']) {
      const card = document.createElement('article'), f = TestBed.createComponent(SeasonWrapComponent);
      card.className = 'under-test'; card.append(f.nativeElement); document.body.append(card);
      f.detectChanges();
      expect(f.nativeElement.classList).not.toContain('open');
      card.dispatchEvent(new Event(reach));
      f.detectChanges();
      expect(f.nativeElement.classList, reach).toContain('open');
    }
  });

  it('should greet in French over the French section', () => {
    vi.spyOn(Date, 'now').mockReturnValue(Date.parse('2027-01-01T09:00:00+01:00'));
    const f = TestBed.createComponent(SeasonBuntingComponent);
    f.componentRef.setInput('at', 1);
    f.detectChanges();
    expect(f.nativeElement.textContent.replace(/\s/g, '')).toBe('BONNEANNÉE');
  });
});

import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MediaPipe } from '../../pipes/media.pipe';
import { CompanyScrollerComponent } from './company-scroller.component';

describe('CompanyScrollerComponent', () => {
  afterEach(() => vi.unstubAllGlobals());

  function render() {
    let tell: (...on: boolean[]) => void = () => undefined;
    vi.stubGlobal('IntersectionObserver', class {
      constructor(cb: (e: { isIntersecting: boolean }[]) => void) { tell = (...on) => cb(on.map(isIntersecting => ({ isIntersecting }))); }
      observe() {} disconnect() {}
    });
    TestBed.configureTestingModule({ declarations: [CompanyScrollerComponent, MediaPipe], schemas: [CUSTOM_ELEMENTS_SCHEMA] });
    const fixture = TestBed.createComponent(CompanyScrollerComponent);
    fixture.detectChanges();
    return { strip: fixture.nativeElement.querySelector('.logos-container') as HTMLElement, tell: (...on: boolean[]) => tell(...on) };
  }

  it('should only move while it is on screen', () => {
    const { strip, tell } = render();
    expect(strip.classList).not.toContain('moving');
    tell(true);
    expect(strip.classList).toContain('moving');
    tell(false);
    expect(strip.classList).not.toContain('moving');
  });

  it('should follow the last report when a fast scroll sends several at once', () => {
    const { strip, tell } = render();
    tell(false, true);
    expect(strip.classList).toContain('moving');
  });

  it('should repeat the same logos in every slide, so the loop has no seam', () => {
    const { strip } = render();
    const slides = [...strip.querySelectorAll('.logos-slide')].map(s => [...s.querySelectorAll('img')].map(i => i.getAttribute('src')));
    expect(slides.length).toBe(2);
    expect(slides[1]).toEqual(slides[0]);
  });

  it('should give every train its full length, so the tail never runs into the next engine', () => {
    const { strip } = render();
    for (const slide of strip.querySelectorAll('.logos-slide')) expect(getComputedStyle(slide).flexShrink).toBe('0');
  });

  it('should end every train with a brake van behind the last wagon', () => {
    const { strip } = render();
    for (const slide of strip.querySelectorAll('.logos-slide')) {
      expect(slide.firstElementChild?.getAttribute('part')).toBe('engine');
      expect(slide.lastElementChild?.getAttribute('part')).toBe('van');
    }
  });

  it('should read the companies out once, not once per copy of the train', () => {
    const { strip } = render();
    expect([...strip.querySelectorAll('.logos-slide')].map(s => s.getAttribute('aria-hidden'))).toEqual([null, 'true']);
  });
});

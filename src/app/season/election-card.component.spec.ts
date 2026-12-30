import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ElectionCardComponent, daysToVote } from './election-card.component';

const buoy = { left: 40, top: 600, width: 60, height: 90 };

describe('ElectionCardComponent', () => {
  let fixture: ComponentFixture<ElectionCardComponent>, card: HTMLElement;
  const text = () => { fixture.detectChanges(); return card.textContent ?? ''; };
  beforeEach(() => {
    vi.useFakeTimers();
    Object.assign(HTMLElement.prototype, { showPopover: vi.fn(), hidePopover: vi.fn() }); // jsdom has no popovers
    fixture = TestBed.createComponent(ElectionCardComponent);
    fixture.componentRef.setInput('day', '2026-12-30');
    fixture.detectChanges();
    card = fixture.nativeElement.querySelector('.card');
  });
  afterEach(() => { vi.useRealTimers(); delete (HTMLElement.prototype as Partial<HTMLElement>).showPopover; delete (HTMLElement.prototype as Partial<HTMLElement>).hidePopover; });

  it('should count the days to 16 January', () => {
    expect(['2026-12-30', '2027-01-04', '2027-01-15', '2027-01-16', '2027-02-01'].map(daysToVote)).toEqual([17, 12, 1, 0, 0]);
  });

  it('should open for a mouse that rests, not for one that passes', () => {
    const { componentInstance: c } = fixture;
    c.over(() => buoy); c.over(null);
    vi.advanceTimersByTime(1000);
    expect(card.showPopover).not.toHaveBeenCalled();
    c.over(() => buoy); vi.advanceTimersByTime(60); c.over(() => buoy); vi.advanceTimersByTime(100);
    expect(card.showPopover).toHaveBeenCalledOnce();
    expect(text()).toContain('Election day is in 17 days.');
    c.over(null); c.hold(); vi.advanceTimersByTime(1000); // on to the card
    expect(text()).toContain('16');
    c.over(null); vi.advanceTimersByTime(300);
    expect(text()).toBe('');
  });

  it('should stay closed after Escape until the mouse has left', () => {
    const { componentInstance: c } = fixture;
    c.over(() => buoy); vi.advanceTimersByTime(200);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    c.over(() => buoy); vi.advanceTimersByTime(200);
    expect(text()).toBe('');
    c.over(null); c.over(() => buoy); vi.advanceTimersByTime(200);
    expect(text()).toContain('January 2027');
  });

  it('should open as a sheet for a finger and take the thumbprint once', () => {
    const { componentInstance: c } = fixture, voted = vi.fn();
    c.voted.subscribe(voted);
    c.show(null, true); text();
    expect(card.classList).toContain('sheet');
    const slip = card.querySelector<HTMLButtonElement>('.slip')!;
    slip.click(); slip.click();
    expect(text()).toContain('Now do it for real on the 16th');
    expect(voted).toHaveBeenCalledOnce();
  });
});

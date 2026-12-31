import { Component } from '@angular/core';
import { DeferBlockBehavior, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ProjectDataService } from 'src/app/core/services/project-data.service';
import { ResumeDataService } from 'src/app/core/services/resume-data.service';
import { TestimonialsService } from 'src/app/core/services/testimonials.service';
import { ago, plain } from './latest-work';
import { BUILDS, PRAISE, atThisHour, employers } from './peek-content';
import { PeekComponent } from './peek.component';

@Component({ standalone: true, imports: [PeekComponent], template: `<app-peek kind="projects"><a id="one" href="#one">One</a></app-peek><app-peek kind="cv"><button id="two" (click)="pressed = pressed + 1">Two</button></app-peek>` })
class HostComponent { pressed = 0; }

describe('what the glimpses say', () => {
  it('should quote the recommendations word for word', () => {
    const all = TestBed.inject(TestimonialsService).getTestimonials();
    for (const p of PRAISE) expect(all.find(t => t.author === p.by)?.quote, p.by).toContain(p.words);
  });

  it('should show screens that belong to the projects they are named after', () => {
    const projects = TestBed.inject(ProjectDataService).getProjects();
    for (const b of BUILDS) {
      const home = projects.find(p => JSON.stringify(p.images).includes(b.image.split('/').pop() as string));
      expect(home?.title, b.name).toContain(b.name.split(' ')[0]);
    }
  });

  it('should give each employer one line, from the first day to the last', () => {
    const lines = employers(TestBed.inject(ResumeDataService).getEmploymentHistory());
    expect(lines.slice(0, 2)).toEqual([{ company: 'Globus Bank Plc', period: 'Feb 2024 — Present' }, { company: 'Zenith Bank PLC', period: 'Dec 2022 — Feb 2024' }]);
  });

  it('should tell the age of a change in whole units, and its message in plain words', () => {
    const now = Date.parse('2026-12-31T12:00:00Z'), before = (minutes: number) => ago(now - minutes * 60000, now);
    expect([before(0), before(1), before(59), before(60), before(1439), before(1440), before(-5)]).toEqual(['just now', '1 minute ago', '59 minutes ago', '1 hour ago', '23 hours ago', '1 day ago', 'just now']);
    expect(plain('fix(home): stop the row jumping\n\nbody')).toBe('Stop the row jumping');
    expect(plain('Update: readme')).toBe('Readme');
  });

  it('should not claim to be awake at night', () => {
    expect(atThisHour(3)).toContain('asleep');
    expect(atThisHour(13)).toContain('up');
  });
});

describe('PeekComponent', () => {
  let shown: HTMLElement[] = [];
  const build = () => {
    TestBed.configureTestingModule({ deferBlockBehavior: DeferBlockBehavior.Manual });
    const f = TestBed.createComponent(HostComponent), host = f.nativeElement as HTMLElement;
    f.detectChanges();
    host.querySelectorAll('a, button').forEach(e => { e.getBoundingClientRect = () => new DOMRect(400, 500, 150, 48); });
    const move = (id: string, type: string, by = 'mouse') => { host.querySelector(id)?.closest('app-peek')?.dispatchEvent(new PointerEvent(type, { pointerType: by })); f.detectChanges(); };
    return { f, host, move };
  };

  beforeEach(() => {
    vi.useFakeTimers();
    shown = [];
    HTMLElement.prototype.showPopover = function () { shown.push(this); };
    HTMLElement.prototype.hidePopover = function () { shown = shown.filter(e => e !== this); };
  });
  afterEach(() => { vi.useRealTimers(); });

  it('should show itself to a resting mouse, and go when the mouse goes', () => {
    const { move } = build();
    move('#one', 'pointerenter');
    expect(shown.length).toBe(0); // a mouse only passing by
    vi.advanceTimersByTime(130);
    expect(shown.length).toBe(1);
    move('#one', 'pointerleave');
    vi.advanceTimersByTime(170);
    expect(shown.length).toBe(0);
  });

  it('should never show two at once', () => {
    const { move } = build();
    move('#one', 'pointerenter'); vi.advanceTimersByTime(130);
    move('#one', 'pointerleave'); move('#two', 'pointerenter'); vi.advanceTimersByTime(130);
    expect(shown.length).toBe(1);
  });

  it('should leave a finger alone, so that the first tap still follows the link', () => {
    const { move } = build();
    move('#one', 'pointerenter', 'touch');
    vi.advanceTimersByTime(500);
    expect(shown.length).toBe(0);
  });

  it('should press the button when the glimpse is pressed, once', () => {
    const { f, move } = build();
    move('#two', 'pointerenter'); vi.advanceTimersByTime(130);
    shown[0].click();
    expect(f.componentInstance.pressed).toBe(1);
    expect(shown.length).toBe(0);
  });

  it('should go on Escape', () => {
    const { move } = build();
    move('#one', 'pointerenter'); vi.advanceTimersByTime(130);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(shown.length).toBe(0);
  });
});

import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { calendarFrom, SeasonCalendarComponent } from './season-calendar.component';
import { CHANNELS, SeasonChannelComponent } from './season-channel.component';
import { flourish } from './season-light.component';
import { SeasonPostComponent } from './season-post.component';
import { HORIZON, LONGEST, PICTURE_HORIZON, keepLetters, skyLines, skyName, skylineBox } from './name-lights';
import { trimsFor } from './trims';

const on = (day: string) => vi.spyOn(Date, 'now').mockReturnValue(Date.parse(`${day}T09:00:00+01:00`));

describe('festive Contact page', () => {
  beforeEach(() => { on('2026-12-30'); });
  afterEach(() => {
    vi.restoreAllMocks();
    document.body.querySelectorAll('.under-test').forEach(e => e.remove());
    delete (Element.prototype as Partial<Element>).animate;
  });

  describe('the name in the sky', () => {
    it('should tidy what was typed and never write more than the sky can hold', () => {
      expect(skyName('  Ada   Obi ')).toBe('Ada Obi');
      expect(skyName(null)).toBe('');
      expect([...skyName('é'.repeat(80))]).toHaveLength(LONGEST);
    });

    it('should break a long name into two lines of similar length, and never inside a word', () => {
      expect(skyLines('Ada Obi', true)).toEqual(['Ada Obi']);
      expect(skyLines('Oluwaseun Adebayo Bello', true)).toEqual(['Oluwaseun', 'Adebayo Bello']);
      expect(skyLines('Chukwuemekanwachukwu', false)).toEqual(['Chukwuemekanwachukwu']);
    });

    it('should relight only the letter that changed when a typo is fixed', () => {
      expect(keepLetters([...'Adaze'], [...'Adaeze'])).toEqual([0, 1, 2, -1, 3, 4]);
      expect(keepLetters([...'Tunde'], [...'Tund'])).toEqual([0, 1, 2, 3]);
      expect(keepLetters([], [...'Ed'])).toEqual([-1, -1]);
    });

    it('should cover the panel and keep the waterline in place at every size', () => {
      for (const [w, h] of [[1060, 400], [300, 280], [260, 280], [700, 280]]) {
        const box = skylineBox(w, h, 1920, 1080), at = `${w}x${h}`;
        expect(box.x, at).toBeLessThanOrEqual(0);
        expect(box.y, at).toBeLessThanOrEqual(.01);
        expect(box.x + box.w, at).toBeGreaterThanOrEqual(w - .01);
        expect(box.y + box.h, at).toBeGreaterThanOrEqual(h - .01);
        expect(box.y + box.h * PICTURE_HORIZON, at).toBeCloseTo(h * HORIZON, 5);
      }
    });
  });

  it('should write the flourish under the whole word, starting and ending on its edges', () => {
    const line = flourish(40, 100, 300);
    expect(line[0][0]).toBeCloseTo(40);
    expect(line[90][0]).toBeCloseTo(340);
  });

  it('should have a calendar leaf for every day of the season, and one for the day after', () => {
    expect(calendarFrom('2026-12-29').filter(l => trimsFor(l.day))).toHaveLength(7);
    expect(calendarFrom('2026-12-29').at(-1)?.day).toBe('2027-01-05');
  });

  it('should open the calendar on today in Lagos', () => {
    on('2027-01-04');
    const f = TestBed.createComponent(SeasonCalendarComponent);
    f.detectChanges();
    expect(f.nativeElement.querySelector('.top').textContent).toContain('Work resumes');
  });

  it('should show the app of each card, in the order the cards are listed', () => {
    CHANNELS.forEach(({ name }, i) => {
      const f = TestBed.createComponent(SeasonChannelComponent);
      f.componentRef.setInput('at', i);
      f.detectChanges();
      expect(f.nativeElement.querySelector('img').getAttribute('src')).toBe(`assets/season/channel-${name}.webp`);
    });
  });

  it('should react when a card is reached by mouse or by keyboard, and rest when it is left', () => {
    // jsdom has no Web Animations.
    Element.prototype.animate = () => ({}) as Animation;
    for (const [reach, leave] of [['pointerenter', 'pointerleave'], ['focus', 'blur']]) {
      const card = document.createElement('a'), f = TestBed.createComponent(SeasonChannelComponent);
      card.className = 'under-test'; card.append(f.nativeElement); document.body.append(card);
      f.componentRef.setInput('at', 3);
      f.detectChanges();
      card.dispatchEvent(new Event(reach));
      f.detectChanges();
      expect(f.nativeElement.classList, reach).toContain('on');
      card.dispatchEvent(new Event(leave));
      f.detectChanges();
      expect(f.nativeElement.classList, leave).not.toContain('on');
    }
  });

  it('should light a lamp only while its field is right', () => {
    const f = TestBed.createComponent(SeasonPostComponent);
    f.componentRef.setInput('kind', 'lamp');
    f.detectChanges();
    expect(f.nativeElement.classList).not.toContain('on');
    f.componentRef.setInput('on', true);
    f.detectChanges();
    expect(f.nativeElement.classList).toContain('on');
  });
});

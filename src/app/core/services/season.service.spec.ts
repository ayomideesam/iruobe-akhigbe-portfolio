import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { newYearAt } from '../../season/season-days';
import { SeasonService, previewTime } from './season.service';

const NEW_YEAR = newYearAt(2027);

describe('SeasonService', () => {
  describe('previewTime()', () => {
    it('should read a date as 09:00 in Lagos', () => {
      expect(previewTime('?season=2027-01-01')).toBe(Date.UTC(2027, 0, 1, 8));
    });
    it('should read a date and time to the second', () => {
      expect(previewTime('?season=2026-12-31T23:59:50')).toBe(NEW_YEAR - 10_000);
    });
    it.each(['', '?season=', '?season=tomorrow', '?season=2027-13-45'])('should ignore "%s"', search => {
      expect(previewTime(search)).toBeNull();
    });
  });

  describe('the clock', () => {
    beforeEach(() => { vi.useFakeTimers(); });
    afterEach(() => { vi.useRealTimers(); });

    it('should move from the countdown to the new year at midnight without a reload', () => {
      vi.setSystemTime(NEW_YEAR - 2_000);
      const season = TestBed.inject(SeasonService);
      expect(season.festive()?.chapter).toBe('eve');
      vi.advanceTimersByTime(3_000);
      expect(season.festive()?.chapter).toBe('newYear');
    });

    it('should come back by itself on 1 December, without a reload', () => {
      vi.setSystemTime(newYearAt(2028) - 31 * 864e5 - 2_000);
      const season = TestBed.inject(SeasonService);
      expect([season.day(), season.active(), season.lagoon()]).toEqual(['2027-11-30', false, true]);
      vi.advanceTimersByTime(3_000);
      expect([season.day(), season.active(), season.lagoon()]).toEqual(['2027-12-01', true, false]);
      expect(season.festive()).toMatchObject({ chapter: 'trimming', year: 2028 });
    });

    it('should leave only the lagoon at midnight after the last festive day, without a reload', () => {
      vi.setSystemTime(Date.UTC(2027, 0, 4, 22, 59, 58));
      const season = TestBed.inject(SeasonService);
      expect([season.active(), season.lagoon()]).toEqual([true, false]);
      vi.advanceTimersByTime(3_000);
      expect([season.active(), season.lagoon()]).toEqual([false, true]);
    });

    it('should still notice the end of the campaign after the season', () => {
      vi.setSystemTime(Date.UTC(2027, 0, 14, 22, 59, 58));
      const season = TestBed.inject(SeasonService);
      expect(season.day()).toBe('2027-01-14');
      vi.advanceTimersByTime(3_000);
      expect(season.day()).toBe('2027-01-15');
    });
  });

  describe('toggleMute()', () => {
    afterEach(() => localStorage.removeItem('iru-season-muted'));

    it('should remember the choice for the next visit', () => {
      const season = TestBed.inject(SeasonService);
      expect(season.muted()).toBe(false);
      season.toggleMute();
      expect(season.muted()).toBe(true);
      TestBed.resetTestingModule();
      expect(TestBed.inject(SeasonService).muted()).toBe(true);
    });

    it('should still mute this visit when storage is blocked', () => {
      const blocked = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked'); });
      const season = TestBed.inject(SeasonService);
      season.toggleMute();
      expect(season.muted()).toBe(true);
      blocked.mockRestore();
    });
  });
});

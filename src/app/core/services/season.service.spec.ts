import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NEW_YEAR, SEASON_COPY, SeasonService, lagosDay, phaseOf, previewTime } from './season.service';

describe('SeasonService', () => {
  describe('lagosDay()', () => {
    it('should turn over at midnight in Lagos, an hour before UTC', () => {
      expect(lagosDay(NEW_YEAR - 1)).toBe('2026-12-31');
      expect(lagosDay(NEW_YEAR)).toBe('2027-01-01');
    });
  });

  describe('phaseOf()', () => {
    it.each([
      ['2026-12-28', 'off'],
      ['2026-12-29', 'freeze'],
      ['2026-12-30', 'freeze'],
      ['2026-12-31', 'countdown'],
      ['2027-01-01', 'newYear'],
      ['2027-01-02', 'weekend'],
      ['2027-01-03', 'weekend'],
      ['2027-01-04', 'workResumes'],
      ['2027-01-05', 'off'],
      ['2027-12-31', 'off']
    ])('should map %s to %s', (day, phase) => {
      expect(phaseOf(day)).toBe(phase);
    });

    it('should have copy for every festive day and none outside the season', () => {
      for (let d = Date.UTC(2026, 11, 20, 12); d < Date.UTC(2027, 0, 20); d += 864e5) {
        const day = lagosDay(d);
        expect(day in SEASON_COPY).toBe(phaseOf(day) !== 'off');
      }
    });
  });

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
      expect(season.phase()).toBe('countdown');
      vi.advanceTimersByTime(3_000);
      expect(season.phase()).toBe('newYear');
      expect(season.copy()?.title).toBe('Happy New Year.');
    });

    it('should be inactive, and start no timer, before the season', () => {
      vi.setSystemTime(Date.UTC(2026, 11, 28, 9));
      const season = TestBed.inject(SeasonService);
      expect(season.active()).toBe(false);
      expect(season.lagoon()).toBe(false);
      expect(vi.getTimerCount()).toBe(0);
    });

    it('should leave only the lagoon at midnight after the last festive day, without a reload', () => {
      vi.setSystemTime(Date.UTC(2027, 0, 4, 22, 59, 58));
      const season = TestBed.inject(SeasonService);
      expect([season.active(), season.lagoon()]).toEqual([true, false]);
      vi.advanceTimersByTime(3_000);
      expect([season.active(), season.lagoon()]).toEqual([false, true]);
      expect(season.copy()).toBeNull();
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

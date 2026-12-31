import { seasonCopy } from './season-copy';
import { Chapter, festiveDay, lagosDay, lastFestiveDay, newYearAt, resumptionDay } from './season-days';
import { hamperCopy } from './hamper';
import { calendarFrom } from './season-calendar.component';
import { ORNAMENTS } from './engine/ornaments';
import { sceneryOf } from './engine/art';
import { trimsFor } from './trims';

const daysFrom = (from: string, many: number) => Array.from({ length: many }, (_, i) => new Date(Date.parse(from) + i * 864e5).toISOString().slice(0, 10));
const chapters = (days: string[]) => days.map(d => festiveDay(d)?.chapter ?? 'lagoon');

describe('the festive year', () => {
  it('should open on 1 December every year and leave the lagoon the rest of the year', () => {
    for (const year of [2027, 2028, 2035, 2040]) {
      expect(festiveDay(`${year}-11-30`)).toBeNull();
      expect(chapters([`${year}-12-01`, `${year}-12-23`, `${year}-12-24`, `${year}-12-26`, `${year}-12-27`, `${year}-12-30`, `${year}-12-31`, `${year + 1}-01-01`]))
        .toEqual(['trimming', 'trimming', 'christmas', 'christmas', 'lastBus', 'lastBus', 'eve', 'newYear']);
      expect(festiveDay(`${year}-12-01`)!.year, 'the year it prepares for').toBe(year + 1);
      expect(festiveDay(`${year}-06-15`)).toBeNull();
    }
  });

  // New Year's Day and, when it falls on a weekend, the Monday that is given for it, as in 2022 and 2023.
  it.each([[2027, '2027-01-04'], [2028, '2028-01-04'], [2029, '2029-01-02'], [2030, '2030-01-02'], [2032, '2032-01-02'], [2034, '2034-01-03'], [2038, '2038-01-04']])('should resume work in %i on %s', (year, day) => {
    expect(resumptionDay(year)).toBe(day);
    expect(festiveDay(day)!.chapter).toBe('workResumes');
    expect([0, 6]).not.toContain(new Date(day).getUTCDay());
  });

  it.each([[2027, '2027-01-04'], [2028, '2028-01-05'], [2029, '2029-01-03'], [2030, '2030-01-03'], [2032, '2032-01-05'], [2038, '2038-01-05']])('should take the decorations down in %i after %s', (year, day) => {
    expect(lastFestiveDay(year)).toBe(day);
    expect(festiveDay(day)!.chapter).toBe(year === 2027 ? 'workResumes' : 'secondDay');
    expect(festiveDay(daysFrom(day, 2)[1])).toBeNull();
  });
  it('should keep a weekend between the two working days free', () => {
    const days = daysFrom('2032-01-01', 5); // a Thursday
    expect(chapters(days)).toEqual(['newYear', 'workResumes', 'holiday', 'holiday', 'secondDay'] satisfies Chapter[]);
    expect(seasonCopy(days[3])!.title).toBe('Last free Sunday.');
  });
  it('should say on the second day that the season ends', () => {
    expect(seasonCopy('2028-01-05')).toEqual({ title: 'Second day, second coffee.', note: 'The decorations come down tonight. See you on 1 December.', action: 'Refill the mug' });
    expect([sceneryOf('2028-01-05').piece, sceneryOf('2028-01-05').tag]).toEqual(['mug', expect.anything()]);
    expect(trimsFor('2028-01-05')!.bus).toBe('office');
  });

  it('should strike midnight in Lagos, an hour before UTC, in any year', () => {
    for (const year of [2027, 2031]) {
      expect(lagosDay(newYearAt(year) - 1)).toBe(`${year - 1}-12-31`);
      expect(lagosDay(newYearAt(year))).toBe(`${year}-01-01`);
    }
  });

  it('should leave the days that are live at the turn of 2027 exactly as they are', () => {
    const live = daysFrom('2026-12-29', 7);
    expect(live.map(d => seasonCopy(d)?.title)).toEqual(['Change freeze till January.', 'Last bus to 2027.', 'Releasing 2027 tonight.', 'Happy New Year.', '2027 is stable.', 'Last free Sunday.', 'Work resumes today.']);
    expect(live.map(d => seasonCopy(d)?.note)).toEqual(['Only good vibes are being deployed.', 'Hold your change. The conductor will not have any.', 'No rollback plan. We go live at midnight, Lagos time.', '2027 is live in production.', 'No incidents so far. Nobody touch anything.', 'Iron the shirt. Charge the laptop.', 'Change freeze lifted. So is the traffic.']);
    expect(live.map(d => trimsFor(d)?.call)).toEqual(['Last bus to 2027!', 'Last bus to 2027!', 'Next stop, 2027!', '2027! We don reach!', '2027! We don reach!', '2027! We don reach!', 'Office! Office straight!']);
    expect(live.map(d => { const s = sceneryOf(d); return [s.piece, s.danfo, s.fireworksEvery, s.campaign, s.hung]; })).toEqual([
      ['tree', 'crossing', 0, true, null], ['tree', 'parked', 0, true, null], ['clock', 'none', 0, true, null], ['year', 'none', 1.7, true, null], ['year', 'none', 5, true, null], ['year', 'none', 9, true, null], ['mug', 'none', 0, true, null]
    ]);
    expect(calendarFrom('2026-12-29').map(l => l.note)).toEqual(['Change freeze', 'Detty December', 'Crossover night', 'Happy New Year', 'Leftover rice', 'Iron the shirt', 'Work resumes', 'Let’s talk']);
  });

  it('should hang one ornament a day, and all of them by the 23rd', () => {
    expect(ORNAMENTS).toHaveLength(23);
    expect(daysFrom('2027-12-01', 26).map(d => sceneryOf(d).hung)).toEqual([...Array.from({ length: 23 }, (_, i) => i + 1), null, null, null]);
    expect(seasonCopy('2027-12-09')!.title).toBe('Ornament 9 of 23.');
  });

  it('should have words, trims, a scene and a calendar leaf for every festive day of any year', () => {
    for (const year of [2027, 2028, 2033]) for (const day of daysFrom(`${year}-12-01`, 40)) {
      const festive = festiveDay(day);
      expect(!!seasonCopy(day), day).toBe(!!festive);
      expect(!!trimsFor(day), day).toBe(!!festive);
      if (!festive) { expect(sceneryOf(day).piece, day).toBe('none'); continue; }
      expect(sceneryOf(day).piece, day).not.toBe('none');
      expect(calendarFrom(day).length, day).toBeGreaterThan(1);
      expect(calendarFrom(day)[0].note.length, day).toBeLessThanOrEqual(15);
    }
  });

  it('should never speak of another year, show an election poster, or call a working Tuesday a Monday', () => {
    for (const day of daysFrom('2027-12-01', 36)) {
      const said = JSON.stringify([seasonCopy(day), trimsFor(day), hamperCopy(day), calendarFrom(day)]);
      expect(said, day).not.toMatch(/202[69]|2030/);
      if (day !== '2027-12-31') expect(said.replace(/"day":"[^"]+"/g, ''), day).not.toContain('2027');
      expect(sceneryOf(day).campaign, day).toBe(false);
    }
    expect(trimsFor('2027-01-04')!.weekday).toBe('Monday');
    expect(trimsFor('2028-01-04')!.weekday).toBe('Tuesday');
    expect(seasonCopy('2028-01-03')!.title).toBe('Last free day.'); // a Monday
  });
});

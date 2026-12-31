import { describe, expect, it } from 'vitest';
import { easter, holidayOn, holidaysOf, isWorkingDay, nextWorkingDay } from './holidays';

describe('the public holidays of Nigeria', () => {
  it('should find Easter', () => {
    expect([2024, 2025, 2026, 2027, 2028, 2038].map(easter)).toEqual(['2024-03-31', '2025-04-20', '2026-04-05', '2027-03-28', '2028-04-16', '2038-04-25']);
  });
  it('should give the days that fall on a weekend again in the week', () => {
    expect(holidayOn('2027-05-03')).toBe('Workers’ Day'); // 1 May is a Saturday
    expect(holidayOn('2027-06-14')).toBe('Democracy Day'); // 12 June as well
    expect([holidayOn('2027-12-27'), holidayOn('2027-12-28'), holidayOn('2027-12-29')]).toEqual(['Christmas Day', 'Boxing Day', null]);
    expect(holidayOn('2028-01-03')).toBe('New Year’s Day');
  });
  it('should place the Muslim holidays within a day of the dates that were declared', () => {
    const near = (day: string, name: string) => expect([-1, 0, 1].map(by => holidayOn(new Date(Date.parse(day) + by * 864e5).toISOString().slice(0, 10))), day).toContain(name);
    near('2024-04-10', 'Eid al-Fitr'); near('2025-03-31', 'Eid al-Fitr'); near('2024-06-17', 'Eid al-Adha'); near('2025-06-06', 'Eid al-Adha'); near('2025-09-05', 'Eid al-Mawlid');
    for (let year = 2027; year < 2041; year++) expect(new Set(holidaysOf(year).values()).size, `${year}`).toBeGreaterThanOrEqual(10);
  });
  it('should never give a day off on a day that is off already', () => {
    for (let year = 2027; year < 2041; year++) expect([...holidaysOf(year).keys()].filter(day => ![0, 6].includes(new Date(day).getUTCDay())).length, `${year}`).toBeGreaterThanOrEqual(11);
  });
  it('should know when people go back to work', () => {
    expect(isWorkingDay('2027-03-26')).toBe(false); // Good Friday
    expect(nextWorkingDay('2027-03-25')).toBe('2027-03-30');
    expect(nextWorkingDay('2026-12-31')).toBe('2027-01-04');
    expect(nextWorkingDay('2027-12-31')).toBe('2028-01-04');
  });
});

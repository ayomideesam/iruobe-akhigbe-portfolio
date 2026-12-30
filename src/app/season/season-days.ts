/**
 * The festive year. It opens on 1 December and closes on the first working day of January, every year,
 * and everything dated on the site is worked out from here. Nothing else may write a date by hand,
 * except the one-off election of January 2027.
 */
export type Chapter = 'trimming' | 'christmas' | 'lastBus' | 'eve' | 'newYear' | 'holiday' | 'workResumes';

export interface FestiveDay {
  chapter: Chapter;
  /** The year this season welcomes. */
  year: number;
  /** Day of the month. */
  date: number;
  /** The last day before work resumes. */
  last: boolean;
}

/** One ornament goes up on the tree each day from the 1st, and the last on this date. */
export const TRIMMED = 23;

const lagosDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Lagos', year: 'numeric', month: '2-digit', day: '2-digit' });

/** The calendar day in Lagos, as YYYY-MM-DD. */
export const lagosDay = (ms: number): string => lagosDate.format(ms);

/** Midnight in Lagos at the start of a year. Nigeria is UTC+1 all year, with no daylight saving. */
export const newYearAt = (year: number): number => Date.UTC(year - 1, 11, 31, 23);

/** A day so many days later. */
export const dayAfter = (day: string, by = 1): string => new Date(Date.parse(day) + by * 864e5).toISOString().slice(0, 10);

/** 0 is Sunday. */
const weekdayOf = (day: string): number => new Date(day).getUTCDay();
export const weekdayName = (day: string): string => ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][weekdayOf(day)];

/** The first working day of a year. When 1 January falls on a weekend the Monday is given for it, as in 2022 and 2023. */
export function resumptionDay(year: number): string {
  const first = `${year}-01-01`, falls = weekdayOf(first);
  return dayAfter(first, falls === 6 ? 3 : falls === 0 ? 2 : falls === 5 ? 3 : 1);
}

/** What a day in Lagos is in the festive year, or null when there is only the lagoon. */
export function festiveDay(day: string): FestiveDay | null {
  const [y, month, date] = day.split('-').map(Number);
  if (month === 12) return { chapter: date <= TRIMMED ? 'trimming' : date <= 26 ? 'christmas' : date <= 30 ? 'lastBus' : 'eve', year: y + 1, date, last: false };
  const back = month === 1 ? resumptionDay(y) : '';
  if (day > back) return null;
  return { chapter: day === back ? 'workResumes' : date === 1 ? 'newYear' : 'holiday', year: y, date, last: dayAfter(day) === back };
}

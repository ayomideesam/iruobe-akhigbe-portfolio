/**
 * Nigeria's public holidays, worked out for any year. Fixed days and Easter are certain. The Muslim ones follow the Umm al-Qura
 * calendar, so they are a forecast: the moon is sighted and the government names the day, which can be one earlier or later.
 */
export type Holiday = 'New Year’s Day' | 'Good Friday' | 'Easter Monday' | 'Workers’ Day' | 'Democracy Day' | 'Independence Day' | 'Christmas Day' | 'Boxing Day' | 'Eid al-Fitr' | 'Eid al-Adha' | 'Eid al-Mawlid';

const FIXED: readonly (readonly [day: string, name: Holiday])[] = [
  ['01-01', 'New Year’s Day'], ['05-01', 'Workers’ Day'], ['06-12', 'Democracy Day'], ['10-01', 'Independence Day'], ['12-25', 'Christmas Day'], ['12-26', 'Boxing Day']
];
/** Month and day of the Muslim year. */
const BY_MOON: Readonly<Record<string, Holiday>> = { '10-1': 'Eid al-Fitr', '10-2': 'Eid al-Fitr', '12-10': 'Eid al-Adha', '12-11': 'Eid al-Adha', '3-12': 'Eid al-Mawlid' };

const later = (day: string, by: number): string => new Date(Date.parse(day) + by * 864e5).toISOString().slice(0, 10);
const weekend = (day: string): boolean => [0, 6].includes(new Date(day).getUTCDay());

/** Easter Sunday, by the rule of the Gregorian calendar. */
export function easter(year: number): string {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100, d = b >> 2, e = b % 4, g = Math.floor((8 * b + 13) / 25), h = (19 * a + b - d - g + 15) % 30;
  const l = (32 + 2 * e + 2 * (c >> 2) - h - c % 4) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
  return `${year}-${String(Math.floor(n / 31)).padStart(2, '0')}-${String(n % 31 + 1).padStart(2, '0')}`;
}

function byMoon(year: number): [string, Holiday][] {
  const moon = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { timeZone: 'UTC', month: 'numeric', day: 'numeric' });
  if (!moon.resolvedOptions().calendar.startsWith('islamic')) return []; // a browser without that calendar
  const found: [string, Holiday][] = [];
  for (let day = `${year}-01-01`; day.startsWith(String(year)); day = later(day, 1)) {
    const parts = moon.formatToParts(Date.parse(day)), part = (type: string) => parts.find(p => p.type === type)?.value;
    const name = BY_MOON[`${part('month')}-${part('day')}`];
    if (name) found.push([day, name]);
  }
  return found;
}

const years = new Map<number, ReadonlyMap<string, Holiday>>();
/** The days off of a year. One that falls on a weekend is also given on the next free weekday, as the government does. */
export function holidaysOf(year: number): ReadonlyMap<string, Holiday> {
  const known = years.get(year);
  if (known) return known;
  const sunday = easter(year), given = new Map<string, Holiday>([...FIXED.map(([day, name]) => [`${year}-${day}`, name] as const), [later(sunday, -2), 'Good Friday'], [later(sunday, 1), 'Easter Monday']]);
  for (const [day, name] of byMoon(year)) if (!given.has(day)) given.set(day, name);
  for (const [day, name] of [...given].sort(([a], [b]) => a < b ? -1 : 1)) {
    if (!weekend(day)) continue;
    let instead = day;
    while (weekend(instead) || given.has(instead)) instead = later(instead, 1);
    given.set(instead, name);
  }
  const sorted = new Map([...given].sort(([a], [b]) => a < b ? -1 : 1));
  years.set(year, sorted);
  return sorted;
}
export const holidayOn = (day: string): Holiday | null => holidaysOf(+day.slice(0, 4)).get(day) ?? null;
export const isWorkingDay = (day: string): boolean => !weekend(day) && !holidayOn(day);
/** The next day people go to work. */
export function nextWorkingDay(after: string): string {
  let day = later(after, 1);
  while (!isWorkingDay(day)) day = later(day, 1);
  return day;
}

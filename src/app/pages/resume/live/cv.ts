/** Pure parts of the living Resume page: which object belongs to which line, and what each one says. */

export interface Art { src: string; width: number; height: number }
/** Every object, plain, with its Christmas version where there is one. */
const ART = {
  phone: { src: 'assets/resume/phone.webp', width: 92, height: 150, festive: { src: 'assets/season/cv-phone.webp', width: 102, height: 150 } },
  email: { src: 'assets/resume/email.webp', width: 150, height: 107, festive: { src: 'assets/season/channel-email.webp', width: 220, height: 220 } },
  pin: { src: 'assets/resume/pin.webp', width: 140, height: 123, festive: { src: 'assets/season/cv-pin.webp', width: 140, height: 134 } },
  linkedin: { src: 'assets/resume/linkedin.webp', width: 150, height: 150, festive: { src: 'assets/season/channel-linkedin.webp', width: 220, height: 220 } },
  browser: { src: 'assets/resume/browser.webp', width: 130, height: 100, festive: { src: 'assets/season/cv-browser.webp', width: 130, height: 110 } },
  github: { src: 'assets/resume/github.webp', width: 150, height: 150, festive: { src: 'assets/season/channel-github.webp', width: 220, height: 220 } },
  pdf: { src: 'assets/resume/pdf.webp', width: 100, height: 130, festive: { src: 'assets/season/cv-pdf.webp', width: 101, height: 130 } },
  plane: { src: 'assets/resume/plane.webp', width: 230, height: 90 },
  scope: { src: 'assets/resume/scope.webp', width: 153, height: 200, festive: { src: 'assets/season/cv-scope.webp', width: 205, height: 220 } },
  gown: { src: 'assets/resume/gown.webp', width: 200, height: 134, festive: { src: 'assets/season/cv-gown.webp', width: 280, height: 225 } },
  scroll: { src: 'assets/resume/scroll.webp', width: 180, height: 130, festive: { src: 'assets/season/cv-scroll.webp', width: 185, height: 200 } },
  letter: { src: 'assets/resume/letter.webp', width: 200, height: 142 },
  laptop: { src: 'assets/resume/laptop.webp', width: 110, height: 86 },
  bug: { src: 'assets/resume/bug.webp', width: 110, height: 99 },
  chess: { src: 'assets/resume/chess.webp', width: 110, height: 106 },
  goggles: { src: 'assets/resume/goggles.webp', width: 110, height: 84 },
  book: { src: 'assets/resume/book.webp', width: 110, height: 81 },
  gamepad: { src: 'assets/resume/gamepad.webp', width: 110, height: 76 },
  bank: { src: 'assets/resume/bank.webp', width: 180, height: 162, festive: { src: 'assets/season/cv-bank.webp', width: 175, height: 200 } },
  stopwatch: { src: 'assets/resume/stopwatch.webp', width: 137, height: 180, festive: { src: 'assets/season/cv-stopwatch.webp', width: 154, height: 200 } },
  shield: { src: 'assets/resume/shield.webp', width: 155, height: 180, festive: { src: 'assets/season/cv-shield.webp', width: 149, height: 200 } },
  naira: { src: 'assets/resume/naira.webp', width: 200, height: 128, festive: { src: 'assets/season/cv-naira.webp', width: 240, height: 170 } },
  trophy: { src: 'assets/resume/trophy.webp', width: 164, height: 180, festive: { src: 'assets/season/cv-trophy.webp', width: 178, height: 200 } },
  rocket: { src: 'assets/resume/rocket.webp', width: 160, height: 180, festive: { src: 'assets/season/cv-rocket.webp', width: 165, height: 200 } },
  angular: { src: 'assets/resume/angular.webp', width: 150, height: 150, festive: { src: 'assets/season/cv-angular.webp', width: 141, height: 180 } },
  typescript: { src: 'assets/resume/typescript.webp', width: 150, height: 150, festive: { src: 'assets/season/cv-typescript.webp', width: 141, height: 180 } },
  react: { src: 'assets/resume/react.webp', width: 150, height: 150, festive: { src: 'assets/season/cv-react.webp', width: 141, height: 180 } },
  vue: { src: 'assets/resume/vue.webp', width: 150, height: 150, festive: { src: 'assets/season/cv-vue.webp', width: 141, height: 180 } },
  idcard: { src: 'assets/resume/idcard.webp', width: 285, height: 640, festive: { src: 'assets/season/cv-idcard.webp', width: 302, height: 640 } }
} satisfies Record<string, Art & { festive?: Art }>;
export type ArtName = keyof typeof ART;
export function artFor(name: ArtName, festive: boolean): Art {
  const art: Art & { festive?: Art } = ART[name];
  return festive && art.festive ? art.festive : art;
}

/** The object of each achievement is chosen by the symbol it already opens with. */
const AWARDS: Record<string, { name: ArtName; flies: readonly string[]; count?: RegExp; label?: (n: string) => string }> = {
  '🏦': { name: 'bank', flies: ['₦', '✦', '₦'] },
  '⚡': { name: 'stopwatch', flies: ['⚡', '✦'], count: /\bin (\d+) days/, label: n => `${n} days` },
  '🛡': { name: 'shield', flies: [], count: /(\d+)% of/, label: n => `${n}%` },
  '💸': { name: 'naira', flies: ['₦', '💵', '₦'], count: /₦(\d+)B\+/, label: n => `₦${n}B+` },
  '🏆': { name: 'trophy', flies: ['★', '✦', '●'], count: /to (\d+) points/, label: n => `${n} points` },
  '🚀': { name: 'rocket', flies: [] }
};
export function awardFor(achievement: string) {
  const award = AWARDS[[...achievement][0] ?? ''];
  if (!award) return null;
  const number = award.count?.exec(achievement)?.[1];
  // Counts only a figure the achievement itself states.
  return { ...award, total: number ? Number(number) : null };
}

/** Logos hung on a skill tier, each only where the tier names that technology. */
const LOGOS = [['angular', /^Angular v/], ['typescript', /^TypeScript/], ['react', /^React/], ['vue', /^Vue/]] as const;
export const logosFor = (skills: string): ArtName[] => LOGOS.filter(([, named]) => skills.split('|').some(s => named.test(s))).map(([name]) => name);

/** A hello in the language itself, and the season's greeting while there is one. */
type Season = 'stars' | 'fireworks' | 'notes';
const HELLO: Record<string, { lang: string; always: string } & Record<Season, string>> = {
  English: { lang: 'en', always: 'Hello!', stars: 'Merry Christmas!', fireworks: 'Happy New Year!', notes: 'Good morning!' },
  Yoruba: { lang: 'yo', always: 'Ẹ n lẹ́ o!', stars: 'Ẹ kú ọdún Kérésìmesì!', fireworks: 'Ẹ kú ọdún tuntun!', notes: 'Ẹ káàárọ̀!' },
  French: { lang: 'fr', always: 'Bonjour !', stars: 'Joyeux Noël !', fireworks: 'Bonne année !', notes: 'Bonjour !' },
  Hausa: { lang: 'ha', always: 'Sannu!', stars: 'Barka da Kirsimeti!', fireworks: 'Barka da sabuwar shekara!', notes: 'Ina kwana?' }
};
export function helloFor(language: string, season?: Season): { text: string; lang: string; voice: string } | null {
  const hello = HELLO[language];
  if (!hello) return null;
  const when = season ?? 'always', text = hello[when];
  // Where the season uses the everyday word, it uses the everyday recording too.
  return { text, lang: hello.lang, voice: `assets/resume/voice/${hello.lang}-${text === hello.always ? 'always' : when}.m4a` };
}

/** `reach` is the part of the CV that sets the object moving, and `items` the rows it follows. */
export interface LineObject { as: string; art: ArtName; reach: string; items?: string }
const line = (as: string, art: ArtName, reach: string, items?: string): LineObject => ({ as, art, reach, items });
export const OBJECTS: Record<string, LineObject> = {
  phone: line('phone', 'phone', '.detail-item'),
  email: line('email', 'email', '.detail-item'),
  pin: line('pin', 'pin', '.detail-item'),
  linkedin: line('linkedin', 'linkedin', '.links-content > div'),
  browser: line('browser', 'browser', '.links-content > div'),
  github: line('github', 'github', '.links-content > div'),
  pdf: line('pdf', 'pdf', '.download-btn'),
  plane: line('plane', 'plane', '.profile-availability'),
  scope: line('scope', 'scope', '.hobbies-section', '.hobby-item'),
  gown: line('gown', 'gown', '.education-section'),
  scroll: line('scroll', 'scroll', '.courses-section', '.course-item'),
  letter: line('letter', 'letter', '.reference-item'),
  Coding: line('hobby', 'laptop', '.skill-chip'),
  'Software testing': line('hobby', 'bug', '.skill-chip'),
  'Board games': line('hobby', 'chess', '.skill-chip'),
  Swimming: line('hobby', 'goggles', '.skill-chip'),
  Reading: line('hobby', 'book', '.skill-chip'),
  'Console games': line('hobby', 'gamepad', '.skill-chip')
};

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
/** Start and end of a job as fractional years, from a period such as "Jun 2018 — Feb 2022". */
export function span(period: string, now: number): [number, number] {
  const read = (part = ''): number => {
    if (/present/i.test(part)) { const d = new Date(now); return d.getUTCFullYear() + d.getUTCMonth() / 12; }
    const [, month, year] = part.match(/([A-Za-z]{3})\w*\s+(\d{4})/) ?? [];
    return month ? Number(year) + Math.max(0, MONTHS.indexOf(month.toLowerCase())) / 12 : NaN;
  };
  const [from, to] = period.split('—');
  return [read(from), read(to)];
}
/** The year being read when `depth` (0 to 1) of a job has gone by. A CV runs backwards, so it starts at the end. */
export function yearAt([from, to]: [number, number], depth: number): number {
  return Math.floor(to - (to - from) * Math.max(0, Math.min(1, depth)) + 1e-6);
}

/** The employers' own marks, the same files the home page shows. Null for a company the site has no logo for. */
const EMPLOYERS: readonly [RegExp, string][] = [[/globus/i, 'globus'], [/zenith/i, 'zenith'], [/upperlink/i, 'upperlink'], [/samsky/i, 'samsky']];
export function employerLogo(company: string): string | null {
  const name = EMPLOYERS.find(([is]) => is.test(company))?.[1];
  return name ? `assets/logos/${name}.svg` : null;
}

const LAGOS_HOUR = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Lagos', hour: '2-digit', hour12: false });
const LAGOS_TIME = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Lagos', hour: 'numeric', minute: '2-digit', hour12: true });
/** The time where the phone would ring, and whether that is an hour to ring it. */
export function lagosNow(now: number): { time: string; awake: boolean } {
  const hour = Number(LAGOS_HOUR.format(now));
  return { time: LAGOS_TIME.format(now), awake: hour >= 8 && hour < 21 };
}

export interface Way { label: string; url: string }
export interface Contact { title: string; value: string; copy: string; ways: readonly Way[] }
/** What a press on a contact line offers. Nothing is called, written or opened until the visitor picks one. */
export function contactFor(kind: string, data: { phone: string; email: string }): Contact | null {
  if (kind === 'phone') return {
    title: 'Call Akhigbe?', copy: data.phone, value: data.phone.replace(/^(\+234)(\d{3})(\d{3})(\d{4})$/, '$1 $2 $3 $4'),
    ways: [{ label: 'Call now', url: `tel:${data.phone}` }, { label: 'WhatsApp', url: `https://wa.me/${data.phone.slice(1)}` }]
  };
  const to = encodeURIComponent(data.email), subject = encodeURIComponent('Hello Akhigbe');
  if (kind === 'email') return {
    title: 'Write to Akhigbe', copy: data.email, value: data.email,
    ways: [
      { label: 'Gmail', url: `https://mail.google.com/mail/?view=cm&fs=1&to=${to}&su=${subject}` },
      { label: 'Yahoo Mail', url: `https://compose.mail.yahoo.com/?to=${to}&subject=${subject}` },
      { label: 'Outlook', url: `https://outlook.live.com/mail/0/deeplink/compose?to=${to}&subject=${subject}` },
      { label: 'My mail app', url: `mailto:${data.email}?subject=${subject}` }
    ]
  };
  return null;
}

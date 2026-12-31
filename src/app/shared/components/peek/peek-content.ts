export type PeekKind = 'projects' | 'cv' | 'contact' | 'github' | 'linkedin' | 'letter';

/** Four of the builds on the Projects page, by their screens. */
export const BUILDS = [
  { name: 'Globus Trade Export', image: 'assets/img/nxp-overview.png' },
  { name: 'Fraud Management System', image: 'assets/img/fraud-dashboard-dark.png' },
  { name: 'Credit Approval Process', image: 'assets/img/cap-dashboard.png' },
  { name: 'X-Path Merchant Collection', image: 'assets/img/xpath-dashboard.png' }
];

/** Sentences taken word for word from the LinkedIn recommendations. */
export const PRAISE = [
  { words: 'Simply put, you can always count on him to deliver.', by: 'Adefisola Adigun' },
  { words: 'He takes ownership of his work and always delivers quality results.', by: 'Ekop Takon' },
  { words: 'He communicates clearly, collaborates well, and takes full ownership of his work.', by: 'Victor Johnson' }
];

/** Repositories to name when GitHub cannot be reached. */
export const REPOS = ['iruobe-akhigbe-portfolio', 'logicbank', 'iruobe-work-order-timeline'];

/** What a visitor is told about the hour in Lagos. */
export const atThisHour = (hour: number): string =>
  hour < 6 ? 'I’m asleep, so leave me a message.' : hour < 12 ? 'Good time to talk.' : hour < 22 ? 'I’m up. Say hello.' : 'Getting late, but write anyway.';

/** One line for each employer, from the first day there to the last. Jobs come newest first. */
export function employers(jobs: { company: string; period: string }[]): { company: string; period: string }[] {
  const seen = new Map<string, [string, string]>();
  for (const { company, period } of jobs) {
    const [from, to] = period.split(' — ');
    seen.set(company, [from, seen.get(company)?.[1] ?? to]);
  }
  return [...seen].map(([company, [from, to]]) => ({ company, period: `${from} — ${to}` }));
}

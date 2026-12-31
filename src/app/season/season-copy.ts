import { FestiveDay, TRIMMED, festiveDay, weekdayName } from './season-days';

export interface SeasonCopy {
  title: string;
  note: string;
  /** Label of the button that plays with the sculpture. */
  action: string;
}

const tree = (title: string, note: string): SeasonCopy => ({ title, note, action: 'Shake the tree' });
const fireworks = (title: string, note: string): SeasonCopy => ({ title, note, action: 'More fireworks' });

const DECEMBER: Record<number, (next: number) => SeasonCopy> = {
  1: () => tree('The tree goes up today.', 'One ornament goes up each day until Christmas.'),
  23: () => tree('The last ornament is up.', `All ${TRIMMED} are hanging. Two days to Christmas.`),
  24: () => tree('Christmas Eve in Lagos.', 'The rice is washed and the bells are ready.'),
  25: () => tree('Merry Christmas.', 'No tickets today. Only jollof.'),
  26: () => tree('Boxing Day.', 'Nothing is open except the leftovers.'),
  27: next => tree(`The bus to ${next} is loading.`, 'Travel light. The roof is already full.'),
  28: () => tree('Two more passengers.', 'The conductor has said so since morning.'),
  29: () => tree('Change freeze till January.', 'Only good vibes are being deployed.'),
  30: next => tree(`Last bus to ${next}.`, 'Hold your change. The conductor will not have any.'),
  31: next => ({ title: `Releasing ${next} tonight.`, note: 'No rollback plan. We go live at midnight, Lagos time.', action: 'Rush the clock' })
};

/** What the caption says when someone has rushed the clock and it has sprung back. */
export const TOO_SOON = { title: 'Nice try.', note: 'Midnight ships on time, and not a second early.' } as const;

function january(day: string, { chapter, year, last }: FestiveDay): SeasonCopy {
  if (chapter === 'workResumes') return { title: 'Work resumes today.', note: 'Change freeze lifted. So is the traffic.', action: 'Refill the mug' };
  if (chapter === 'secondDay') return { title: 'Second day, second coffee.', note: 'The decorations come down tonight. See you on 1 December.', action: 'Refill the mug' };
  if (chapter === 'newYear') return fireworks('Happy New Year.', `${year} is live in production.`);
  return last ? fireworks(`Last free ${weekdayName(day) === 'Sunday' ? 'Sunday' : 'day'}.`, 'Iron the shirt. Charge the laptop.') : fireworks(`${year} is stable.`, 'No incidents so far. Nobody touch anything.');
}

/** What the caption beside the scene says, or null outside the season. */
export function seasonCopy(day: string): SeasonCopy | null {
  const festive = festiveDay(day);
  if (!festive) return null;
  if (day.slice(5, 7) === '01') return january(day, festive);
  return DECEMBER[festive.date]?.(festive.year) ?? tree(`Ornament ${festive.date} of ${TRIMMED}.`, 'One goes up each day until Christmas.');
}

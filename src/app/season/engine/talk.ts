import { Greeter, Saying } from './fishing-day';

/** What the two in the canoe and the two with the net call over the water, in Lagos English and Pidgin. */
type Exchange = readonly [greet: string, answer: string];
/** The teenagers greet their elders with respect; the couple greet the young with a joke or a question. Each pair belongs together. */
const YOUNG_FIRST: readonly Exchange[] = [['Una well done o!', 'Thank you, my pikin!'], ['Mama, how body?', 'We thank God o!'], ['Daddy, well done sir!', 'God bless una!']];
const ELDERS_FIRST: readonly Exchange[] = [['Una well done o!', 'Thank you ma! Thank you sir!'], ['Fish dey today?', 'E dey small small!'], ['My pikin, how work?', 'Work dey go, ma!']];
/** By the clock, for the first greeting of a trip. */
const timeOf = (clock: number): string => clock < 12 ? 'Good morning' : clock < 16 ? 'Good afternoon' : 'Good evening';

const SAYING: Record<Saying, readonly string[]> = {
  catch: ['Fish dey o!', 'Correct!', 'Big one!'],
  miss: ['Ah! No fish.', 'Ah ah, nothing?'],
  again: ['One more time!', 'We no dey go until e full!'],
  full: ['E don full!'],
  home: ['We dey go house!']
};

/** `n` counts what has been said before, so that nobody repeats himself at once. */
export const saying = (what: Saying, n: number): string => SAYING[what][n % SAYING[what].length];
/** What the first one calls and the other answers, the `n`th time they meet. */
export function exchange(first: Greeter, n: number, clock: number): Exchange {
  const pairs = first === 'fishers' ? YOUNG_FIRST : ELDERS_FIRST, k = n % (pairs.length + 1);
  if (k < pairs.length) return pairs[k];
  return first === 'fishers' ? [`${timeOf(clock)} ma! ${timeOf(clock)} sir!`, 'Una well done!'] : [`${timeOf(clock)} o!`, `${timeOf(clock)} ma!`];
}

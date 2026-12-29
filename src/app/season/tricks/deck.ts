import type { Trims } from '../trims';
import type { Scene } from './scene';

export type Mood = Trims['sparks'];

/** One surprise: what it is called, the days it belongs to, the pictures it needs and what it does. */
export interface Trick {
  id: string;
  /** Left out when it suits every festive day. */
  days?: readonly Mood[];
  art?: (trims: Trims) => string[];
  play: (scene: Scene) => Promise<unknown>;
}

export const forDay = (tricks: readonly Trick[], mood: Mood): Trick[] => tricks.filter(trick => !trick.days || trick.days.includes(mood));

/** Deals in random order and never repeats a card until the whole pack has been out, nor twice running when it is reshuffled. */
export class Deck<T> {
  private pile: T[] = [];
  private last: T | null = null;

  constructor(private readonly cards: readonly T[], private readonly random: () => number = Math.random) {}

  /** The card that comes next, so that its pictures can be fetched before it is needed. */
  peek(): T | null {
    if (!this.pile.length) this.shuffle();
    return this.pile.at(-1) ?? null;
  }

  deal(): T | null {
    const card = this.peek();
    this.pile.pop();
    return this.last = card;
  }

  private shuffle(): void {
    const pile = [...this.cards];
    for (let i = pile.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [pile[i], pile[j]] = [pile[j], pile[i]];
    }
    if (pile.length > 1 && pile.at(-1) === this.last) pile.unshift(pile.pop()!);
    this.pile = pile;
  }
}

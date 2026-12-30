import { afterEach, describe, expect, it, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { decorates, SeasonTricksComponent } from '../season-tricks.component';
import { Trims, trimsFor } from '../trims';
import { Deck, Mood, forDay } from './deck';
import { LETTER_TRICKS, greetingFor, sortSwaps } from './letter-tricks';
import { HELLOS, JOKES, PRESS_TRICKS } from './press-tricks';
import { Scene } from './scene';
import { VISITOR_TRICKS } from './visitor-tricks';
import { LEAVE_ALONE, holds, wordSpan } from './word';

const PACKS = { letters: LETTER_TRICKS, visitors: VISITOR_TRICKS, presses: PRESS_TRICKS };
const DAYS = ['2026-12-29', '2026-12-31', '2027-01-04'];

describe('surprise deck', () => {
  afterEach(() => vi.restoreAllMocks());

  it('should hold fifty different surprises', () => {
    const ids = Object.entries(PACKS).flatMap(([kind, pack]) => pack.map(trick => `${kind}/${trick.id}`));
    expect(ids.length).toBe(50);
    expect(new Set(ids).size).toBe(50);
  });

  it('should have at least thirty to deal on Christmas and New Year days, and a good hand for the office', () => {
    const count = (mood: Mood) => Object.values(PACKS).reduce((n, pack) => n + forDay(pack, mood).length, 0);
    expect(count('stars')).toBeGreaterThanOrEqual(30);
    expect(count('fireworks')).toBeGreaterThanOrEqual(30);
    expect(count('notes')).toBeGreaterThanOrEqual(20);
  });

  it('should keep Christmas out of the office', () => {
    const office = Object.values(PACKS).flatMap(pack => forDay(pack, 'notes')).map(trick => trick.id);
    for (const id of ['hat', 'snow', 'snowball', 'cracker', 'reindeer', 'champagne']) expect(office).not.toContain(id);
  });

  it('should ask only for pictures of its own day', () => {
    for (const day of DAYS) {
      const trims = trimsFor(day) as Trims;
      const names = Object.values(PACKS).flatMap(pack => forDay(pack, trims.sparks)).flatMap(trick => trick.art?.(trims) ?? []);
      expect(names.filter(name => /null|undefined/.test(name))).toEqual([]);
    }
  });

  it('should not repeat a card until the whole pack is out, nor twice running after a shuffle', () => {
    const deck = new Deck([1, 2, 3, 4, 5]);
    let last = 0;
    for (let round = 0; round < 40; round++) {
      const hand = Array.from({ length: 5 }, () => deck.deal() as number);
      expect([...hand].sort()).toEqual([1, 2, 3, 4, 5]);
      expect(hand[0]).not.toBe(last);
      last = hand[4];
    }
  });

  it('should show the next card without dealing it', () => {
    const deck = new Deck(['a', 'b', 'c']);
    const next = deck.peek();
    expect(deck.peek()).toBe(next);
    expect(deck.deal()).toBe(next);
    expect(new Deck([]).deal()).toBeNull();
  });
});

describe('words to play with', () => {
  const word = (text: string, at: number) => { const span = wordSpan(text, at); return span && text.slice(...span); };

  it('should take the whole word and leave its punctuation', () => {
    expect(word('Built for regulators, not just users', 14)).toBe('regulators');
    expect(word('(Angular)', 3)).toBe('Angular');
    expect(word('NIP/NEFT/NAPS payments', 5)).toBe('NEFT');
    expect(word('un café à Lagos', 5)).toBe('café');
    expect(word('grew by 100% today', 9)).toBe('100%');
  });

  it('should leave gaps, tiny words and very long ones alone', () => {
    expect(word('a  b', 2)).toBeNull();
    expect(word('it is so', 1)).toBeNull();
    expect(word('https.verylongaddress.example.com', 9)).toBeNull();
  });

  it('should leave alone whatever has effects of its own or takes typing', () => {
    document.body.innerHTML = '<app-season><p id="a">x</p></app-season><label><input id="b"></label><p id="c">x</p>';
    expect(document.querySelector('#a')?.closest(LEAVE_ALONE)).not.toBeNull();
    expect(document.querySelector('#b')?.closest(LEAVE_ALONE)).not.toBeNull();
    expect(document.querySelector('#c')?.closest(LEAVE_ALONE)).toBeNull();
    document.body.innerHTML = '';
  });

  it('should tell when the pointer has left', () => {
    expect(holds({ x: 10, y: 10, w: 50, h: 20 }, 30, 20)).toBe(true);
    expect(holds({ x: 10, y: 10, w: 50, h: 20 }, 30, 60)).toBe(false);
  });

  it('should decorate links and buttons but not whole cards', () => {
    expect(decorates(140, 44)).toBe(true);
    expect(decorates(360, 280)).toBe(false);
  });
});

describe('tricks', () => {
  it('should sort letters by swapping neighbours only', () => {
    const row = [3, 0, 4, 1, 2];
    for (const at of sortSwaps(row)) [row[at], row[at + 1]] = [row[at + 1], row[at]];
    expect(row).toEqual([0, 1, 2, 3, 4]);
    expect(sortSwaps([0, 1, 2])).toEqual([]);
  });

  it('should pick a greeting that fits the word', () => {
    expect(greetingFor('regulators', { sparks: 'fireworks', year: '2028' })).toBe('Bonne année');
    expect(greetingFor('ship', { sparks: 'fireworks', year: '2028' })).toBe('2028');
    expect(greetingFor('web', { sparks: 'stars', year: '2028' })).toBe('Noël');
    expect(greetingFor('responsibilities', { sparks: 'notes', year: '2028' })).toBe('Good morning');
  });

  it('should greet in the same four languages every day', () => {
    for (const list of Object.values(HELLOS)) expect(list.map(([, lang]) => lang)).toEqual(['en', 'yo', 'fr', 'ha']);
    expect(new Set(JOKES).size).toBe(JOKES.length);
  });

  it('should tie a label to the edges of the screen, so that it stays in view when a phone is turned or folded', () => {
    const layer = document.createElement('div');
    document.body.append(layer);
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(260);
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(56);
    const scene = new Scene(layer, { x: 640, y: 40, w: 0, h: 0 }, null, { trims: trimsFor('2026-12-29') as Trims, dark: true, art: new Map() });
    const slip = scene.label(JOKES[0], 640, 54, 'slip');
    expect(slip.style.left).toBe('clamp(8px, 510px, 100% - 268px)');
    expect(slip.style.top).toBe('clamp(8px, 54px, 100% - 64px)');
    scene.end();
    layer.remove();
  });

  it('should stay out of the way of readers and of screen readers', () => {
    const fixture = TestBed.createComponent(SeasonTricksComponent);
    fixture.detectChanges();
    const layers = [...(fixture.nativeElement as HTMLElement).querySelectorAll('.tricks')];
    expect(layers.length).toBe(2);
    expect(layers.every(layer => layer.getAttribute('aria-hidden') === 'true')).toBe(true);
    expect((fixture.nativeElement as HTMLElement).querySelector('a, button, [tabindex]')).toBeNull();
  });
});

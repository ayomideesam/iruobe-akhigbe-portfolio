import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, NgZone, ViewEncapsulation, inject, viewChild } from '@angular/core';
import { SeasonService } from '../core/services/season.service';
import { ThemeService } from '../core/services/theme.service';
import { prefersStill, trimsFor } from './trims';
import { Deck, Mood, Trick, forDay } from './tricks/deck';
import { LETTER_TRICKS } from './tricks/letter-tricks';
import { PRESS_TRICKS } from './tricks/press-tricks';
import { Scene, canLift, fetchArt } from './tricks/scene';
import { VISITOR_TRICKS } from './tricks/visitor-tricks';
import { Box, LEAVE_ALONE, Word, boxOf, holds, measure, wordAt } from './tricks/word';

/** How long the pointer rests before a word answers, so that crossing the page sets nothing off. */
const REST_MS = 170;
/** Quiet time after a trick, so that a reader is never surrounded by them. */
const PAUSE_MS = 900;
const CONTROL = 'a[href], button, summary, [role="button"], [role="link"]';

/** A link or button small enough to decorate as one thing. A whole card that is a link is not. */
export const decorates = (w: number, h: number): boolean => w > 30 && w <= 420 && h >= 14 && h <= 84;

/** What a trick is for: the whole of a control, a word, or both. */
interface Target { control: Element | null; word: Word | null }
type Kind = 'letters' | 'visitors' | 'presses';

/**
 * The surprise deck. Rest the pointer on a word, link or button, or press one, and a card is dealt: the word plays
 * with its own letters, something comes to visit, or something happens at the spot. Each pack is dealt out before
 * it is shuffled again. Nothing here is announced, focusable or able to take a press, and none of it runs for
 * people who ask for less motion.
 */
@Component({
  selector: 'app-season-tricks',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  // The pieces are made in code, and hiding a word needs a rule that reaches the whole page.
  encapsulation: ViewEncapsulation.None,
  template: `<div #page class="tricks tricks-page" aria-hidden="true"></div><div #view class="tricks tricks-view" aria-hidden="true"></div>`,
  styles: `
    ::highlight(iru-lifted) { color: transparent; -webkit-text-fill-color: transparent; text-shadow: none; }
    app-season-tricks { display: contents; }
    .tricks { inset: 0; overflow: clip; pointer-events: none; user-select: none; -webkit-user-select: none; contain: layout style; }
    .tricks-page { position: absolute; z-index: 60; }
    .tricks-view { position: fixed; z-index: 1490; }
    .trick, .trick * { position: absolute; }
    .trick { left: 0; top: 0; }
    .trick .letter { font-weight: inherit; white-space: pre; text-align: center; }
    .trick .tint { inset: 0; font-weight: inherit; opacity: 0; }
    .trick .glows { filter: drop-shadow(0 0 5px currentColor); }
    .trick i.glows { filter: none; box-shadow: 0 0 9px 1px rgba(255, 226, 150, .75); }
    .trick img { max-width: none; filter: drop-shadow(0 4px 5px rgba(0, 0, 0, .35)); }
    .trick .window { overflow: hidden; }
    .trick .reel { width: 100%; }
    .trick .string { width: 1px; background: linear-gradient(#c9a24a, #8d6b22); transform-origin: 50% 0; }
    .trick .ink { border-radius: 3px; background: rgba(232, 246, 40, .42); mix-blend-mode: normal; transform-origin: 0 50%; }
    .trick .sticky { width: 46px; height: 59px; transform-origin: 50% 0; }
    .trick .sticky b { width: 42px; text-align: center; font: 700 10px/1.1 Sora, sans-serif; color: #4a3b00; }
    .trick .snow-cap { height: 9px; border-radius: 9px; background: #f7fbff; transform-origin: 50% 100%; filter: drop-shadow(0 2px 2px rgba(20, 50, 100, .35)); }
    .trick .snow-cap i { border-radius: 50% 50% 48% 48%; background: linear-gradient(#fff 45%, #dfecfa); }
    .trick .says { padding: 4px 9px; border-radius: 10px 10px 10px 2px; background: #ffd23f; color: #1b1300; font: 700 11.5px/1.25 Sora, sans-serif; white-space: nowrap; }
    .trick .boom { font: 800 27px/1 Outfit, sans-serif; color: #ffd23f; white-space: nowrap; -webkit-text-stroke: 5px #a3121f; paint-order: stroke fill; }
    .trick .slip { max-width: 260px; width: max-content; padding: 9px 13px; border-radius: 2px; background: #fffaf0; color: #3a2a12; font: 600 12.5px/1.45 Sora, sans-serif; text-align: center; box-shadow: 0 8px 22px rgba(0, 0, 0, .35); }
    .trick .bubble { padding: 9px 16px; border-radius: 18px 18px 18px 4px; background: linear-gradient(135deg, #c8202f, #8f0f1c); color: #fff; font: 700 15px/1.3 Sora, sans-serif; white-space: nowrap; box-shadow: 0 10px 24px rgba(0, 0, 0, .35); }
    .trick .mark { padding: 5px 13px; border: 3px solid #d3222f; border-radius: 6px; color: #d3222f; background: rgba(255, 255, 255, .9); font: 800 21px/1.1 Outfit, sans-serif; letter-spacing: .06em; white-space: nowrap; }
    .trick .wave, .trick .ring { width: 120px; height: 120px; border: 3px solid #ffc94d; border-radius: 50%; }
    @media print { .tricks { display: none; } }
  `
})
export class SeasonTricksComponent implements AfterViewInit {
  private readonly season = inject(SeasonService);
  private readonly theme = inject(ThemeService);
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);
  private readonly page = viewChild.required<ElementRef<HTMLElement>>('page');
  private readonly view = viewChild.required<ElementRef<HTMLElement>>('view');

  private decks: Record<Kind, Deck<Trick>> | null = null;
  private mood: Mood | null = null;
  private wait = 0;
  private quietUntil = 0;
  /** The word or control the pointer is on, so that one visit sets off one trick. */
  private on: Box | null = null;
  private resting: Scene | null = null;
  private pressed: Scene[] = [];
  private alive = true;

  ngAfterViewInit(): void {
    if (typeof Element.prototype.animate !== 'function') return;
    this.zone.runOutsideAngular(() => {
      const stop = new AbortController(), quiet = { passive: true, signal: stop.signal } as const;
      addEventListener('pointermove', e => this.moved(e), quiet);
      addEventListener('scroll', () => { clearTimeout(this.wait); this.on = null; }, quiet);
      addEventListener('focusin', e => this.focused(e), quiet);
      addEventListener('click', e => this.press(e), { capture: true, ...quiet });
      this.destroyRef.onDestroy(() => { this.alive = false; stop.abort(); clearTimeout(this.wait); this.resting?.end(); this.pressed.forEach(scene => scene.end()); });
    });
  }

  private moved(e: PointerEvent): void {
    if (e.pointerType !== 'mouse' || e.buttons) return;
    const { clientX: x, clientY: y } = e;
    if (this.on && !holds(this.on, x, y, 6)) this.on = null;
    clearTimeout(this.wait);
    this.wait = window.setTimeout(() => this.rested(x, y), REST_MS);
  }

  private rested(x: number, y: number): void {
    if (this.on || this.resting || performance.now() < this.quietUntil || document.hidden || getSelection()?.toString()) return;
    const target = this.targetAt(x, y);
    if (!target) return;
    this.on = boxOf((target.control ?? target.word!.range).getBoundingClientRect());
    this.visit(target, document.elementFromPoint(x, y));
  }

  /** The keyboard gets visitors too. */
  private focused(e: Event): void {
    const control = e.target;
    if (!(control instanceof HTMLElement) || !control.matches(CONTROL) || !control.matches(':focus-visible') || control.closest(LEAVE_ALONE) || this.resting || performance.now() < this.quietUntil) return;
    const r = control.getBoundingClientRect();
    if (decorates(r.width, r.height)) this.visit({ control, word: null }, control);
  }

  private visit(target: Target, over: Element | null): void {
    const lifts = !!target.word?.solid && canLift();
    const kind: Kind = lifts && Math.random() < (target.control ? .4 : .6) ? 'letters' : 'visitors';
    // The nav stays where it is while the page scrolls, and so must anything that visits it.
    const layer = over?.closest('app-header') ? this.view() : this.page();
    const around = kind === 'letters' || !target.control ? target.word!.range : target.control;
    void this.play(kind, layer.nativeElement, () => boxOf(around.getBoundingClientRect()), target.word, scene => this.resting = scene).then(() => {
      this.resting = null;
      this.quietUntil = performance.now() + PAUSE_MS;
    });
  }

  private press(e: MouseEvent): void {
    const target = e.target;
    if (!(target instanceof Element)) return;
    clearTimeout(this.wait);
    this.resting?.end(); // a press can change the words under it
    if (this.pressed.length > 2 || target.closest(LEAVE_ALONE) || getSelection()?.toString()) return;
    const control = target.closest(CONTROL);
    let { clientX: x, clientY: y } = e;
    if (control && !e.detail) { // pressed with the keyboard
      const r = control.getBoundingClientRect();
      x = r.left + r.width / 2; y = r.top + r.height / 2;
    }
    if (!control && !wordAt(x, y)) return;
    // On the window, not the page: following a link must not take the surprise away with the page it was on.
    let scene: Scene | null = null;
    void this.play('presses', this.view().nativeElement, () => ({ x, y, w: 0, h: 0 }), null, made => { scene = made; this.pressed.push(made); })
      .then(() => this.pressed = this.pressed.filter(one => one !== scene));
  }

  private targetAt(x: number, y: number): Target | null {
    const over = document.elementFromPoint(x, y);
    if (!over || over.closest(LEAVE_ALONE)) return null;
    const word = wordAt(x, y), control = over.closest(CONTROL), r = control?.getBoundingClientRect();
    if (r && decorates(r.width, r.height)) return { control, word };
    return word && { control: null, word };
  }

  private async play(kind: Kind, layer: HTMLElement, where: () => Box, word: Word | null, started: (scene: Scene) => void): Promise<void> {
    const trims = trimsFor(this.season.day());
    if (!trims || prefersStill()) return; // asked each time: the setting can change during a visit
    if (this.mood !== trims.sparks || !this.decks) {
      this.mood = trims.sparks;
      this.decks = { letters: new Deck(forDay(LETTER_TRICKS, this.mood)), visitors: new Deck(forDay(VISITOR_TRICKS, this.mood)), presses: new Deck(forDay(PRESS_TRICKS, this.mood)) };
    }
    const trick = this.decks[kind].deal();
    if (!trick) return;
    const names = trick.art?.(trims) ?? [], art = new Map<string, HTMLImageElement>();
    await Promise.all(names.map(async name => { const img = await fetchArt(name); if (img) art.set(name, img); }));
    this.decks[kind].peek()?.art?.(trims).forEach(name => void fetchArt(name));
    // Without its pictures a trick makes no sense, and a word can leave the page while they load.
    if (art.size !== new Set(names).size || !this.alive || word && !word.range.startContainer.isConnected) return;
    const scene = new Scene(layer, where(), word && measure(word.range, word.parent), { trims, dark: this.theme.isDarkTheme(), art });
    started(scene);
    try {
      if (kind === 'letters') scene.lift();
      await trick.play(scene);
    } finally { scene.end(); }
  }
}

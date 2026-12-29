import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, NgZone, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { SeasonService } from '../core/services/season.service';
import { leapTo, play } from './home-night';
import { prefersStill, trimsFor } from './trims';

const LINES = ['Close this window and see what I do.', 'I test in production.', 'Miaow. It compiles.', 'Ssh. The dock is asleep too.'];

/**
 * A cat asleep on one of the project windows, and a drone that brings each new window in.
 * Close the window the cat is on and it leaps to the next one.
 */
@Component({
  selector: 'app-season-windows',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" class="cat" [class.awake]="awake()" aria-label="Wake the cat" (click)="wake(true)">
      <span class="body">
        <img class="asleep" src="assets/season/cat-asleep.webp" alt="" width="260" height="138" loading="lazy">
        <img class="up" src="assets/season/cat-awake.webp" alt="" width="255" height="167" loading="lazy">
        @if (hat(); as h) { <img [class]="'hat ' + h" [src]="'assets/season/hat-' + h + '.webp'" alt="" [attr.width]="h === 'santa' ? 132 : 90" [attr.height]="h === 'santa' ? 93 : 116" loading="lazy"> }
      </span>
      <span class="zzz" aria-hidden="true"><i>z</i><i>z</i><i>z</i></span>
      <span class="says" role="status">@if (line()) { <q>{{ line() }}</q> }</span>
    </button>
    <span class="drone" aria-hidden="true">
      <img class="craft" src="assets/season/drone.webp" alt="" width="284" height="180" loading="lazy">
      <img class="box" src="assets/season/drone.webp" alt="" width="284" height="180" loading="lazy">
    </span>
  `,
  styles: `
    :host { display: contents; }
    .cat { position: absolute; left: 0; top: 0; z-index: 4; width: 118px; height: 78px; padding: 0; border: 0; background: none; cursor: pointer; visibility: hidden; transform: translateY(var(--lift, 0)); transition: transform .3s cubic-bezier(.22, 1, .36, 1); }
    .cat.placed { visibility: visible; }
    .cat:focus-visible { outline: 2px solid var(--pr); outline-offset: 4px; border-radius: 20px; }
    .body { position: absolute; inset: 0; transform-origin: 50% 100%; animation: breathe 3.6s ease-in-out infinite; }
    .body img { position: absolute; left: 0; bottom: 0; width: 100%; height: auto; }
    .up, .awake .asleep { opacity: 0; } .awake .up { opacity: 1; }
    .asleep, .up { filter: drop-shadow(0 5px 5px rgba(0, 0, 0, .4)); }
    .body .hat { left: 25%; bottom: 44px; width: 36%; rotate: -10deg; transition: transform .3s cubic-bezier(.3, 1.8, .5, 1); }
    .body .hat.party { left: 30%; bottom: 41px; width: 20%; }
    .awake .hat { transform: translate(6px, -14px) rotate(8deg); }
    .awake .hat.party { transform: translate(8px, -17px) rotate(12deg); }
    .zzz { position: absolute; left: 26%; top: 0; font: 800 15px/1 Outfit, sans-serif; color: var(--pr); }
    .zzz i { position: absolute; font-style: normal; opacity: 0; animation: snore 3.6s ease-out infinite; }
    .zzz i:nth-child(2) { animation-delay: .8s; } .zzz i:nth-child(3) { animation-delay: 1.6s; }
    .awake .zzz { display: none; }
    .cat:hover .body, .cat:hover .zzz i { animation-play-state: paused; }
    q { position: absolute; right: 30%; bottom: calc(100% + 8px); width: max-content; max-width: 230px; padding: 9px 13px; border-radius: 15px 15px 3px 15px; background: #fff; color: #10131f; font: 600 13px/1.35 Sora, sans-serif; text-align: left; quotes: none; box-shadow: 0 8px 22px rgba(0, 0, 0, .36); animation: pop .35s cubic-bezier(.3, 1.7, .5, 1); }
    .drone { position: absolute; left: 0; top: 0; z-index: 5; width: 168px; height: 106px; opacity: 0; pointer-events: none; }
    .drone img { position: absolute; inset: 0; width: 100%; height: auto; }
    .craft { clip-path: polygon(0 0, 100% 0, 100% 78%, 72% 78%, 66% 57%, 33% 57%, 28% 78%, 0 78%); filter: drop-shadow(0 16px 12px rgba(0, 0, 0, .35)); }
    .box { clip-path: inset(57% 33% 0 32%); }
    @keyframes breathe { 0%, 100% { transform: none; } 50% { transform: scale(1.012, 1.045); } }
    @keyframes snore { 0% { opacity: 0; transform: translate(0, 0) scale(.5); } 25% { opacity: 1; } 100% { opacity: 0; transform: translate(-22px, -44px) scale(1.5) rotate(-16deg); } }
    @keyframes pop { from { opacity: 0; transform: scale(.4) rotate(6deg); } }
    @media (max-width: 767px) { .cat { width: 100px; height: 66px; } .body .hat { bottom: 37px; } .body .hat.party { bottom: 34px; } }
    @media (prefers-reduced-motion: reduce) { .body, .zzz i, q { animation: none; } .zzz i { display: none; } .cat { transition: none; } }
    @media print { :host { display: none; } }
  `
})
export class SeasonWindowsComponent implements AfterViewInit {
  /** The window being replaced, or -1. */
  readonly at = input(-1);
  private readonly season = inject(SeasonService);
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  protected readonly hat = computed(() => trimsFor(this.season.day())?.hat ?? null);
  protected readonly awake = signal(false);
  protected readonly line = signal('');
  private slot = 0;
  private said = 0;
  private nap: ReturnType<typeof setTimeout> | undefined;
  private get cat(): HTMLElement { return this.host.querySelector<HTMLElement>('.cat')!; }
  private get cards(): HTMLElement[] { return [...(this.host.closest('.projects-grid')?.querySelectorAll<HTMLElement>('.project-card') ?? [])]; }

  constructor() {
    effect(() => { const at = this.at(); if (at >= 0) untracked(() => this.swap(at)); });
  }

  ngAfterViewInit(): void {
    const grid = this.host.closest<HTMLElement>('.projects-grid');
    if (!grid) return;
    this.zone.runOutsideAngular(() => {
      const sized = new ResizeObserver(() => this.sit());
      sized.observe(grid);
      // It rides up with the window when the window lifts under the mouse.
      const over = (e: Event) => { const card = (e.target as Element).closest?.('.project-card'); this.cat.style.setProperty('--lift', card && this.cards.indexOf(card as HTMLElement) === this.slot ? '-6px' : '0px'); };
      grid.addEventListener('pointerover', over);
      grid.addEventListener('pointerleave', over);
      this.destroyRef.onDestroy(() => { sized.disconnect(); grid.removeEventListener('pointerover', over); grid.removeEventListener('pointerleave', over); clearTimeout(this.nap); });
    });
  }

  private spot(slot: number): { x: number; y: number } | null {
    const card = this.cards[slot];
    return card ? { x: card.offsetLeft + card.offsetWidth - this.cat.offsetWidth - 26, y: card.offsetTop - this.cat.offsetHeight + 7 } : null;
  }

  /** How many windows stand side by side. */
  private get inRow(): number { const cards = this.cards; return cards.filter(c => c.offsetTop === cards[0].offsetTop).length; }

  private sit(): void {
    if (this.slot >= this.inRow) this.slot = 0; // the screen got narrower and that window moved down a row
    const at = this.spot(this.slot);
    if (!at) return;
    this.cat.style.left = `${at.x}px`;
    this.cat.style.top = `${at.y}px`;
    this.cat.classList.add('placed');
  }

  protected wake(pressed: boolean): void {
    this.awake.set(true);
    if (pressed) {
      play('cat', this.season.muted(), .5);
      this.line.set(LINES[this.said++ % LINES.length]);
      if (!prefersStill()) this.host.querySelector('.body')?.animate?.([{ transform: 'none' }, { transform: 'scale(.94, 1.14) translateY(-5px)', offset: .3 }, { transform: 'scale(1.05, .94)', offset: .65 }, { transform: 'none' }], { duration: 460, easing: 'ease-out' });
    }
    clearTimeout(this.nap);
    this.nap = setTimeout(() => { this.awake.set(false); this.line.set(''); }, 4600);
  }

  private swap(at: number): void {
    const cards = this.cards;
    if (!cards.length) return;
    this.zone.runOutsideAngular(() => {
      this.deliver(cards[at]);
      if (at === this.slot) this.leap();
    });
  }

  private leap(): void {
    const from = this.spot(this.slot)!;
    this.slot = leapTo(this.slot, this.inRow);
    const to = this.spot(this.slot)!, dx = from.x - to.x, high = Math.min(120, 64 + Math.abs(dx) * .1), lean = dx > 0 ? -14 : 14;
    this.sit();
    this.wake(false);
    this.line.set(this.line() === LINES[0] ? 'Told you.' : '');
    if (prefersStill()) return;
    this.cat.animate?.([
      { transform: `translate(${dx}px, 0) scale(1.1, .78)`, easing: 'cubic-bezier(.2, .8, .5, 1)' },
      { transform: `translate(${dx * .5}px, ${-high}px) rotate(${dx ? -lean : 0}deg) scale(.95, 1.1)`, offset: .48, easing: 'cubic-bezier(.5, 0, .8, .3)' },
      { transform: 'translate(0, 0) scale(1.14, .76)', offset: .86 },
      { transform: 'none' }
    ], { duration: dx ? 760 : 900, delay: 60, fill: 'backwards' });
  }

  /** Down onto the slot with its parcel, lets go as the new window opens, and away over the side. */
  private deliver(card: HTMLElement): void {
    const drone = this.host.querySelector<HTMLElement>('.drone'), box = this.host.querySelector<HTMLElement>('.box');
    if (!drone?.animate || !box || prefersStill()) return;
    const x = card.offsetLeft + card.offsetWidth / 2 - 84, y = card.offsetTop + 34, at = (dx: number, dy: number, tilt = 0) => `translate(${x + dx}px, ${y + dy}px) rotate(${tilt}deg)`;
    drone.animate([
      { transform: at(190, -230, -16), opacity: 0 },
      { transform: at(110, -140, -13), opacity: 1, offset: .12, easing: 'cubic-bezier(.2, .7, .4, 1)' },
      { transform: at(0, 0, 0), opacity: 1, offset: .36 },
      { transform: at(0, -9, 2), opacity: 1, offset: .5 },
      { transform: at(-4, 2, 0), opacity: 1, offset: .62, easing: 'cubic-bezier(.6, 0, .9, .5)' },
      { transform: at(-130, -170, -15), opacity: 1, offset: .9 },
      { transform: at(-190, -240, -16), opacity: 0 }
    ], { duration: 2300 });
    box.animate([{ transform: 'none', opacity: 1 }, { transform: 'none', opacity: 1, offset: .38, easing: 'ease-in' }, { transform: 'translateY(92px) scale(1.1, .9)', opacity: 1, offset: .5 }, { transform: 'translateY(78px) scale(2.6)', opacity: 0, offset: .62 }, { transform: 'none', opacity: 0 }], { duration: 2300 });
  }
}

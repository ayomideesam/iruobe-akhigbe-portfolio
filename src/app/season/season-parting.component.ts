import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, NgZone, computed, inject, input, signal, viewChild } from '@angular/core';
import { SeasonService } from '../core/services/season.service';
import { prefersStill, trimsFor } from './trims';

/** In the order of the footer's own links. Each ornament is that app's real logo. */
export const SOCIALS = ['github', 'linkedin', 'youtube', 'whatsapp', 'x'] as const;

/** A footer link's icon as a tree ornament. It hangs from its ring, so it swings like one when it is reached. */
@Component({
  selector: 'app-season-social',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
  template: `<img [src]="'assets/season/channel-' + name() + '.webp'" alt="" width="220" height="220" loading="lazy" [style.animation-delay.s]="at() * -1.1">`,
  styles: `
    :host { position: absolute; left: -4px; top: 50%; width: 38px; height: 38px; margin-top: -20px; pointer-events: none; transition: transform .35s cubic-bezier(.3, 1.8, .5, 1); transform-origin: 50% 8%; }
    :host-context(.connect-link:hover), :host-context(.connect-link:focus-visible) { transform: scale(1.42); z-index: 1; }
    img { display: block; width: 100%; height: auto; transform-origin: 50% 8%; filter: drop-shadow(0 3px 3px rgba(0, 0, 0, .4)); animation: hang 5s ease-in-out infinite; }
    :host-context(.connect-link:hover) img, :host-context(.connect-link:focus-visible) img { animation: swing 1.5s ease-out; }
    @keyframes hang { 0%, 100% { transform: rotate(-3deg); } 50% { transform: rotate(3deg); } }
    @keyframes swing { 0% { transform: none; } 14% { transform: rotate(24deg); } 32% { transform: rotate(-17deg); } 50% { transform: rotate(11deg); } 68% { transform: rotate(-6deg); } 84% { transform: rotate(3deg); } 100% { transform: none; } }
    @media (prefers-reduced-motion: reduce) { :host { transition: none; } img, :host-context(.connect-link:hover) img { animation: none; } }
  `
})
export class SeasonSocialComponent {
  readonly at = input(0);
  protected readonly name = computed(() => SOCIALS[this.at()] ?? SOCIALS[0]);
}

/**
 * Stands on the "back to top" button and takes off with the page when it is pressed: a firework until the
 * holiday ends, a paper aeroplane on the first working day.
 */
@Component({
  selector: 'app-season-rocket',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', '[class.gone]': 'gone()', '[class.paper]': 'paper()' },
  template: `
    <img class="ready" [src]="art().src" alt="" [attr.width]="art().width" [attr.height]="art().height">
    <div #flight class="flight" popover="manual"><img [src]="art().src" alt="" [attr.width]="art().width" [attr.height]="art().height">@if (!paper()) { <i></i> }</div>
  `,
  styles: `
    :host { position: absolute; inset: 0; pointer-events: none; }
    img { display: block; height: 100%; width: auto; }
    .ready { position: absolute; left: 50%; bottom: 6px; height: 52px; translate: -50% 0; transform-origin: 50% 100%; transition: opacity .3s, transform .5s cubic-bezier(.3, 1.6, .5, 1); }
    :host(.paper) .ready { height: 38px; bottom: 9px; }
    :host-context(.back-to-top:hover) .ready { animation: shake .16s linear infinite; }
    :host(.gone) .ready { opacity: 0; transform: translateY(14px) scale(.4); transition: none; }
    .flight { position: fixed; inset: auto; height: 52px; margin: 0; padding: 0; border: 0; background: none; overflow: visible; pointer-events: none; }
    :host(.paper) .flight { height: 38px; }
    .flight i { position: absolute; left: 50%; top: 74%; width: 16px; height: 74px; margin-left: -8px; border-radius: 50% 50% 50% 50% / 14% 14% 86% 86%; background: linear-gradient(#fff6c9, #ffb52b 26%, rgba(255, 90, 31, .75) 52%, transparent); transform-origin: 50% 0; animation: burn .09s linear infinite alternate; }
    @keyframes shake { 0%, 100% { transform: rotate(-1.6deg); } 50% { transform: rotate(1.6deg) translateY(-1px); } }
    @keyframes burn { from { transform: scale(.8, .75); } to { transform: scale(1.1, 1.1); } }
    @media (prefers-reduced-motion: reduce) { .ready, :host-context(.back-to-top:hover) .ready { animation: none; transition: none; } }
  `
})
export class SeasonRocketComponent implements AfterViewInit {
  private readonly season = inject(SeasonService);
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly flight = viewChild.required<ElementRef<HTMLElement>>('flight');

  protected readonly paper = computed(() => trimsFor(this.season.day())?.bus === 'office');
  protected readonly art = computed(() => this.paper() ? { src: 'assets/season/paper-plane.webp', width: 76, height: 120 } : { src: 'assets/season/skyrocket.webp', width: 32, height: 200 });
  protected readonly gone = signal(false);

  ngAfterViewInit(): void {
    const pad = this.host.closest('button');
    if (!pad) return;
    pad.classList.add('pad');
    this.zone.runOutsideAngular(() => {
      const launch = () => this.launch(pad);
      pad.addEventListener('click', launch);
      this.destroyRef.onDestroy(() => { pad.classList.remove('pad'); pad.removeEventListener('click', launch); });
    });
  }

  private async launch(pad: HTMLElement): Promise<void> {
    const flight = this.flight().nativeElement;
    if (this.gone() || prefersStill() || !flight.showPopover || !flight.animate) return;
    // Drawn above the page, so it can leave the footer. Sizes are divided by the page's own CSS zoom.
    const from = pad.getBoundingClientRect(), zoom = from.width / pad.offsetWidth || 1;
    this.gone.set(true);
    flight.showPopover();
    flight.style.left = `${(from.left + from.width / 2) / zoom - flight.offsetWidth / 2}px`;
    flight.style.top = `${(from.bottom - 6) / zoom - flight.offsetHeight}px`;
    const rise = from.top - innerHeight * .24, drift = Math.min(0, innerWidth * .5 - from.left) * .5;
    const trip = flight.animate([
      { transform: 'none', easing: 'ease-in' },
      { transform: `translate(${drift * .25 / zoom}px, ${-rise * .3 / zoom}px) rotate(-4deg) scale(1.3)`, offset: .45, easing: 'ease-out' },
      { transform: `translate(${drift / zoom}px, ${-rise / zoom}px) rotate(-14deg) scale(1.55)` }
    ], { duration: 1150, fill: 'forwards' });
    this.destroyRef.onDestroy(() => trip.cancel());
    await trip.finished.catch(() => undefined);
    if (trip.playState !== 'finished') return;
    this.season.bursts.set({ x: from.left + from.width / 2 + drift, y: innerHeight * .24 });
    flight.hidePopover();
    trip.cancel();
    setTimeout(() => this.gone.set(false), 1200);
  }
}

/** Splits the turn of a year into what stays and what changes. */
export function turnOf(year: number): { stem: string; years: [string, string] } {
  const old = String(year - 1), now = String(year), same = [...now].findIndex((digit, i) => digit !== old[i]);
  return { stem: now.slice(0, same), years: [old.slice(same), now.slice(same)] };
}

/** The year on the copyright line is a card that turns. It waits for midnight, then turns in front of the reader. */
@Component({
  selector: 'app-season-year',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', '[class.turned]': 'turned()', '[class.waiting]': '!due()' },
  template: `{{ stem() }}<span class="card"><b>{{ years()[0] }}</b><b class="new">{{ years()[1] }}</b></span>`,
  styles: `
    :host { position: absolute; left: 0; top: 0; color: var(--tx); white-space: nowrap; }
    .card { position: relative; display: inline-block; border-radius: 2px; background: var(--glass2); box-shadow: 0 0 0 1.5px var(--gbrd2); perspective: 60px; }
    b { display: inline-block; font-weight: inherit; backface-visibility: hidden; transition: transform .7s cubic-bezier(.4, 1.5, .5, 1); }
    .new { position: absolute; left: 0; right: 0; text-align: center; color: #ffc21a; transform: rotateX(180deg); }
    :host-context(.thm-light) .new { color: #9a5b00; }
    :host(.turned) b { transform: rotateX(-180deg); }
    :host(.turned) .new { transform: rotateX(0deg); }
    :host-context(.copyright:hover).waiting b:not(.new) { animation: peep 1.1s ease-in-out; }
    @keyframes peep { 0%, 100% { transform: none; } 45% { transform: rotateX(-62deg); } 60% { transform: rotateX(-48deg); } 72% { transform: rotateX(-66deg); } }
    @media (prefers-reduced-motion: reduce) { b { transition: none; animation: none !important; } }
  `
})
export class SeasonYearComponent implements AfterViewInit {
  private readonly season = inject(SeasonService);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly destroyRef = inject(DestroyRef);
  private readonly seen = signal(false);
  /** The digits that both years share, and the ones that change: 6 to 7, or 29 to 30. */
  private readonly turning = computed(() => { const year = this.season.festive()?.year ?? Number(this.season.day().slice(0, 4)); return turnOf(year); });
  protected readonly stem = computed(() => this.turning().stem);
  protected readonly years = computed(() => this.turning().years);
  protected readonly due = computed(() => this.season.day().slice(5, 7) === '01');
  protected readonly turned = computed(() => this.due() && this.seen());

  ngAfterViewInit(): void {
    this.host.closest('.year')?.classList.add('card-year');
    if (typeof IntersectionObserver !== 'function') { this.seen.set(true); return; }
    const watch = new IntersectionObserver(entries => {
      if (!entries.at(-1)!.isIntersecting) return;
      watch.disconnect();
      const wait = setTimeout(() => this.seen.set(true), 700);
      this.destroyRef.onDestroy(() => clearTimeout(wait));
    }, { threshold: 1 });
    watch.observe(this.host);
    this.destroyRef.onDestroy(() => watch.disconnect());
  }
}

import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, NgZone, computed, inject } from '@angular/core';
import { SeasonService } from '../core/services/season.service';
import { prefersStill, trimsFor } from './trims';

/** Two wooden pegs, each pinching the rope and the edge of the card together: the handles above, the jaws over the card. */
@Component({
  selector: 'app-season-pegs',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
  template: `<span><i></i><img src="assets/season/peg.webp" alt="" width="60" height="200" loading="lazy"></span><span><i></i><img src="assets/season/peg.webp" alt="" width="60" height="200" loading="lazy"></span>`,
  styles: `
    :host { position: absolute; left: 12%; right: 12%; top: -42px; z-index: 3; display: flex; justify-content: space-between; pointer-events: none; }
    span { position: relative; width: 17px; height: 57px; transform-origin: 50% 37px; }
    span:first-child { transform: rotate(-2.5deg); } span:last-child { transform: rotate(3.5deg); }
    img { position: relative; display: block; width: 100%; height: 100%; filter: drop-shadow(1px 2px 1.5px rgba(0, 0, 0, .45)); }
    /* Where the jaws press: the card sinks a little under them, and the peg throws its shadow on it. */
    i { position: absolute; left: -11px; right: -13px; top: 41px; height: 32px; background: radial-gradient(50% 62% at 52% 26%, rgba(10, 14, 30, .36), rgba(10, 14, 30, .12) 52%, transparent); }
    @media print { :host { display: none; } }
  `
})
export class SeasonPegsComponent {}

/** One length of three-strand rope. It repeats every 48 px. */
const LAY = 48;
const STRANDS = Array.from({ length: 7 }, (_, i) => `<path d='M${i * 8 - 5} 6.5 q3.500 -.5 5 -3 t5 -3' stroke='url(%23s)' stroke-width='4.600' fill='none' stroke-linecap='round'/><path d='M${i * 8 - 1.200} 6.500 q3.500 -.5 5 -3 t5 -3' stroke='%23573c19' stroke-width='.8' fill='none' opacity='.75'/>`).join('');
const ROPE = `url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='${LAY}' height='7' viewBox='0 0 ${LAY} 7'><defs><linearGradient id='s' gradientUnits='userSpaceOnUse' x1='0' y1='0' x2='0' y2='7'><stop offset='0' stop-color='%23f3e2bd'/><stop offset='.45' stop-color='%23d5b67d'/><stop offset='1' stop-color='%23896331'/></linearGradient></defs><rect width='${LAY}' height='7' fill='%23a98349'/>${STRANDS}</svg>")`;

/** How the cards answer a pull: how far they trail for each px a frame, how stiff the swing is and how soon it dies. */
const TRAIL = .16, MOST = 2.6, STIFF = 95, DAMP = 7.5;

/**
 * A washing line, with the fairy lights on a wire of their own above it. The rope runs with the cards, as a line on
 * pulleys does, so a peg never slides along it. The cards are held at two points, so a pull cannot turn them: their
 * lower edge trails behind and swings back.
 */
@Component({
  selector: 'app-season-line',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
  template: `<span class="wire"></span>@for (c of bulbs(); track $index) { <i [style.--c]="c" [style.--i]="$index"></i> }<span class="line"><span class="rope" [style.background-image]="rope"></span></span>`,
  styles: `
    :host { position: absolute; left: 24px; right: 24px; margin-top: -6px; z-index: 0; display: flex; justify-content: space-around; pointer-events: none; }
    .wire, .line { position: absolute; left: -100vw; right: -100vw; }
    .wire { top: 0; height: 1.5px; background: #2f4a39; opacity: .8; }
    .line { top: 55px; height: 7px; overflow: clip; overflow-clip-margin: 6px; filter: drop-shadow(0 2px 2px rgba(0, 0, 0, .45)); }
    .rope { position: absolute; inset: 0 -48px 0 0; background-size: 48px 7px; }
    i { position: relative; width: 11px; height: 15px; margin-top: 2px; border-radius: 44% 44% 55% 55%; background: radial-gradient(circle at 40% 60%, #fff, var(--c) 62%); box-shadow: 0 2px 15px 3px var(--c); transform-origin: 50% 0; animation: twinkle 2.6s ease-in-out calc(var(--i) * -.37s) infinite alternate; }
    @keyframes twinkle { 0%, 55% { opacity: 1; transform: rotate(-7deg); } 100% { opacity: .45; transform: rotate(7deg); } }
    @media (max-width: 599px) { i:nth-of-type(even) { display: none; } }
    @media (prefers-reduced-motion: reduce) { i { animation: none; } }
    @media print { :host { display: none; } }
  `
})
export class SeasonLineComponent implements AfterViewInit {
  private readonly season = inject(SeasonService);
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  protected readonly rope = ROPE;
  protected readonly bulbs = computed(() => { const b = trimsFor(this.season.day())?.bulbs ?? []; return b.length ? Array.from({ length: 14 }, (_, i) => b[i % b.length]) : []; });

  ngAfterViewInit(): void {
    const track = this.host.closest('section')?.querySelector<HTMLElement>('.t-track'), rope = this.host.querySelector<HTMLElement>('.rope');
    if (!track || !rope) return;
    this.zone.runOutsideAngular(() => {
      const still = prefersStill(), abort = new AbortController(), on = { signal: abort.signal, passive: true };
      let raf = 0, last = 0, from = track.scrollLeft, lean = 0, speed = 0;
      const swing = (now: number) => {
        raf = 0;
        const at = track.scrollLeft, s = Math.min(.04, last ? (now - last) / 1000 : .016), pull = Math.max(-MOST, Math.min(MOST, (at - from) / (s * 60) * TRAIL));
        last = now; from = at;
        rope.style.transform = `translateX(${-(((at % LAY) + LAY) % LAY)}px)`;
        if (still) return;
        speed += ((pull - lean) * STIFF - speed * DAMP) * s;
        lean += speed * s;
        const rest = Math.abs(lean) < .02 && Math.abs(speed) < .1 && !pull;
        if (rest) lean = speed = last = 0;
        const pose = rest ? '' : `perspective(1100px) rotateX(${(lean * 1.3).toFixed(3)}deg) skewX(${lean.toFixed(3)}deg)`;
        for (const card of track.querySelectorAll<HTMLElement>('.t-card')) card.style.transform = pose;
        if (!rest) raf = requestAnimationFrame(swing);
      };
      const nudge = (e: Event) => {
        const card = (e.target as Element).closest?.('.t-card'), before = (e as PointerEvent).relatedTarget as Node | null;
        if (!card || raf || (before && card.contains(before)) || card.getAnimations().length) return;
        card.animate([0, -7, 5, -3.2, 1.6, 0].map(a => ({ transform: `perspective(1100px) rotateX(${a}deg)` })), { duration: 1700, easing: 'ease-in-out' });
      };
      track.addEventListener('scroll', () => { raf ||= requestAnimationFrame(swing); }, on);
      if (!still) track.addEventListener('pointerover', nudge, on);
      this.destroyRef.onDestroy(() => { abort.abort(); cancelAnimationFrame(raf); });
    });
  }
}

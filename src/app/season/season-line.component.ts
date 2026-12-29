import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, NgZone, computed, inject } from '@angular/core';
import { SeasonService } from '../core/services/season.service';
import { prefersStill, trimsFor } from './trims';

/** Two wooden pegs that hold a card on the line. */
@Component({
  selector: 'app-season-pegs',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
  template: `<img src="assets/season/peg.webp" alt="" width="34" height="110" loading="lazy"><img src="assets/season/peg.webp" alt="" width="34" height="110" loading="lazy">`,
  styles: `
    :host { position: absolute; left: 13%; right: 13%; top: -29px; z-index: 3; display: flex; justify-content: space-between; pointer-events: none; }
    img { width: 14px; height: 45px; filter: drop-shadow(0 3px 3px rgba(0, 0, 0, .4)); }
    img:first-child { rotate: -4deg; } img:last-child { rotate: 5deg; }
    @media print { :host { display: none; } }
  `
})
export class SeasonPegsComponent {}

/** A washing line with lights on it. The recommendations hang from it and swing as they are pulled along. */
@Component({
  selector: 'app-season-line',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
  template: `<span class="rope"></span>@for (c of bulbs(); track $index) { <i [style.--c]="c" [style.--i]="$index"></i> }`,
  styles: `
    :host { position: absolute; left: 24px; right: 24px; margin-top: 23px; z-index: 0; display: flex; justify-content: space-around; pointer-events: none; }
    .rope { position: absolute; left: -100vw; right: -100vw; top: 0; height: 3px; border-radius: 3px; background: repeating-linear-gradient(115deg, #e7d2a6 0 5px, #a98c58 5px 8px); box-shadow: 0 2px 3px rgba(0, 0, 0, .35); }
    i { position: relative; width: 11px; height: 15px; margin-top: 3px; border-radius: 44% 44% 55% 55%; background: radial-gradient(circle at 40% 60%, #fff, var(--c) 62%); box-shadow: 0 2px 15px 3px var(--c); transform-origin: 50% 0; animation: twinkle 2.6s ease-in-out calc(var(--i) * -.37s) infinite alternate; }
    @keyframes twinkle { 0%, 55% { opacity: 1; transform: rotate(-7deg); } 100% { opacity: .45; transform: rotate(7deg); } }
    @media (prefers-reduced-motion: reduce) { i { animation: none; } }
    @media print { :host { display: none; } }
  `
})
export class SeasonLineComponent implements AfterViewInit {
  private readonly season = inject(SeasonService);
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  protected readonly bulbs = computed(() => { const b = trimsFor(this.season.day())?.bulbs ?? []; return b.length ? Array.from({ length: 14 }, (_, i) => b[i % b.length]) : []; });

  ngAfterViewInit(): void {
    const track = this.host.closest('section')?.querySelector<HTMLElement>('.t-track');
    if (!track || prefersStill()) return;
    this.zone.runOutsideAngular(() => {
      let last = track.scrollLeft, wait: ReturnType<typeof setTimeout> | undefined, settle: ReturnType<typeof setTimeout> | undefined;
      const pulled = () => {
        wait ??= setTimeout(() => {
          wait = undefined;
          const speed = track.scrollLeft - last;
          last = track.scrollLeft;
          track.style.setProperty('--sway', String(Math.max(-3.2, Math.min(3.2, speed / 26))));
          clearTimeout(settle);
          settle = setTimeout(() => track.style.setProperty('--sway', '0'), 160);
        }, 100);
      };
      const nudge = (e: Event) => {
        const card = (e.target as Element).closest?.('.t-card'), from = (e as PointerEvent).relatedTarget as Node | null;
        if (!card || (from && card.contains(from)) || card.getAnimations().some(a => !(a instanceof CSSTransition))) return;
        const left = (e as PointerEvent).clientX < card.getBoundingClientRect().left + card.getBoundingClientRect().width / 2 ? 1 : -1;
        card.animate([0, -2.6, 2, -1.3, .7, 0].map(a => ({ transform: `rotate(${a * left}deg)` })), { duration: 1500, easing: 'ease-in-out' });
      };
      track.addEventListener('scroll', pulled, { passive: true });
      track.addEventListener('pointerover', nudge, { passive: true });
      this.destroyRef.onDestroy(() => { track.removeEventListener('scroll', pulled); track.removeEventListener('pointerover', nudge); clearTimeout(wait); clearTimeout(settle); });
    });
  }
}

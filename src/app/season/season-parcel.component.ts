import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, NgZone, computed, inject, input } from '@angular/core';
import { SeasonService } from '../core/services/season.service';
import { uiScale } from '../core/utils/ui-scale';
import { prefersStill, trimsFor } from './trims';

export interface Stop { x: number; y: number }

/** Keyframes for a parcel that hops from one step to the next and lands on the last. */
export function route(stops: readonly Stop[], hop: number): Keyframe[] {
  const frames: Keyframe[] = [], legs = stops.length - 1;
  stops.forEach(({ x, y }, i) => {
    frames.push({ transform: `translate(${x}px, ${y}px) rotate(0deg) scale(1.08, .9)`, offset: legs ? i / legs : 1, easing: 'cubic-bezier(.2, .7, .5, 1)' });
    if (i === legs) return;
    const next = stops[i + 1];
    frames.push({ transform: `translate(${(x + next.x) / 2}px, ${(y + next.y) / 2 - hop}px) rotate(${i % 2 ? -9 : 9}deg) scale(1)`, offset: (i + .5) / legs, easing: 'cubic-bezier(.5, 0, .8, .4)' });
  });
  return frames;
}

/** Every project was delivered. A parcel hops down its pipeline to prove it, each time it is seen. */
@Component({
  selector: 'app-season-parcel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
  template: `@if (bit(); as b) { <img [src]="'assets/season/bit-' + b.name + '.webp'" alt="" [attr.width]="b.width" [attr.height]="b.height" loading="lazy"> }`,
  styles: `
    :host { position: absolute; left: 0; top: 0; z-index: 2; opacity: 0; pointer-events: none; }
    img { position: absolute; left: 0; bottom: 0; width: auto; height: 34px; translate: -50% 0; transform-origin: 50% 100%; filter: drop-shadow(0 4px 4px rgba(0, 0, 0, .35)); }
    @media (max-width: 1024px) { img { height: 27px; max-width: 30px; object-fit: contain; object-position: 50% 100%; } }
    @media print { :host { display: none; } }
  `
})
export class SeasonParcelComponent implements AfterViewInit {
  readonly at = input(0);
  private readonly season = inject(SeasonService);
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  protected readonly bit = computed(() => { const b = trimsFor(this.season.day())?.bits; return b ? b[(this.at() * 3 + 3) % b.length] : null; });

  ngAfterViewInit(): void {
    const rail = this.host.closest('.fp-rail');
    if (!rail) return;
    this.zone.runOutsideAngular(() => {
      let run: Animation | undefined;
      const seen = new IntersectionObserver(([e]) => { if (e.isIntersecting) { run?.cancel(); run = this.travel(rail); } }, { threshold: .6 });
      const again = () => { if (run?.playState === 'finished') { run.cancel(); run = this.travel(rail); } };
      const place = () => { if (run?.playState === 'finished') { run.cancel(); run = this.travel(rail, 1); } };
      seen.observe(rail);
      rail.addEventListener('pointerenter', again);
      addEventListener('resize', place, { passive: true });
      this.destroyRef.onDestroy(() => { seen.disconnect(); rail.removeEventListener('pointerenter', again); removeEventListener('resize', place); run?.cancel(); });
    });
  }

  private travel(rail: Element, time = 0): Animation | undefined {
    const home = this.host.offsetParent?.getBoundingClientRect(), markers = [...rail.querySelectorAll('.fp-rail-marker')], z = uiScale();
    if (!home || !markers.length) return undefined;
    const stops = markers.map(m => { const b = m.getBoundingClientRect(); return { x: (b.left + b.width / 2 - home.left) / z, y: (b.top - home.top) / z + 2 }; });
    this.host.style.opacity = '1';
    return this.host.animate(route(stops, 13), { duration: time || (prefersStill() ? 1 : 420 * stops.length), delay: time || prefersStill() ? 0 : 350, fill: 'both' });
  }
}

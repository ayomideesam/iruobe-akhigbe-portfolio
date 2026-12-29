import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, NgZone, computed, inject, input, signal } from '@angular/core';
import { SeasonService } from '../core/services/season.service';
import { prefersStill, trimsFor } from './trims';

/** A wire of small lights along the rule of a heading. It comes on from left to right when the section is reached. */
@Component({
  selector: 'app-season-rule',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', '[class.on]': 'on()' },
  template: `@for (colour of bulbs(); track $index) { <i [style.--c]="colour" [style.--i]="$index"></i> }`,
  styles: `
    :host { position: absolute; left: 0; right: 0; bottom: -4px; display: flex; justify-content: space-between; z-index: 1; pointer-events: none; }
    i { width: 7px; height: 7px; border-radius: 50%; background: radial-gradient(circle at 38% 34%, #fff, var(--c) 55%); box-shadow: 0 0 9px 1px var(--c); opacity: 0; transform: scale(.2); transition: opacity .3s calc(var(--i) * 38ms), transform .45s cubic-bezier(.3, 2, .5, 1) calc(var(--i) * 38ms); }
    :host(.on) i { opacity: 1; transform: none; }
    @media (prefers-reduced-motion: reduce) { i { transition: none; } }
  `
})
export class SeasonRuleComponent implements AfterViewInit {
  readonly count = input(9);
  private readonly season = inject(SeasonService);
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  protected readonly on = signal(false);
  protected readonly bulbs = computed(() => { const b = trimsFor(this.season.day())?.bulbs ?? []; return b.length ? Array.from({ length: this.count() }, (_, i) => b[i % b.length]) : []; });

  ngAfterViewInit(): void {
    const heading = this.host.closest('app-season')?.parentElement;
    if (!heading) return;
    this.zone.runOutsideAngular(() => {
      const chase = () => {
        if (prefersStill() || !this.on()) return;
        this.host.querySelectorAll('i').forEach((bulb, i) => bulb.animate?.([{ transform: 'none' }, { transform: 'translateY(-4px) scale(1.7)', offset: .35 }, { transform: 'none' }], { duration: 420, delay: i * 32 }));
      };
      let wait: ReturnType<typeof setTimeout> | undefined;
      const seen = new IntersectionObserver(([e]) => { if (e.isIntersecting) { seen.disconnect(); wait = setTimeout(() => this.on.set(true), 350); } }, { rootMargin: '0px 0px -12% 0px' });
      seen.observe(heading);
      heading.addEventListener('pointerenter', chase);
      this.destroyRef.onDestroy(() => { seen.disconnect(); clearTimeout(wait); heading.removeEventListener('pointerenter', chase); });
    });
  }
}

import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, NgZone, computed, inject, signal } from '@angular/core';
import { SeasonService } from '../core/services/season.service';
import { trimsFor } from './trims';

/** How many of `bulbs` are on when the page is `progress` (0 to 1) of the way down. */
export function litBulbs(progress: number, bulbs: number): number {
  return Math.round(Math.max(0, Math.min(1, progress)) * bulbs);
}

/**
 * Fairy lights along the bottom of the nav. They come on one by one as the page is read, so they
 * double as a progress bar, and twinkle once the reader reaches the end.
 */
@Component({
  selector: 'app-season-lights',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', '[class.shown]': 'shown()', '[class.done]': 'lit() === count()' },
  template: `@for (colour of bulbs(); track $index) { <i [class.on]="$index < lit()" [style.--c]="colour" [style.--i]="$index"><b></b></i> }`,
  styles: `
    :host { position: absolute; left: 16px; right: 16px; top: 100%; height: 24px; display: flex; pointer-events: none; opacity: 0; transition: opacity .4s; }
    :host.shown { opacity: 1; }
    i { position: relative; flex: 1; }
    /* one swag of wire */
    i::before { content: ''; position: absolute; inset: -9px 0 auto; height: 16px; border-bottom: 1.5px solid #2f5d43; border-radius: 0 0 50% 50% / 0 0 100% 100%; }
    b { position: absolute; left: 50%; top: 6px; width: 8px; height: 11px; margin-left: -4px; border-radius: 45% 45% 50% 50% / 35% 35% 65% 65%;
      background: color-mix(in srgb, var(--c) 38%, #20242e); border-top: 3px solid #274a37; box-sizing: border-box; }
    b::before, b::after { content: ''; position: absolute; opacity: 0; transition: opacity .3s, transform .45s cubic-bezier(.34, 1.7, .5, 1); pointer-events: none; }
    b::before { inset: -10px; border-radius: 50%; background: radial-gradient(circle, var(--c), transparent 66%); transform: scale(.3); }
    b::after { inset: 0; border-radius: inherit; background: radial-gradient(circle at 50% 45%, #fff, var(--c) 62%); transform: scale(.6); }
    .on b::before { opacity: .55; transform: none; }
    .on b::after { opacity: 1; transform: none; }
    :host.done b::before { animation: twinkle 1.5s ease-in-out calc(var(--i) * -.37s) infinite; }
    @keyframes twinkle { 50% { opacity: .12; transform: scale(.7); } }
    @media print { :host { display: none; } }
  `
})
export class SeasonLightsComponent implements AfterViewInit {
  private readonly season = inject(SeasonService);
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected readonly count = signal(0);
  protected readonly lit = signal(0);
  /** At the top of the page the garland hangs here, so the lights wait until it has scrolled away. */
  protected readonly shown = signal(false);
  protected readonly bulbs = computed(() => {
    const colours = trimsFor(this.season.day())?.bulbs ?? [];
    return colours.length ? Array.from({ length: this.count() }, (_, i) => colours[i % colours.length]) : [];
  });

  ngAfterViewInit(): void {
    this.zone.runOutsideAngular(() => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      const read = () => {
        timer = undefined;
        const page = document.documentElement;
        this.shown.set(scrollY > 110);
        this.lit.set(litBulbs(scrollY / Math.max(1, page.scrollHeight - innerHeight), this.count()));
      };
      const scrolled = () => { timer ??= setTimeout(read, 100); };
      const sized = new ResizeObserver(([entry]) => {
        this.count.set(Math.max(6, Math.round(entry.contentRect.width / 42)));
        read();
      });
      sized.observe(this.host);
      addEventListener('scroll', scrolled, { passive: true });
      this.destroyRef.onDestroy(() => { clearTimeout(timer); sized.disconnect(); removeEventListener('scroll', scrolled); });
    });
  }
}

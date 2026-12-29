import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, NgZone, computed, inject, signal, viewChild } from '@angular/core';
import { SeasonService } from '../core/services/season.service';
import { Trims, prefersStill, trimsFor } from './trims';

/** What the bulbs hang from, and which cells of nav-bulbs.webp are strung on it, in the order of `Trims.bulbs`. */
export const STRINGS: Record<Trims['sparks'], { garland: string; height: number; cells: readonly number[] }> = {
  stars: { garland: 'pine', height: 70, cells: [0, 1, 2, 3] },
  fireworks: { garland: 'tinsel', height: 61, cells: [4, 5] },
  notes: { garland: 'cable', height: 70, cells: [6, 7] }
};
const STAR = 4, CELLS = 8, GOLD = '#ffc94d', THICK = 25, SAG = 9;

/** How many of `bulbs` are on when the page is `progress` (0 to 1) of the way down. */
export function litBulbs(progress: number, bulbs: number): number {
  return Math.round(Math.max(0, Math.min(1, progress)) * bulbs);
}

/**
 * Glass bulbs on a garland along the bottom of the nav. They strike one by one as the page is read and go out on
 * the way back up, so they double as a progress bar. The last one is a star: it lights when the page is finished.
 */
@Component({
  selector: 'app-season-lights',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', '[class.shown]': 'shown()', '[class.done]': 'count() > 0 && lit() === count()' },
  template: `
    @for (bulb of bulbs(); track $index) {
      <i [class.on]="$index < lit()" [class.last]="$last" [class.here]="$index === lit() - 1" [style.--c]="bulb.colour" [style.--x]="bulb.at" [style.--i]="$index">
        <span><u></u><b class="off"></b><b class="lit"></b></span>
      </i>
    }
    <canvas #canvas></canvas>
  `,
  styles: `
    :host { --w: 27px; --h: 42px; position: absolute; left: 12px; right: 12px; top: 100%; height: 62px; margin-top: -9px; display: flex; pointer-events: none; opacity: 0; transform: translateY(-14px); transition: opacity .4s, transform .6s cubic-bezier(.3, 1.5, .5, 1); }
    :host.shown { opacity: 1; transform: none; }
    canvas { position: absolute; left: 0; top: 0; width: 100%; height: 40px; filter: drop-shadow(0 3px 3px rgba(0, 0, 0, .38)); }
    i { position: relative; flex: 1; }
    span { position: absolute; left: 50%; top: 15px; width: var(--w); height: var(--h); margin-left: calc(var(--w) / -2); transform-origin: 50% 0;
      transform: rotate(calc(var(--sway, 0) * 1deg)); transition: transform 1.1s cubic-bezier(.3, 2.1, .45, 1) calc(var(--i) * 9ms); }
    b { position: absolute; inset: 0; background: url('/assets/season/nav-bulbs.webp') calc(var(--x) * 100% / 7) 0 / 800% 200%; }
    b.off { background-position-y: 100%; }
    /* Goes out slowly, the way a filament cools. */
    .lit { opacity: 0; transition: opacity .7s ease-out; }
    u { position: absolute; left: 50%; top: 58%; width: 92px; height: 92px; margin: -46px; border-radius: 50%; background: radial-gradient(circle, color-mix(in srgb, var(--c) 78%, #fff) 0, color-mix(in srgb, var(--c) 58%, transparent) 20%, color-mix(in srgb, var(--c) 20%, transparent) 44%, transparent 68%); opacity: 0; transform: scale(.3); transition: opacity .6s, transform .6s; }
    .on .lit { opacity: 1; animation: strike .5s linear; }
    .on u { opacity: .6; transform: none; transition: opacity .25s .1s, transform .5s cubic-bezier(.3, 1.8, .5, 1) .1s; }
    /* The bulb the reader has just reached burns brighter. */
    .here u { opacity: .95; transform: scale(1.2); }
    .last span { --w: 40px; --h: 62px; top: 11px; }
    .last u { width: 150px; height: 150px; margin: -75px; }
    :host.done .lit { animation: chase 1.6s ease-in-out calc(var(--i) * -.2s) infinite; }
    :host.done .last .lit { animation: none; }
    :host.done .last span { animation: arrive .9s cubic-bezier(.3, 1.6, .5, 1); }
    @keyframes strike { 0% { opacity: 0; } 12% { opacity: 1; } 24% { opacity: .15; } 40% { opacity: .9; } 52% { opacity: .35; } 100% { opacity: 1; } }
    @keyframes chase { 0%, 55%, 100% { opacity: 1; } 78% { opacity: .1; } }
    @keyframes arrive { 0% { transform: scale(1); } 35% { transform: scale(1.4) rotate(14deg); } 100% { transform: none; } }
    @media (max-width: 767px) { :host { --w: 22px; --h: 34px; left: 8px; right: 8px; } .last span { --w: 32px; --h: 50px; } u { width: 70px; height: 70px; margin: -35px; } }
    @media (prefers-reduced-motion: reduce) { :host, span, .lit, u { transition: none; } .on .lit, :host.done .lit, :host.done .last span { animation: none; } }
    @media print { :host { display: none; } }
  `
})
export class SeasonLightsComponent implements AfterViewInit {
  private readonly season = inject(SeasonService);
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');

  protected readonly count = signal(0);
  protected readonly lit = signal(0);
  /** At the top of the page the garland hangs here, so the lights wait until it has scrolled away. */
  protected readonly shown = signal(false);
  protected readonly bulbs = computed(() => {
    const trims = trimsFor(this.season.day()), n = this.count();
    if (!trims) return [];
    const { cells } = STRINGS[trims.sparks];
    return Array.from({ length: n }, (_, i) => i === n - 1 ? { at: STAR, colour: GOLD } : { at: cells[i % cells.length], colour: trims.bulbs[i % trims.bulbs.length] });
  });

  ngAfterViewInit(): void {
    this.zone.runOutsideAngular(() => {
      const still = prefersStill();
      let timer: ReturnType<typeof setTimeout> | undefined, step: ReturnType<typeof setTimeout> | undefined, rest: ReturnType<typeof setTimeout> | undefined;
      let target = 0, from = scrollY, celebrated = false;
      // A long jump lights them one after another, never all at once.
      const next = () => {
        step = undefined;
        const lit = this.lit();
        if (lit === target) return;
        this.lit.set(still ? target : lit + Math.sign(target - lit));
        if (this.lit() === this.count() && !celebrated) { celebrated = true; this.finish(); }
        step = setTimeout(next, 30);
      };
      const read = () => {
        timer = undefined;
        const page = document.documentElement, progress = scrollY / Math.max(1, page.scrollHeight - innerHeight), moved = scrollY - from;
        from = scrollY;
        this.shown.set(scrollY > 110);
        target = litBulbs(progress, this.count());
        if (progress < .8) celebrated = false;
        step ??= setTimeout(next, 0);
        if (still || !moved) return;
        // The scroll is the wind.
        this.host.style.setProperty('--sway', String(Math.max(-24, Math.min(24, moved * .12)).toFixed(1)));
        clearTimeout(rest);
        rest = setTimeout(() => this.host.style.setProperty('--sway', '0'), 130);
      };
      const scrolled = () => { timer ??= setTimeout(read, 100); };
      const sized = new ResizeObserver(([entry]) => {
        const { width } = entry.contentRect;
        this.count.set(Math.max(6, Math.round(width / (width < 700 ? 44 : 54))));
        void this.drape(width);
        read();
      });
      sized.observe(this.host);
      addEventListener('scroll', scrolled, { passive: true });
      this.destroyRef.onDestroy(() => { clearTimeout(timer); clearTimeout(step); clearTimeout(rest); sized.disconnect(); removeEventListener('scroll', scrolled); });
    });
  }

  /** Reaching the end of the page sets the star off. */
  private finish(): void {
    const star = this.host.querySelector('.last span')?.getBoundingClientRect();
    if (star && scrollY > 110) this.season.bursts.set({ x: star.left + star.width / 2, y: star.top + star.height * .6 });
  }

  /** Lays the garland along the swags: thin slices of one straight strand, each dropped by the depth of the sag. */
  private async drape(width: number): Promise<void> {
    const trims = trimsFor(this.season.day()), canvas = this.canvas().nativeElement, count = this.count();
    if (!trims || !width) return;
    const { garland, height } = STRINGS[trims.sparks], img = new Image();
    img.src = `assets/season/nav-${garland}.webp`;
    try { await img.decode(); } catch { return; }
    const ctx = canvas.getContext('2d'), dpr = Math.min(devicePixelRatio || 1, 2);
    if (!ctx || count !== this.count()) return;
    canvas.width = Math.round(width * dpr); canvas.height = 40 * dpr;
    ctx.scale(dpr, dpr);
    const scale = THICK / height, tile = 760 * scale, swag = width / count;
    for (let x = 0; x < width; x++) {
      // Every other length is mirrored, so the ends always meet.
      const along = x % tile, at = Math.floor(x / tile) % 2 ? tile - along - 1 : along;
      ctx.drawImage(img, Math.max(0, at / scale), 0, 1 / scale, height, x, 1 + Math.sin(x % swag / swag * Math.PI) * SAG, 1.15, THICK);
    }
  }
}

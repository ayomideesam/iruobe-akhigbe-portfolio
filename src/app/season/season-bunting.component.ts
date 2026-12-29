import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, NgZone, computed, inject, input } from '@angular/core';
import { SeasonService } from '../core/services/season.service';
import { prefersStill, trimsFor } from './trims';

/** Thread colour that reads on each cloth in bunting.webp: velvet, ankara, aso-oke, adire, linen, purple. */
const THREAD = ['#ffe2a0', '#ffe9b0', '#6d1226', '#ffffff', '#b3162d', '#f3eaff'];

/**
 * December bunting, the way a Lagos street strings it from house to house, sewn from the cloths worn to
 * the parties. One swag a word. Hangs above its parent, and a pointer brushing past sets a flag flapping.
 */
@Component({
  selector: 'app-season-bunting',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', '[style.--slots]': 'line().slots' },
  template: `
    <div class="line">
    <svg viewBox="0 0 100 100" preserveAspectRatio="none">
      <path class="rope" [attr.d]="line().rope" /><path class="twist" [attr.d]="line().rope" />
    </svg>
    @for (b of line().bulbs; track $index) {
      <i [style.left.%]="b.x" [style.--drop]="b.drop" [style.--tint]="b.tint" [style.--n]="$index"></i>
    }
    @for (f of line().flags; track $index) {
      <span class="flag" [style.left.%]="f.x" [style.--drop]="f.drop" [style.--lean]="f.lean + 'deg'" [style.--n]="$index" (pointerenter)="flick($event)">
        <span class="open"><b style="background-image: url(assets/season/bunting.webp)" [style.background-position-x.%]="f.cloth * 20" [style.color]="f.thread">{{ f.letter }}</b></span>
      </span>
    }
    @for (x of line().knots; track x) { <img [style.left.%]="x" [src]="'assets/season/bit-' + knot()!.name + '.webp'" alt="" [attr.width]="knot()!.width" [attr.height]="knot()!.height"> }
    </div>
  `,
  styles: `
    :host { position: absolute; left: 0; right: 0; bottom: calc(100% - 9px); z-index: 2; height: 0; pointer-events: none; container-type: inline-size; }
    .line { --flag: clamp(16px, calc(80cqw / var(--slots)), 56px); --sag: calc(var(--flag) * .42); position: absolute; inset: auto 0 0; height: calc(var(--flag) * 1.29 + var(--sag)); }
    svg { position: absolute; inset: 0; width: 100%; height: var(--sag); overflow: visible; }
    path { fill: none; vector-effect: non-scaling-stroke; stroke-linecap: round; }
    .rope { stroke: #8a6234; stroke-width: 3px; }
    .twist { stroke: #e6c48d; stroke-width: 2px; stroke-dasharray: 3 4; }
    .flag, i, img { position: absolute; top: 0; }
    .flag { width: var(--flag); height: calc(var(--flag) * 1.29); margin-left: calc(var(--flag) / -2); pointer-events: auto; transform: translateY(calc(var(--drop) * var(--sag) - 2px)) rotate(var(--lean)); transform-origin: 50% 0; }
    .open { display: block; height: 100%; transform-origin: 50% 0; transition: transform .7s cubic-bezier(.3, 1.7, .5, 1) calc(var(--n) * 55ms); }
    :host(.furled) .open { transform: scaleY(0); }
    b { display: grid; place-items: center; height: 100%; padding-bottom: 10%; background-size: 600% 100%; font: 800 calc(var(--flag) * .5)/1 Outfit, sans-serif; text-shadow: 0 1px 1px rgba(0, 0, 0, .35); transform-origin: 50% 0; filter: drop-shadow(0 4px 4px rgba(0, 0, 0, .3)); animation: breeze 4.6s ease-in-out calc(var(--n) * .16s - 5s) infinite; }
    /* One breeze from left to right: each flag lifts a moment after the one before it. */
    @keyframes breeze { 0%, 56%, 100% { transform: rotate(-1.5deg); } 68% { transform: rotate(9deg) skewX(-7deg) scaleY(.88); } 78% { transform: rotate(-6deg) skewX(4deg) scaleY(.97); } 88% { transform: rotate(2.5deg); } }
    i { width: 5px; height: 7px; margin-left: -2.5px; border-radius: 50%; background: var(--tint); box-shadow: 0 0 9px 1px var(--tint); translate: 0 calc(var(--drop) * var(--sag)); animation: glow 2.4s ease-in-out calc(var(--n) * -.31s) infinite; }
    @keyframes glow { 0%, 100% { opacity: 1; } 50% { opacity: .35; } }
    img { width: auto; height: calc(var(--flag) * .72); margin: calc(var(--flag) * -.2) 0 0; translate: -50% 0; filter: drop-shadow(0 3px 3px rgba(0, 0, 0, .35)); }
    @media print { :host { display: none; } }
  `
})
export class SeasonBuntingComponent implements AfterViewInit {
  /** 0 is the greeting in English, 1 in French. */
  readonly at = input(0);
  private readonly season = inject(SeasonService);
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly still = prefersStill();

  private readonly trims = computed(() => trimsFor(this.season.day()));
  protected readonly knot = computed(() => this.trims()?.knot ?? null);
  protected readonly line = computed(() => {
    const trims = this.trims(), words = (trims?.bunting[this.at()] ?? '').split(' ').filter(Boolean);
    // Every word gets one slot more than its letters, so the words stand apart.
    const slots = words.reduce((n, w) => n + w.length + 1, 0) || 1;
    const flags: { letter: string; x: number; drop: number; lean: number; cloth: number; thread: string }[] = [], bulbs: { x: number; drop: number; tint: string }[] = [], knots: number[] = [];
    let from = 0, rope = 'M0 0';
    for (const word of words) {
      const wide = (word.length + 1) / slots * 100, hang = (t: number) => 4 * t * (1 - t);
      rope += `Q${from + wide / 2} 200 ${from + wide} 0`;
      for (let i = 0; i <= word.length; i++) {
        const b = (i + .5) / (word.length + 1), t = (i + 1) / (word.length + 1);
        bulbs.push({ x: from + b * wide, drop: hang(b), tint: trims!.bulbs[bulbs.length % trims!.bulbs.length] });
        if (i === word.length) break;
        const cloth = trims!.cloths[flags.length % trims!.cloths.length];
        flags.push({ letter: word[i], x: from + t * wide, drop: hang(t), lean: (.5 - t) * 9, cloth, thread: THREAD[cloth] });
      }
      from += wide;
      if (from < 99) knots.push(from);
    }
    return { slots, rope, flags, bulbs, knots };
  });

  ngAfterViewInit(): void {
    if (this.still) return;
    // Furled until it is first seen, then let down one flag after another.
    this.host.classList.add('furled');
    this.zone.runOutsideAngular(() => {
      const seen = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        this.host.classList.remove('furled');
        seen.disconnect();
      }, { rootMargin: '0px 0px -12% 0px' });
      seen.observe(this.host);
      this.destroyRef.onDestroy(() => seen.disconnect());
    });
  }

  protected flick(e: PointerEvent): void {
    if (this.still) return;
    const way = e.movementX < 0 ? 1 : -1;
    (e.currentTarget as HTMLElement).firstElementChild!.animate(
      [{ transform: 'none' }, { transform: `rotate(${way * 34}deg) scaleY(.8)`, offset: .2 }, { transform: `rotate(${way * -18}deg)`, offset: .45 }, { transform: `rotate(${way * 9}deg)`, offset: .7 }, { transform: 'none' }],
      { duration: 1100, easing: 'ease-out' });
  }
}

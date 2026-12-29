import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { SeasonService } from '../core/services/season.service';
import { STRINGS } from './season-lights.component';
import { trimsFor } from './trims';

/** Hangs around a picture that fills the screen. It stays off the picture itself, so the work can be read. */
@Component({
  selector: 'app-season-frame',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', '[class]': 'style()' },
  template: `
    @if (string(); as s) {
      <span class="paper left"></span><span class="paper right"></span><span class="ribbon"></span>
      <span class="string" [style.background-image]="'url(/assets/season/nav-' + s.garland + '.webp)'">
        <!-- A new picture sends the light along the string again. -->
        @for (n of [at()]; track n) {
          @for (bulb of bulbs; track bulb) { <i [style.--i]="bulb" [style.--x]="s.cells[bulb % s.cells.length]"><b></b></i> }
        }
      </span>
      <img class="bow" [src]="'assets/season/hamper-bow' + ['', '-green', '-blue'][at() % 3] + '.webp'" alt="" width="420" height="410">
      @for (n of [at()]; track n) { <img class="bit" [src]="'assets/season/bit-' + bit()?.name + '.webp'" alt="" [attr.width]="bit()?.width" [attr.height]="bit()?.height"> }
    }
  `,
  styles: `
    :host { --paper: #a30f1d; --mark: #c93440; --silk: #e9c46a; position: absolute; inset: 0; z-index: 2; pointer-events: none; }
    :host(.fireworks) { --paper: #14235f; --mark: #e9c46a; --silk: #f3d684; }
    :host(.notes) { --paper: #b98a5a; --mark: #a67a4c; --silk: #f5efe3; }
    /* The picture arrives as a present and unwraps itself, once. */
    .paper, .ribbon { position: absolute; top: 0; bottom: 0; overflow: hidden; animation: 1.05s cubic-bezier(.7, 0, .25, 1) .28s both; }
    .paper { width: 50%; background: radial-gradient(circle at 25% 25%, var(--mark) 5px, transparent 6px) 0 0 / 44px 44px, radial-gradient(circle at 75% 75%, var(--mark) 3px, transparent 4px) 0 0 / 44px 44px, var(--paper); }
    .left { left: 0; border-radius: 12px 0 0 12px; transform-origin: 0 50%; animation-name: unwrap; }
    .right { right: 0; border-radius: 0 12px 12px 0; transform-origin: 100% 50%; animation-name: unwrap; }
    .ribbon { left: 50%; width: 40px; margin-left: -20px; background: linear-gradient(90deg, color-mix(in srgb, var(--silk), #000 22%), var(--silk) 30% 70%, color-mix(in srgb, var(--silk), #000 22%)); animation-name: untie; }
    .string { position: absolute; left: 34px; right: 34px; bottom: calc(100% + 18px); display: flex; height: 26px; background: 0 0 / auto 26px repeat-x; }
    i { position: relative; flex: 1; }
    b { position: absolute; left: 50%; top: 12px; width: 19px; height: 30px; margin-left: -9px; background: url('/assets/season/nav-bulbs.webp') calc(var(--x) * 100% / 7) 0 / 800% 200%; animation: light .5s ease-out calc(.9s + var(--i) * 45ms) backwards, glow 2.4s ease-in-out calc(2.6s + var(--i) * -.37s) infinite; }
    .bow { position: absolute; left: -44px; top: -62px; width: 82px; height: auto; rotate: -14deg; filter: drop-shadow(0 6px 8px rgba(0, 0, 0, .5)); animation: tie .6s cubic-bezier(.3, 1.8, .5, 1) 1.1s backwards; }
    .bit { position: absolute; right: -30px; bottom: -40px; width: auto; height: 62px; rotate: 8deg; filter: drop-shadow(0 5px 6px rgba(0, 0, 0, .5)); animation: tie .55s cubic-bezier(.3, 1.8, .5, 1) .25s backwards; }
    @keyframes unwrap { 0% { transform: none; opacity: 1; } 80% { opacity: 1; } 100% { transform: scaleX(.02); opacity: 0; } }
    @keyframes untie { 0% { transform: none; opacity: 1; } 55% { opacity: 1; } 100% { transform: translateY(-105%) rotate(4deg); opacity: 0; } }
    @keyframes light { from { opacity: 0; transform: scale(.4); } }
    @keyframes glow { 0%, 100% { opacity: 1; } 50% { opacity: .55; } }
    @keyframes tie { from { opacity: 0; transform: scale(.2) rotate(40deg); } }
    @media (max-width: 767px) {
      .string { left: 40px; right: 4px; bottom: calc(100% + 12px); } i:nth-child(n + 11) { display: none; }
      .bow { left: -8px; top: -58px; width: 58px; } .bit { right: 0; bottom: -96px; height: 46px; }
    }
    /* Inside a window that scrolls only the wrapping fits. */
    :host-context(.season-wrap-only) :is(.string, .bow, .bit) { display: none; }
    @media (prefers-reduced-motion: reduce) { .paper, .ribbon { display: none; } b, .bow, .bit { animation: none; } }
    @media print { :host { display: none; } }
  `
})
export class SeasonFrameComponent {
  /** Which picture is showing. */
  readonly at = input(0);
  protected readonly bulbs = Array.from({ length: 22 }, (_, i) => i);
  private readonly season = inject(SeasonService);
  private readonly trims = computed(() => trimsFor(this.season.day()));
  protected readonly style = computed(() => this.trims()?.sparks ?? '');
  protected readonly string = computed(() => { const t = this.trims(); return t && STRINGS[t.sparks]; });
  protected readonly bit = computed(() => { const b = this.trims()?.bits; return b ? b[this.at() % b.length] : null; });
}

/** Snow, confetti or loose notes coming down behind the open picture. */
@Component({
  selector: 'app-season-fall',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', '[class]': 'style()' },
  template: `@for (p of pieces; track $index) { <i [style.left.%]="p.x" [style.--s]="p.size" [style.--t]="p.time + 's'" [style.--d]="p.late + 's'" [style.--k]="$index % 3"><b></b></i> }`,
  styles: `
    :host { position: absolute; inset: 0; z-index: 0; overflow: hidden; pointer-events: none; }
    i { position: absolute; top: 0; bottom: 0; width: 0; animation: fall var(--t) linear var(--d) infinite; }
    b { position: absolute; left: 0; top: 0; width: calc(var(--s) * 1px); height: calc(var(--s) * 1px); border-radius: 50%; background: radial-gradient(circle, #fff, rgba(235, 243, 255, .75) 55%, transparent); animation: drift calc(var(--t) / 3) ease-in-out infinite alternate; }
    :host(.fireworks) b { width: calc(var(--s) * .9px); height: calc(var(--s) * 1.5px); border-radius: 2px; background: color-mix(in srgb, #ffc94d calc(100% - var(--k) * 50%), #4da6ff); animation-name: tumble; }
    :host(.notes) b { width: calc(var(--s) * 2px); height: calc(var(--s) * 2px); border-radius: 2px; background: color-mix(in srgb, #ffe27a calc(100% - var(--k) * 50%), #9fe3ff); animation-name: tumble; }
    @keyframes fall { from { transform: translateY(-5%); } to { transform: translateY(103%); } }
    @keyframes drift { from { transform: translateX(-16px); } to { transform: translateX(16px); } }
    @keyframes tumble { from { transform: translateX(-16px) rotate(-60deg) rotateX(0deg); } to { transform: translateX(16px) rotate(200deg) rotateX(180deg); } }
    @media (max-width: 767px) { i:nth-child(n + 19) { display: none; } }
    @media (prefers-reduced-motion: reduce) { :host { display: none; } }
    @media print { :host { display: none; } }
  `
})
export class SeasonFallComponent {
  private readonly season = inject(SeasonService);
  protected readonly style = computed(() => trimsFor(this.season.day())?.sparks ?? '');
  /** Spread by the golden ratio, so the pieces never line up and never clump. */
  protected readonly pieces = Array.from({ length: 34 }, (_, i) => ({ x: i * 61.8 % 100, size: 5 + i * 7 % 9, time: 9 + i * 5 % 8, late: -(i * 3.7 % 17) }));
}

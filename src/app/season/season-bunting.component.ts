import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { SeasonService } from '../core/services/season.service';
import { trimsFor } from './trims';

/** December bunting, the way a Lagos street strings it from house to house. Hangs above its parent. */
@Component({
  selector: 'app-season-bunting',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
  template: `
    <svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M0 0Q50 200 100 0" /></svg>
    @for (f of flags(); track $index) {
      <span [style.--drop]="f.drop" [style.--i]="$index">@if (f.letter) { <b [style.background]="f.colour">{{ f.letter }}</b> }</span>
    }
  `,
  styles: `
    :host { --sag: clamp(5px, 1.2vw, 14px); position: absolute; left: 0; right: 0; bottom: calc(100% - 6px); z-index: 2; display: flex; height: clamp(24px, 4vw, 44px); pointer-events: none; }
    svg { position: absolute; inset: 0; width: 100%; height: var(--sag); overflow: visible; }
    path { fill: none; stroke: var(--tx2); stroke-width: 1.5px; vector-effect: non-scaling-stroke; }
    span { flex: 1; display: grid; justify-content: center; transform: translateY(calc(var(--drop) * var(--sag))); }
    b { display: grid; place-content: start center; width: clamp(14px, 3vw, 34px); height: clamp(17px, 2.8vw, 30px); padding-top: .18em; font: 800 clamp(10px, 1.6vw, 18px)/1 Outfit, sans-serif; color: #17120a;
      clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 74%, 0 100%); transform-origin: 50% 0; animation: flap 3.4s ease-in-out calc(var(--i) * -.43s) infinite; }
    @keyframes flap { 0%, 100% { transform: rotate(-4deg) scaleY(1); } 50% { transform: rotate(5deg) scaleY(.9); } }
    @media print { :host { display: none; } }
  `
})
export class SeasonBuntingComponent {
  private readonly season = inject(SeasonService);
  protected readonly flags = computed(() => {
    const trims = trimsFor(this.season.day()), letters = [...trims?.bunting ?? ''];
    return letters.map((letter, i) => {
      const t = (i + .5) / letters.length;
      return { letter: letter.trim(), drop: 4 * t * (1 - t), colour: trims!.bulbs[i % trims!.bulbs.length] };
    });
  });
}

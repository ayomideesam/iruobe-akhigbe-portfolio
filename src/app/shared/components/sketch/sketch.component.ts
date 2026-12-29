import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { InViewDirective } from '../../directives/in-view.directive';

/**
 * A page from a sketchbook, taped to its card. The pencil draws the scene, strip by strip, when it scrolls into view.
 * Four strips of blank paper lie over a finished drawing and shrink away under the pencil, so only transforms move.
 */
@Component({
  selector: 'app-sketch',
  standalone: true,
  imports: [InViewDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (!missing()) {
      <div class="page" appInView aria-hidden="true">
        <img class="scene" [src]="'assets/sketches/' + name() + '.webp'" alt="" width="720" height="600" loading="lazy" decoding="async" (error)="missing.set(true)">
        <i class="wash"></i>
        <span class="blank"><i></i><i></i><i></i><i></i></span>
        <span class="hand"><img src="assets/sketches/pencil.webp" alt="" width="240" height="56" loading="lazy"></span>
        <i class="tape"></i>
      </div>
    }
  `,
  styles: `
    :host { --paper: #f8f3e6; --lean: -1.1deg; display: block; }
    :host(:nth-of-type(even)) { --lean: 1deg; }
    .page { position: relative; aspect-ratio: 3 / 2; border-radius: 3px 3px 14px 3px; background: linear-gradient(135deg, #fffdf6, var(--paper) 60%, #efe6d2); box-shadow: 0 1px 0 #fff inset, 0 14px 26px -16px rgba(0, 0, 0, .7), 0 2px 5px rgba(0, 0, 0, .2); transform: rotate(var(--lean)); transition: transform .5s cubic-bezier(.3, 1.6, .5, 1); isolation: isolate; }
    .scene { position: absolute; inset: 5% 4% 3%; width: 92%; height: 92%; object-fit: contain; object-position: 50% 100%; mix-blend-mode: multiply; transform-origin: 50% 100%; transition: transform .7s cubic-bezier(.2, .9, .3, 1); }
    /* A little watercolour in the card's own colour, for whoever stops at it. */
    .wash { position: absolute; inset: 0; border-radius: inherit; mix-blend-mode: multiply; opacity: 0; transition: opacity .7s; background: radial-gradient(46% 60% at 30% 40%, rgba(var(--card-accent-rgb), .75), transparent 72%), radial-gradient(44% 52% at 74% 62%, rgba(var(--card-accent-rgb), .6), transparent 72%), radial-gradient(60% 34% at 50% 96%, rgba(var(--card-accent-rgb), .45), transparent 75%); }
    .blank { position: absolute; inset: 0; overflow: hidden; border-radius: inherit; }
    .blank i { position: absolute; left: -2%; right: -2%; top: 0; height: 27%; background: var(--paper); transform-origin: 100% 50%; }
    .blank i:nth-child(2) { top: 25%; transform-origin: 0 50%; } .blank i:nth-child(3) { top: 50%; } .blank i:nth-child(4) { top: 75%; transform-origin: 0 50%; }
    .in-view .blank i { transform: scaleX(0); transition: transform .52s cubic-bezier(.4, .1, .6, .9) .25s; }
    .in-view .blank i:nth-child(2) { transition-delay: .8s; } .in-view .blank i:nth-child(3) { transition-delay: 1.35s; } .in-view .blank i:nth-child(4) { transition-delay: 1.9s; }
    .hand { position: absolute; inset: 0; opacity: 0; pointer-events: none; }
    .in-view .hand { animation: draw 2.2s linear .25s; }
    .hand img { position: absolute; left: 0; top: 0; width: 96px; height: auto; transform-origin: 1% 92%; filter: drop-shadow(-4px 9px 4px rgba(0, 0, 0, .3)); animation: scribble .13s linear infinite alternate; }
    .page:not(.in-view) .hand img { animation: none; }
    .tape { position: absolute; left: 50%; top: -11px; width: 86px; height: 23px; margin-left: -43px; border-radius: 1px; background: rgba(var(--card-accent-rgb), .55); box-shadow: 0 2px 4px rgba(0, 0, 0, .18); transform: rotate(-2.5deg); }
    :host-context(.festive-season) .tape { background: repeating-linear-gradient(115deg, #d8303a 0 8px, #fff6ea 8px 16px); }
    :host-context(.ind-card:hover) .page { transform: rotate(0) translateY(-3px); }
    :host-context(.ind-card:hover) .scene { transform: scale(1.045); }
    :host-context(.ind-card:hover) .wash { opacity: .5; }
    @keyframes draw {
      0% { opacity: 1; transform: translate(0, 13%); } 23.6% { transform: translate(98%, 11%); }
      25% { transform: translate(98%, 38%); } 48.6% { transform: translate(1%, 36%); }
      50% { transform: translate(1%, 63%); } 73.6% { transform: translate(98%, 61%); }
      75% { transform: translate(98%, 88%); } 97% { opacity: 1; transform: translate(1%, 86%); } 100% { opacity: 0; transform: translate(-3%, 80%); }
    }
    @keyframes scribble { from { transform: translate(-1%, -92%) rotate(-40deg) translateY(-5px); } to { transform: translate(-1%, -92%) rotate(-34deg) translateY(6px); } }
    @media (hover: none) { .in-view .wash { opacity: .32; transition-delay: 2.5s; } }
    @media (prefers-reduced-motion: reduce) { .blank, .hand { display: none; } .page, .scene, .wash { transition: none; } }
    @media print { .blank, .hand { display: none; } }
  `
})
export class SketchComponent {
  /** File name in assets/sketches. */
  readonly name = input.required<string>();
  protected readonly missing = signal(false);
}

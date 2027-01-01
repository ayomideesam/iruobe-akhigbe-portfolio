import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { InViewDirective } from '../../directives/in-view.directive';

/**
 * A drawing behind the text of its card: pencil on light, chalk on dark. The pencil crosses the card once and the
 * drawing comes out behind it. The cover slides one way and the picture the other, so only transforms move.
 */
@Component({
  selector: 'app-sketch',
  standalone: true,
  imports: [InViewDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (!missing()) {
      <div class="page" [class.wide]="wide()" appInView aria-hidden="true">
        <i class="wash"></i>
        <span class="cover"><img class="scene" [attr.srcset]="wide() ? file('-small') + ' 720w, ' + file() + ' 1440w' : null" [attr.sizes]="wide() ? '(max-width: 600px) 200px, 1400px' : null" [src]="file()" alt="" [attr.width]="wide() ? 1440 : 720" [attr.height]="wide() ? 810 : 600" loading="lazy" decoding="async" (error)="missing.set(true)"></span>
        <span class="hand"><img src="assets/sketches/pencil.webp" alt="" width="240" height="56" loading="lazy"></span>
      </div>
    }
  `,
  styles: `
    :host { --ink: .5; position: absolute; inset: 0; border-radius: inherit; overflow: hidden; pointer-events: none; }
    :host-context(.thm-dark) { --ink: .42; }
    .page, .cover, .hand { position: absolute; inset: 0; }
    .cover { overflow: hidden; opacity: var(--ink); transform: translateX(-100%); transition: opacity .5s; }
    .scene { width: 100%; height: 100%; object-fit: cover; object-position: var(--at, 50% 40%); transform: translateX(100%); }
    :host-context(.thm-dark) .scene { filter: invert(1); }
    /* People fill a wide drawing, and as chalk they would be photo negatives: the paper is lit from behind instead. */
    :host-context(.thm-dark) .wide .scene { filter: none; }
    :host-context(.thm-dark) .wide .cover { background: #cfd6f5; }
    .in-view .cover, .in-view .scene { transform: none; }
    .in-view .cover { transition: transform 2.2s linear .25s, opacity .5s; } .in-view .scene { transition: transform 2.2s linear .25s; }
    .wash { position: absolute; inset: 0; opacity: .5; transition: opacity .6s; background: radial-gradient(52% 58% at 78% 26%, rgba(var(--card-accent-rgb), .3), transparent 74%), radial-gradient(48% 46% at 18% 84%, rgba(var(--card-accent-rgb), .2), transparent 74%); }
    .hand { opacity: 0; }
    .in-view .hand { animation: cross 2.2s linear .25s; }
    .hand img { position: absolute; left: 0; bottom: 100%; width: 84px; height: auto; transform-origin: 0 100%; filter: drop-shadow(-4px 9px 4px rgba(0, 0, 0, .3)); }
    .in-view .hand img { animation: hatch .22s ease-in-out .25s 10 alternate; }
    :host-context(.ind-card:hover) { --ink: .6; }
    :host-context(:is(.ind-card, .fp-scene):hover) .wash { opacity: 1; }
    @keyframes cross { 0% { opacity: 1; transform: none; } 97% { opacity: 1; } 100% { opacity: 0; transform: translateX(100%); } }
    @keyframes hatch { from { transform: translateY(70px) rotate(-36deg); } to { transform: translateY(330px) rotate(-30deg); } }
    @media (prefers-reduced-motion: reduce) { .cover, .scene { transform: none; transition: none !important; } .hand { display: none; } }
    @media print { .cover, .scene { transform: none; } .hand { display: none; } }
  `
})
export class SketchComponent {
  /** File name in assets/sketches. */
  readonly name = input.required<string>();
  /** A landscape drawing for a wide card. It comes in two sizes, so a phone fetches the small one. */
  readonly wide = input(false);
  protected readonly missing = signal(false);

  protected file(size = ''): string { return `assets/sketches/${this.name()}${size}.webp`; }
}

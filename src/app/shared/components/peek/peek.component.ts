import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject, input, signal, viewChild } from '@angular/core';
import { uiScale } from 'src/app/core/utils/ui-scale';
import type { PeekKind } from './peek-content';
import { PeekSceneComponent } from './peek-scene.component';

/** The room each preview takes, so it can be placed before it has loaded. */
const SIZE: Record<PeekKind, [number, number]> = {
  projects: [344, 262], cv: [300, 268], contact: [330, 188], github: [356, 214], linkedin: [340, 200], letter: [340, 232]
};
const GAP = 14, EDGE = 12;

/**
 * Wraps a button or a link, and shows a glimpse of what is behind it for as long as a mouse rests on it or the keyboard is on
 * it. Nothing in the glimpse is needed to use the button, so it is hidden from assistive technology, and a touch screen, where
 * there is nothing to rest with, simply follows the first tap.
 */
@Component({
  selector: 'app-peek',
  standalone: true,
  imports: [PeekSceneComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(pointerenter)': 'enter($event)', '(pointerleave)': 'leave()',
    '(focusin)': 'focused($event)', '(focusout)': 'close()', '(document:keydown.escape)': 'close()', '(click)': 'close()'
  },
  template: `
    <ng-content />
    <div #card class="card" popover="manual" aria-hidden="true" [class.under]="under()" (click)="follow($event)">
      @defer (when open(); prefetch when near()) { @if (open()) { <app-peek-scene [kind]="kind()" /> } }
    </div>
  `,
  styles: `
    :host { display: contents; }
    .card { box-sizing: border-box; margin: 0; padding: 0; border: 0; background: none; color: var(--tx); overflow: visible; cursor: pointer; transform-origin: var(--from, 50%) 100%; }
    .card:popover-open { position: fixed; right: auto; animation: peek-up .42s cubic-bezier(.2, 1.35, .4, 1); }
    .card.under { transform-origin: var(--from, 50%) 0; } .card.under:popover-open { animation-name: peek-down; }
    @keyframes peek-up { from { opacity: 0; transform: translateY(18px) scale(.86); } }
    @keyframes peek-down { from { opacity: 0; transform: translateY(-18px) scale(.86); } }
    @media (prefers-reduced-motion: reduce) { .card:popover-open { animation: none; } }
  `
})
export class PeekComponent {
  private static shown: PeekComponent | null = null;

  readonly kind = input.required<PeekKind>();
  /** Which side to try first: the one with nothing to press on it. */
  readonly side = input<'above' | 'below'>('above');
  protected readonly near = signal(false);
  protected readonly open = signal(false);
  protected readonly under = signal(false);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly card = viewChild.required<ElementRef<HTMLElement>>('card');
  private wait?: ReturnType<typeof setTimeout>;

  constructor() { inject(DestroyRef).onDestroy(() => this.close()); }

  protected enter(e: PointerEvent): void {
    if (e.pointerType !== 'mouse') return;
    this.near.set(true);
    this.soon(() => this.show(), 120);
  }

  /** A moment's grace, to let the pointer cross to the glimpse itself. */
  protected leave(): void { this.soon(() => this.close(), 160); }

  protected focused(e: FocusEvent): void { if ((e.target as HTMLElement).matches(':focus-visible')) this.show(); }

  /** Pressing the glimpse presses the button. */
  protected follow(e: Event): void { e.stopPropagation(); this.close(); this.button()?.click(); }

  protected close(): void {
    clearTimeout(this.wait);
    if (!this.open()) return;
    this.open.set(false);
    if (PeekComponent.shown === this) PeekComponent.shown = null;
    this.card().nativeElement.hidePopover?.();
  }

  private button(): HTMLElement | null { return this.host.querySelector<HTMLElement>(':scope > :not(.card)'); }

  private show(): void {
    clearTimeout(this.wait);
    const card = this.card().nativeElement, box = this.button()?.getBoundingClientRect();
    if (this.open() || !box || !card.showPopover) return;
    PeekComponent.shown?.close();
    PeekComponent.shown = this;
    this.near.set(true);
    const z = uiScale(), [w, h] = SIZE[this.kind()], wide = innerWidth / z, tall = innerHeight / z;
    const top = box.top / z, bottom = box.bottom / z, middle = (box.left + box.width / 2) / z;
    const above = top - GAP - EDGE >= h, below = tall - bottom - GAP - EDGE >= h;
    if (!above && !below) return; // no room to show it whole
    // On the side with other buttons it lets the pointer through to them.
    const under = this.side() === 'below' ? below : !above, left = Math.max(EDGE, Math.min(wide - w - EDGE, middle - w / 2));
    this.under.set(under);
    card.style.cssText = `left:${left}px;top:${under ? bottom + GAP : top - GAP - h}px;pointer-events:${this.side() === 'below' && !under ? 'none' : 'auto'};width:${w}px;height:${h}px;--from:${middle - left}px`;
    this.open.set(true);
    card.showPopover();
  }

  private soon(run: () => void, ms: number): void {
    clearTimeout(this.wait);
    this.wait = setTimeout(run, ms);
  }
}

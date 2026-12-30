import { ChangeDetectionStrategy, Component, DestroyRef, afterNextRender, inject, signal } from '@angular/core';
import { SeasonService, soonUrl } from '../core/services/season.service';
import { fitPainting, garlandHeight, horizonAt, sceneryOf } from './engine/art';
import { Plate, hourAt, hourOf } from './engine/hours';

/** The top edge of each painting, from left to right. */
const SKY: Record<Plate, string> = {
  late: '#01122d, #02142f, #02142e', morning: '#85a9d4, #99b7dc, #bcc5db', noon: '#6ea6e3, #63a1df, #5fa0e0', gold: '#7e8fa7, #6385a9, #497aa3', night: '#13274b, #0f2549, #091e3e'
};

/** A place on the page, whatever is moving or fading at the moment. */
function placeOf(el: HTMLElement, root: Element | null): { x: number; y: number } {
  let x = 0, y = 0;
  for (let at: HTMLElement | null = el; at && at !== root; at = at.offsetParent as HTMLElement | null) { x += at.offsetLeft; y += at.offsetTop; }
  return { x, y };
}

/**
 * The lagoon before the lagoon: a small still picture, in the place where the scene will draw its own. It is in the normal bundle,
 * so the first thing a visitor sees is the water and not a page that changes its clothes a moment later. The scene fades in over it.
 */
@Component({
  selector: 'app-season-soon',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', '[class.done]': 'season.sceneReady()', '[style.height.px]': 'height()', '[style.background]': 'sky' },
  template: `
    @if (box(); as b) {
      <img [src]="src" alt="" width="640" height="360" [style.width.px]="b.w" [style.height.px]="b.h" [style.transform]="'translate(' + b.x + 'px,' + b.y + 'px)'">
      <i [style.background]="veil" [style.mask-image]="shade()" [style.-webkit-mask-image]="shade()"></i>
      @if (garland(); as g) { <b [style.top.px]="g.y" [style.height.px]="g.h"></b> }
    }`,
  styles: `
    :host { position: absolute; inset: 0 0 auto; z-index: 0; display: block; overflow: hidden; pointer-events: none;
      -webkit-mask-image: linear-gradient(#000 calc(100% - 140px), transparent); mask-image: linear-gradient(#000 calc(100% - 140px), transparent); }
    /* The scene takes a second to fade in. Until then this must not leave. */
    :host(.done) { opacity: 0; visibility: hidden; transition: opacity .3s 1.2s, visibility 0s 1.5s; }
    /* Above the painting its own sky goes on. */
    img { position: absolute; left: 0; top: 0; max-width: none; -webkit-mask-image: linear-gradient(transparent, #000 90px); mask-image: linear-gradient(transparent, #000 90px); }
    /* Calms the picture behind the words, in the same place and as much as the scene does. */
    i { position: absolute; inset: 0; -webkit-mask-composite: source-in; mask-composite: intersect; }
    /* The bells drop into it when the scene arrives. */
    b { position: absolute; inset: 0 0 auto; background: url(/assets/season/soon-garland.webp) 0 0 / auto 100% repeat-x; }
    @media print { :host { display: none; } }
  `
})
export class SeasonSoonComponent {
  protected readonly season = inject(SeasonService);
  private readonly hour = hourAt(hourOf(this.season.wallClock()));
  private readonly plate = this.hour.mix > .5 ? this.hour.to : this.hour.from;
  protected readonly src = soonUrl(this.plate);
  protected readonly sky = `linear-gradient(90deg, ${SKY[this.plate]})`;
  protected readonly veil = this.hour.bright ? `rgba(${this.hour.veil.map(v => Math.round(v * 255))}, .62)` : 'rgba(9, 14, 28, .68)';
  protected readonly box = signal<{ x: number; y: number; w: number; h: number } | null>(null);
  protected readonly height = signal(0);
  protected readonly shade = signal('');
  protected readonly garland = signal<{ y: number; h: number } | null>(null);

  constructor() {
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      const fit = () => this.fit(), root = this.season.hero()?.section.closest('.app-shell');
      fit();
      if (!root || typeof ResizeObserver === 'undefined') return;
      const seen = new ResizeObserver(() => { if (!this.season.sceneReady()) fit(); });
      seen.observe(root);
      destroy.onDestroy(() => seen.disconnect());
    });
  }

  private fit(): void {
    const hero = this.season.hero(), root = hero?.section.closest<HTMLElement>('.app-shell');
    if (!hero || !root) return;
    const upright = getComputedStyle(hero.text).display === 'contents', end = upright ? hero.foot : hero.section; // as the scene measures it
    const w = root.offsetWidth, slot = placeOf(hero.slot, root), text = upright ? hero.head : hero.text, words = placeOf(text, root).x + text.offsetWidth;
    const beside = words <= slot.x + 24, horizon = horizonAt(slot.y + hero.slot.offsetHeight, hero.slot.offsetHeight);
    const [x, y, k] = fitPainting(w, horizon, slot.x + hero.slot.offsetWidth / 2, beside, { w: 1920, h: 1080 });
    const tall = placeOf(end, root).y + end.offsetHeight + (upright ? 44 : 60), { x: left, y: top } = placeOf(text, root), under = top + text.offsetHeight, right = words * 1.1;
    this.height.set(tall);
    this.shade.set((beside ? `linear-gradient(90deg, transparent ${(left - 20) / 2}px, #000 ${left + 4}px, #000 ${right * .6}px, transparent ${right}px), ` : '')
      + `linear-gradient(transparent ${top - tall * .14}px, #000 ${top}px, #000 ${under}px, transparent ${under + tall * (beside ? .1 : .055)}px)`);
    const nav = document.querySelector('app-header .nav-pill')?.getBoundingClientRect(), { piece, office } = sceneryOf(this.season.day()) ?? { piece: 'none', office: true };
    if (nav && piece !== 'none' && !office) { const h = garlandHeight(w); this.garland.set({ y: nav.bottom - h * .34, h }); }
    this.box.set({ x, y, w: 1920 * k, h: 1080 * k });
  }
}

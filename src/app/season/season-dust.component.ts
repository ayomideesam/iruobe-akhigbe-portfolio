import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, NgZone, inject, input } from '@angular/core';
import { SeasonService } from '../core/services/season.service';
import { DUST_LINES, Point, handwriting, wipeCells, wiped } from './dust';
import { prefersStill, trimsFor } from './trims';

/** One tile of dust, shared by every screen it settles on. */
let tile: HTMLCanvasElement | null = null;

function dust(): HTMLCanvasElement {
  if (tile) return tile;
  tile = document.createElement('canvas');
  tile.width = tile.height = 180;
  const ctx = tile.getContext('2d')!, px = ctx.createImageData(180, 180);
  for (let i = 0; i < px.data.length; i += 4) {
    const grain = Math.random(), speck = grain > .985 ? 46 : 0;
    px.data[i] = 190 + grain * 26 - speck; px.data[i + 1] = 160 + grain * 24 - speck; px.data[i + 2] = 118 + grain * 22 - speck;
    px.data[i + 3] = 150 + grain * 44;
  }
  ctx.putImageData(px, 0, 0);
  return tile;
}

/**
 * Harmattan season: dust settles on both screens of each project, and somebody has written in it.
 * Moving over it wipes it off. The picture underneath still opens with one click, a keyboard focus cleans
 * it at once, and without motion there is no dust at all.
 */
@Component({
  selector: 'app-season-dust',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
  template: ``,
  styles: `
    :host { position: absolute; inset: 30px 0 0; z-index: 1; pointer-events: none; transition: opacity .7s, transform .9s cubic-bezier(.5, 0, .9, .5); }
    :host(.clean) { opacity: 0; transform: translateY(14%); }
    :host ::ng-deep canvas { display: block; width: 100%; height: 100%; }
    @media print { :host { display: none; } }
  `
})
export class SeasonDustComponent implements AfterViewInit {
  /** Which screen this is, so each one has its own words. */
  readonly at = input(0);
  private readonly season = inject(SeasonService);
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;

  private ctx: CanvasRenderingContext2D | null = null;
  private cells = wipeCells();
  private last: Point | null = null;
  private raf = 0;
  private w = 0;
  private h = 0;
  private done = false;

  ngAfterViewInit(): void {
    const shot = this.host.closest<HTMLElement>('.fp-shot');
    if (prefersStill() || !shot) return;
    this.zone.runOutsideAngular(() => {
      const off = new AbortController(), on = { signal: off.signal };
      let pressed: Point | null = null, dragged = false;
      shot.addEventListener('pointermove', e => {
        if (pressed && Math.hypot(e.clientX - pressed[0], e.clientY - pressed[1]) > 12) dragged = true;
        this.move(e);
      }, on);
      shot.addEventListener('pointerleave', () => this.last = null, on);
      shot.addEventListener('pointerdown', e => { pressed = [e.clientX, e.clientY]; dragged = false; this.last = null; }, on);
      addEventListener('pointerup', () => pressed = null, on);
      // Rubbing with the button held is cleaning, not a click on the picture.
      shot.addEventListener('click', e => { if (dragged) { dragged = false; e.stopPropagation(); e.preventDefault(); } }, { ...on, capture: true });
      shot.addEventListener('focusin', e => { if ((e.target as Element).matches(':focus-visible')) this.clean(); }, on);

      const seen = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        seen.disconnect();
        this.write();
      }, { threshold: .55 });
      const near = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        near.disconnect();
        this.settle();
        seen.observe(this.host);
      }, { rootMargin: '300px' });
      near.observe(this.host);
      this.destroyRef.onDestroy(() => { off.abort(); seen.disconnect(); near.disconnect(); cancelAnimationFrame(this.raf); });
    });
  }

  private settle(): void {
    const canvas = document.createElement('canvas'), dpr = Math.min(devicePixelRatio || 1, 2), ctx = this.ctx = canvas.getContext('2d');
    this.w = this.host.clientWidth; this.h = this.host.clientHeight;
    if (!ctx || !this.w || !this.h) return;
    canvas.width = Math.round(this.w * dpr); canvas.height = Math.round(this.h * dpr);
    ctx.scale(dpr, dpr);
    ctx.fillStyle = ctx.createPattern(dust(), 'repeat')!;
    ctx.fillRect(0, 0, this.w, this.h);
    // Dust lies thinner in the middle, so the work underneath can always be made out.
    ctx.globalCompositeOperation = 'destination-out';
    const thin = ctx.createRadialGradient(this.w * .5, this.h * .42, 0, this.w * .5, this.h * .42, this.w * .62);
    thin.addColorStop(0, 'rgba(0,0,0,.34)'); thin.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = thin;
    ctx.fillRect(0, 0, this.w, this.h);
    ctx.lineCap = ctx.lineJoin = 'round';
    this.host.append(canvas);
  }

  /** An unseen finger writes the words, stroke after stroke. */
  private write(): void {
    const style = trimsFor(this.season.day())?.sparks;
    if (!style || !this.ctx || this.done) return;
    const lines = DUST_LINES[style], { strokes, size } = handwriting(lines[this.at() % lines.length], this.w, this.h);
    const steps = strokes.flatMap(s => s.slice(1).map((to, i) => [s[i], to] as const)), start = performance.now();
    let drawn = 0;
    const draw = (now: number) => {
      const until = Math.min(steps.length, Math.ceil(Math.max(0, now - start) / 2200 * steps.length));
      for (; drawn < until; drawn++) this.rub(steps[drawn][0], steps[drawn][1], Math.max(3.5, size * 1.15), .92);
      this.raf = drawn < steps.length && !this.done ? requestAnimationFrame(draw) : 0;
    };
    this.raf = requestAnimationFrame(draw);
  }

  private rub(from: Point, to: Point, width: number, strength: number): void {
    const ctx = this.ctx!;
    ctx.strokeStyle = `rgba(0,0,0,${strength})`; ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(...from); ctx.lineTo(...to); ctx.stroke();
  }

  private move(e: PointerEvent): void {
    if (this.done || !this.ctx) return;
    const box = this.host.getBoundingClientRect(), to: Point = [(e.clientX - box.left) / box.width * this.w, (e.clientY - box.top) / box.height * this.h];
    const from = this.last ?? to, wide = Math.max(46, this.w * .15);
    this.last = to;
    // A soft edge: wide and light first, then narrow and full.
    this.rub(from, to, wide * 1.35, .3); this.rub(from, to, wide, .55); this.rub(from, to, wide * .7, 1);
    let share = 0;
    const steps = Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / (wide * .4)) || 1;
    for (let i = 1; i <= steps; i++) {
      share = wiped(this.cells, (from[0] + (to[0] - from[0]) * i / steps) / this.w, (from[1] + (to[1] - from[1]) * i / steps) / this.h, wide * .5 / this.w, wide * .5 / this.h);
    }
    if (share > .5) this.clean({ x: e.clientX, y: e.clientY });
  }

  /** What is left slides off, and the hand that did the work gets its sparks. */
  private clean(at?: { x: number; y: number }): void {
    if (this.done) return;
    this.done = true;
    this.host.classList.add('clean');
    if (at) this.season.bursts.set(at);
    // Fourteen screens can carry a canvas, so a clean one gives its memory back.
    setTimeout(() => { this.host.replaceChildren(); this.ctx = null; }, 1000);
  }
}

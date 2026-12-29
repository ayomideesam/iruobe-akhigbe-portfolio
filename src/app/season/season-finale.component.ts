import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, NgZone, computed, inject } from '@angular/core';
import { SeasonService } from '../core/services/season.service';
import { ThemeService } from '../core/services/theme.service';
import { uiScale } from '../core/utils/ui-scale';
import { prefersStill, trimsFor } from './trims';

interface Bit { x: number; y: number; vx: number; vy: number; r: number; a: number; age: number; life: number; colour: string; /** Height it adds where it lands. */ mass: number }

const COLUMN = 8;
/** Seconds of watching for the snow to climb from the floor to the last line of text. */
const FILL = 70;

/** Adds one flake to the heap. Loose snow slides to the lower neighbour, so the drift stays soft. */
export function settle(heap: number[], at: number, amount: number, most: number): void {
  let i = Math.max(0, Math.min(heap.length - 1, at));
  for (let n = 0; n < 12; n++) {
    const left = heap[i - 1] ?? Infinity, right = heap[i + 1] ?? Infinity, low = Math.min(left, right);
    if (heap[i] - low < 1.4) break;
    i += left <= right ? -1 : 1;
  }
  // A full panel keeps a rolling top: the limit itself dips by up to a quarter from place to place.
  const limit = most * (1 - .06 * (2 + Math.sin(i * .13) + Math.sin(i * .31 + 1)));
  heap[i] = Math.max(heap[i], Math.min(limit, heap[i] + amount));
}

/**
 * Fills the panel that closes a page. Before the New Year it is a snow globe: in about a minute the
 * snow climbs to the last line of text, a press bounces it and a gust clears it. Then the panel is a
 * sky where a press launches a firework, and on 4 January sticky notes that a press throws back up.
 */
@Component({
  selector: 'app-season-finale',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (hint(); as h) {
      <div class="hint">
        <button type="button" (click)="play()">{{ h.play }}</button>
        @if (h.clear) { <button type="button" (click)="sweep()">{{ h.clear }}</button> }
      </div>
    }
  `,
  styles: `
    :host { position: absolute; inset: 0; pointer-events: none; }
    :host ::ng-deep canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
    .hint { position: absolute; top: 14px; left: 0; right: 0; z-index: 2; display: flex; justify-content: center; gap: 8px; padding: 0 12px; }
    button { min-height: 36px; padding: 0 14px; border: 1px solid var(--gbrd2); border-radius: 18px; background: color-mix(in srgb, var(--bg) 62%, transparent); color: var(--tx); font: 600 .76rem/1.2 Sora, sans-serif; cursor: pointer; pointer-events: auto; transition: transform .25s cubic-bezier(.34, 1.7, .5, 1); }
    button:hover { transform: translateY(-2px); }
    button:active { transform: scale(.96); }
    button:focus-visible { outline: 2px solid var(--pr); outline-offset: 2px; }
    @media print { :host { display: none; } }
  `
})
export class SeasonFinaleComponent implements AfterViewInit {
  private readonly season = inject(SeasonService);
  private readonly theme = inject(ThemeService);
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;

  private readonly canvas = document.createElement('canvas');
  private ctx: CanvasRenderingContext2D | null = null;
  private bits: Bit[] = [];
  private heap: number[] = [];
  /** The highest the snow may lie: just under the last line of text. */
  private most = 0;
  private readonly still = prefersStill();
  private readonly style = computed(() => trimsFor(this.season.day())?.sparks ?? null);
  protected readonly hint = computed(() => {
    if (this.still) return null;
    switch (this.style()) {
      case 'stars': return { play: 'Tap anywhere to bounce the snow', clear: 'Clear it' };
      case 'fireworks': return { play: 'Tap anywhere to launch a firework', clear: '' };
      case 'notes': return { play: 'Tap anywhere to toss the notes', clear: '' };
      default: return null;
    }
  });
  private w = 0;
  private h = 0;
  private raf = 0;
  private last = 0;
  private due = 0;

  ngAfterViewInit(): void {
    const panel = this.host.closest('.cta-panel');
    if (this.still || !panel || !(this.ctx = this.canvas.getContext('2d'))) return;
    this.canvas.setAttribute('aria-hidden', 'true');
    this.host.append(this.canvas);
    this.zone.runOutsideAngular(() => {
      const seen = new IntersectionObserver(([e]) => {
        cancelAnimationFrame(this.raf);
        this.raf = 0;
        if (e.isIntersecting) { this.last = performance.now(); this.raf = requestAnimationFrame(this.frame); }
      });
      const press = (e: Event) => {
        if ((e.target as Element).closest('a, button')) return;
        const box = this.host.getBoundingClientRect(), z = uiScale();
        this.play(((e as MouseEvent).clientX - box.left) / z, ((e as MouseEvent).clientY - box.top) / z);
      };
      seen.observe(this.host);
      panel.addEventListener('click', press);
      this.destroyRef.onDestroy(() => { seen.disconnect(); panel.removeEventListener('click', press); cancelAnimationFrame(this.raf); });
    });
  }

  /** A press at a point, or the button, which plays everywhere at once. */
  protected play(x = -1, y = 0): void {
    if (this.style() === 'fireworks') return x < 0 ? this.burst(this.w * (.12 + Math.random() * .76), this.h * .3) : this.burst(x, y);
    const near = (at: number) => x < 0 ? .8 : .3 + .9 * Math.exp(-(((at - x) / 190) ** 2));
    for (const b of this.bits) if (b.life === Infinity) { b.vy -= 190 * near(b.x); b.vx += (Math.random() - .5) * 130; }
    this.lift(.8, at => { const push = near(at); return [(Math.random() - .5) * 190, -(90 + Math.random() * 330) * push]; });
  }

  /** One gust from the left takes the snow out of the panel. */
  protected sweep(): void {
    for (const b of this.bits) { b.life = b.age + 1.6; b.vx = 420 + Math.random() * 420; b.vy = -Math.random() * 120; }
    this.lift(.97, () => [380 + Math.random() * 620, -40 - Math.random() * 260], 1.7);
  }

  /** Throws a share of the lying snow into the air. What goes up weighs what the heap loses. */
  private lift(share: number, push: (x: number) => [number, number], life = Infinity): void {
    this.heap.forEach((tall, i) => {
      if (tall < 2) return;
      const flakes = Math.min(5, Math.ceil(tall / 11)), up = tall * share;
      for (let n = 0; n < flakes && this.bits.length < 900; n++) {
        const [vx, vy] = push(i * COLUMN);
        this.bits.push({ ...this.flake(i * COLUMN + Math.random() * COLUMN, this.h - tall * (n + 1) / flakes, up / flakes), vx, vy, r: 1.6 + Math.random() * 2.6, life });
      }
      this.heap[i] = tall - up;
    });
  }

  private flake(x: number, y: number, mass: number): Bit {
    return { x, y, vx: (Math.random() - .5) * 14, vy: 0, r: 1.2 + Math.random() * 2.2, a: Math.random() * 6, age: 0, life: Infinity, colour: '', mass };
  }

  private resize(w: number, h: number, dpr: number): void {
    this.canvas.width = Math.round(w * dpr); this.canvas.height = Math.round(h * dpr);
    this.w = w; this.h = h; this.bits = [];
    const last = this.host.closest('.cta-panel')?.querySelector('.cta-meta')?.getBoundingClientRect().bottom ?? 0;
    this.most = Math.max(20, (this.host.getBoundingClientRect().bottom - last) / uiScale() - 5);
    this.heap = Array.from({ length: Math.ceil(w / COLUMN) + 1 }, (_, i) => 5 + 3 * Math.sin(i * .21) + 2 * Math.sin(i * .57));
  }

  private readonly frame = (now: number): void => {
    const style = this.style(), ctx = this.ctx!, dpr = Math.min(devicePixelRatio || 1, 2), dt = Math.max(0, Math.min(.04, (now - this.last) / 1000));
    this.last = now;
    const w = this.host.clientWidth, h = this.host.clientHeight;
    if (w !== this.w || h !== this.h) this.resize(w, h, dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    if (style === 'fireworks') this.sky(ctx, dt); else this.fall(ctx, dt, style === 'notes');
    ctx.globalAlpha = 1;
    this.raf = style ? requestAnimationFrame(this.frame) : 0;
  };

  private fall(ctx: CanvasRenderingContext2D, dt: number, notes: boolean): void {
    const { w, h } = this, dark = this.theme.isDarkTheme(), rate = notes ? (this.bits.length < w / 60 ? 3 : 0) : w / 20;
    // Each flake carries its share of a full heap, so the panel fills in the same time at any width.
    const mass = this.most * this.heap.length / (FILL * w / 20);
    for (let n = Math.floor(dt * rate + Math.random()); n > 0; n--) this.bits.push(this.flake(Math.random() * w, -8, mass));
    ctx.fillStyle = dark ? '#e9f1ff' : '#9db7dc';
    this.bits = this.bits.filter(b => {
      const ease = 1 - Math.exp(-2 * dt), pace = notes ? 42 : 24 + b.r * 12;
      b.vy += (pace - b.vy) * ease;
      if (b.life === Infinity) b.vx += (Math.sin(b.age * 1.3 + b.a) * 16 - b.vx) * ease;
      else if (b.age > b.life || b.x > w + 8) return false;
      b.age += dt; b.x += b.vx * dt; b.y += b.vy * dt;
      const column = Math.round(b.x / COLUMN);
      if (!notes && b.life === Infinity && b.vy > 0 && b.y >= h - (this.heap[column] ?? 0)) { settle(this.heap, column, b.mass, this.most); return false; }
      if (b.y > h + 12) return false;
      if (notes) {
        ctx.save(); ctx.globalAlpha = .8; ctx.translate(b.x, b.y); ctx.rotate(Math.sin(b.age + b.a) * .5);
        ctx.fillStyle = ['#ffe066', '#ff9ecb', '#8be9fd'][Math.floor(b.a) % 3]; ctx.fillRect(-7, -7, 14, 14); ctx.restore();
      } else {
        ctx.globalAlpha = .45 + b.r * .14; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill();
      }
      return true;
    });
    if (notes) return;
    ctx.globalAlpha = dark ? .92 : 1;
    ctx.beginPath(); ctx.moveTo(0, h);
    this.heap.forEach((tall, i) => ctx.lineTo(i * COLUMN, h - tall));
    ctx.lineTo(w, h); ctx.fill();
  }

  private burst(x: number, y: number): void {
    const colours = this.theme.isDarkTheme() ? ['#ffd76a', '#ff7ac6', '#6ee7ff', '#a5b4fc'] : ['#c98a00', '#d61f86', '#0284a8', '#4f46e5'];
    const colour = colours[Math.floor(Math.random() * 4)];
    for (let i = 0; i < 72; i++) {
      const a = i / 36 * Math.PI * 2, v = Math.min(210, this.w * .24) * (i < 36 ? .85 + Math.random() * .15 : .3 + Math.random() * .3);
      this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 1.4, a, age: 0, life: 1.1 + Math.random() * .7, colour, mass: 0 });
    }
  }

  private sky(ctx: CanvasRenderingContext2D, dt: number): void {
    if ((this.due -= dt) <= 0) {
      this.due = .45 + Math.random() * .7;
      // Off to the sides, so the words in the middle stay easy to read.
      const side = Math.random() * .13;
      this.burst(this.w * (Math.random() < .5 ? side : 1 - side), this.h * (.12 + Math.random() * .4));
    }
    const drag = Math.exp(-1.6 * dt);
    ctx.lineCap = 'round'; ctx.lineWidth = 2.4;
    this.bits = this.bits.filter(b => {
      b.vx *= drag; b.vy = b.vy * drag + 46 * dt; b.x += b.vx * dt; b.y += b.vy * dt;
      ctx.globalAlpha = Math.max(0, 1 - b.age / b.life) ** .6; ctx.strokeStyle = b.colour;
      ctx.beginPath(); ctx.moveTo(b.x - b.vx * .13, b.y - b.vy * .13); ctx.lineTo(b.x, b.y); ctx.stroke();
      return (b.age += dt) < b.life;
    });
  }
}

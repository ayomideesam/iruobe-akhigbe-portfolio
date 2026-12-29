import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, NgZone, inject } from '@angular/core';
import { SeasonService } from '../core/services/season.service';
import { ThemeService } from '../core/services/theme.service';
import { prefersStill, trimsFor } from './trims';

interface Bit { x: number; y: number; vx: number; vy: number; r: number; a: number; age: number; life: number; colour: string }

const HEAP = 26, COLUMN = 8;

/** Adds one flake to the heap. Loose snow slides to the lower neighbour, so the drift stays soft. */
export function settle(heap: number[], at: number, amount: number): void {
  let i = Math.max(0, Math.min(heap.length - 1, at));
  for (let n = 0; n < 12; n++) {
    const left = heap[i - 1] ?? Infinity, right = heap[i + 1] ?? Infinity, low = Math.min(left, right);
    if (heap[i] - low < 1.4) break;
    i += left <= right ? -1 : 1;
  }
  heap[i] = Math.min(HEAP, heap[i] + amount);
}

/**
 * Fills the panel that closes a page. Before the New Year it is a snow globe: the snow settles, and a
 * press on the panel shakes it up again. Then it is a sky of fireworks, and on 4 January sticky notes.
 */
@Component({
  selector: 'app-season-finale',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: ``,
  styles: `
    :host { position: absolute; inset: 0; pointer-events: none; }
    :host ::ng-deep canvas { display: block; width: 100%; height: 100%; }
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
  private w = 0;
  private h = 0;
  private raf = 0;
  private last = 0;
  private due = 0;

  ngAfterViewInit(): void {
    const panel = this.host.closest('.cta-panel');
    if (prefersStill() || !panel || !(this.ctx = this.canvas.getContext('2d'))) return;
    this.canvas.setAttribute('aria-hidden', 'true');
    this.host.append(this.canvas);
    this.zone.runOutsideAngular(() => {
      const seen = new IntersectionObserver(([e]) => {
        cancelAnimationFrame(this.raf);
        this.raf = 0;
        if (e.isIntersecting) { this.last = performance.now(); this.raf = requestAnimationFrame(this.frame); }
      });
      const shake = (e: Event) => { if (!(e.target as Element).closest('a, button')) this.shake(); };
      seen.observe(this.host);
      panel.addEventListener('click', shake);
      this.destroyRef.onDestroy(() => { seen.disconnect(); panel.removeEventListener('click', shake); cancelAnimationFrame(this.raf); });
    });
  }

  private shake(): void {
    this.heap.forEach((tall, i) => {
      if (tall < 2 || this.bits.length > 260) return;
      this.bits.push(this.flake(i * COLUMN, this.h - tall, -120 - Math.random() * 330));
      this.heap[i] = tall * .3;
    });
  }

  private flake(x: number, y: number, vy = 0): Bit {
    return { x, y, vx: (Math.random() - .5) * (vy ? 160 : 14), vy, r: 1.2 + Math.random() * 2.2, a: Math.random() * 6, age: 0, life: Infinity, colour: '' };
  }

  private readonly frame = (now: number): void => {
    const style = trimsFor(this.season.day())?.sparks, ctx = this.ctx!, dpr = Math.min(devicePixelRatio || 1, 2), dt = Math.min(.04, (now - this.last) / 1000);
    this.last = now;
    const w = this.host.clientWidth, h = this.host.clientHeight;
    if (w !== this.w || h !== this.h) {
      this.canvas.width = Math.round(w * dpr); this.canvas.height = Math.round(h * dpr);
      this.w = w; this.h = h; this.bits = [];
      this.heap = Array.from({ length: Math.ceil(w / COLUMN) + 1 }, (_, i) => 5 + 3 * Math.sin(i * .21) + 2 * Math.sin(i * .57));
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    if (style === 'fireworks') this.sky(ctx, dt); else this.fall(ctx, dt, style === 'notes');
    ctx.globalAlpha = 1;
    this.raf = style ? requestAnimationFrame(this.frame) : 0;
  };

  private fall(ctx: CanvasRenderingContext2D, dt: number, notes: boolean): void {
    const { w, h } = this, dark = this.theme.isDarkTheme(), most = notes ? w / 60 : w / 11;
    if (this.bits.length < most && Math.random() < dt * (notes ? 3 : 26)) this.bits.push(this.flake(Math.random() * w, -8));
    ctx.fillStyle = dark ? '#e9f1ff' : '#9db7dc';
    this.bits = this.bits.filter(b => {
      const ease = 1 - Math.exp(-2 * dt), pace = notes ? 42 : 24 + b.r * 12;
      b.vy += (pace - b.vy) * ease; b.vx += (Math.sin(b.age * 1.3 + b.a) * 16 - b.vx) * ease;
      b.age += dt; b.x += b.vx * dt; b.y += b.vy * dt;
      const column = Math.round(b.x / COLUMN);
      if (!notes && b.vy > 0 && b.y >= h - (this.heap[column] ?? 0)) { settle(this.heap, column, b.r * .5); return false; }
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

  private sky(ctx: CanvasRenderingContext2D, dt: number): void {
    const dark = this.theme.isDarkTheme();
    if ((this.due -= dt) <= 0) {
      this.due = .45 + Math.random() * .7;
      const colours = dark ? ['#ffd76a', '#ff7ac6', '#6ee7ff', '#a5b4fc'] : ['#c98a00', '#d61f86', '#0284a8', '#4f46e5'];
      // Off to the sides, so the words in the middle stay easy to read.
      const side = Math.random() * .13, x = this.w * (Math.random() < .5 ? side : 1 - side), y = this.h * (.12 + Math.random() * .4), colour = colours[Math.floor(Math.random() * 4)];
      for (let i = 0; i < 72; i++) {
        const a = i / 36 * Math.PI * 2, v = Math.min(210, this.w * .24) * (i < 36 ? .85 + Math.random() * .15 : .3 + Math.random() * .3);
        this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 1.4, a, age: 0, life: 1.1 + Math.random() * .7, colour });
      }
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

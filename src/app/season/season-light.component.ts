import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, NgZone, computed, inject, viewChild } from '@angular/core';
import { SeasonService } from '../core/services/season.service';
import { ThemeService } from '../core/services/theme.service';
import { uiScale } from '../core/utils/ui-scale';
import { prefersStill, trimsFor } from './trims';

interface Mark { x: number; y: number; age: number; /** Written under the headline: it stays. */ stays: boolean; /** Starts a new stroke. */ lift: boolean }
interface Fleck { x: number; y: number; vx: number; vy: number; age: number; life: number }

const FADE = 2.4;

/** The flourish under the headline: a wave with one loop, written from left to right. */
export function flourish(x: number, y: number, w: number): [number, number][] {
  const r = Math.min(16, w * .055);
  return Array.from({ length: 91 }, (_, i) => {
    const u = i / 90, turn = Math.min(1, Math.max(0, (u - .54) / .13)) * Math.PI * 2;
    return [x + w * u + Math.sin(turn) * r * 1.35, y + Math.sin(u * Math.PI * 2) * 5 - (1 - Math.cos(turn)) * r * .8];
  });
}

/**
 * Writes under the headline with a burning sparkler, then hands it over: moving a pointer across the top of
 * the page paints with light that fades like a long exposure. On 4 January it is a highlighter instead.
 */
@Component({
  selector: 'app-season-light',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
  template: `
    <canvas #canvas></canvas>
    <img #tool [src]="pen() ? 'assets/season/highlighter.webp' : 'assets/season/bit-sparkler.webp'" alt="" [attr.width]="pen() ? 130 : 115" [attr.height]="pen() ? 127 : 130" [class.pen]="pen()">
  `,
  styles: `
    :host { position: absolute; inset: -30px 0 -20px; z-index: -1; pointer-events: none; }
    canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
    /* Its burning tip, or the felt tip of the pen, sits exactly on the point it draws. */
    img { position: absolute; left: 0; top: 0; width: 74px; height: auto; margin: -29px 0 0 -40px; opacity: 0; }
    img.pen { width: 62px; margin: -59px 0 0 -2px; }
    @media print { :host { display: none; } }
  `
})
export class SeasonLightComponent implements AfterViewInit {
  private readonly season = inject(SeasonService);
  private readonly theme = inject(ThemeService);
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly tool = viewChild.required<ElementRef<HTMLImageElement>>('tool');
  protected readonly pen = computed(() => trimsFor(this.season.day())?.sparks === 'notes');

  private ctx: CanvasRenderingContext2D | null = null;
  private marks: Mark[] = [];
  private flecks: Fleck[] = [];
  private path: [number, number][] = [];
  private written = 0;
  private tip: [number, number] = [0, 0];
  private hand: [number, number] | null = null;
  private painting = false;
  private w = 0;
  private h = 0;
  private raf = 0;
  private last = 0;

  ngAfterViewInit(): void {
    const section = this.host.closest('section'), word = section?.querySelector('.gradient-text');
    if (!section || !word || !(this.ctx = this.canvas().nativeElement.getContext('2d'))) return;
    const still = prefersStill();
    this.zone.runOutsideAngular(() => {
      const off = new AbortController(), on = { signal: off.signal, passive: true };
      const place = (e: PointerEvent) => { const b = this.host.getBoundingClientRect(), z = uiScale(); this.hand = [(e.clientX - b.left) / z, (e.clientY - b.top) / z]; };
      const leave = () => { this.hand = null; };
      if (!still) {
        section.addEventListener('pointermove', place, on);
        section.addEventListener('pointerdown', place, on);
        for (const end of ['pointerleave', 'pointercancel'] as const) section.addEventListener(end, leave, on);
      }
      const measure = () => {
        const w = this.host.clientWidth, h = this.host.clientHeight, dpr = Math.min(devicePixelRatio * uiScale() || 1, 2), canvas = this.canvas().nativeElement;
        if (!w || (w === this.w && h === this.h)) return;
        this.w = w; this.h = h;
        canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
        this.ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
        const range = document.createRange();
        range.selectNodeContents(word);
        const text = range.getBoundingClientRect(), box = this.host.getBoundingClientRect(), z = uiScale();
        this.path = flourish((text.left - box.left) / z, (text.bottom - box.top) / z + 22, text.width / z);
        this.marks = []; this.written = 0; this.tip = [...this.path[0]];
        if (still) { this.marks = this.path.map(([x, y], i) => ({ x, y, age: 0, stays: true, lift: !i })); this.tip = [...this.path[90]]; this.draw(0); }
      };
      const size = new ResizeObserver(measure);
      size.observe(this.host);
      const seen = new IntersectionObserver(([e]) => {
        cancelAnimationFrame(this.raf);
        this.raf = 0;
        if (e.isIntersecting && !still) { this.last = 0; this.raf = requestAnimationFrame(this.frame); }
      });
      seen.observe(this.host);
      this.destroyRef.onDestroy(() => { off.abort(); size.disconnect(); seen.disconnect(); cancelAnimationFrame(this.raf); });
    });
  }

  private readonly frame = (now: number): void => {
    this.raf = requestAnimationFrame(this.frame);
    const dt = this.last ? Math.min(.034, Math.max(0, (now - this.last) / 1000)) : .016;
    this.last = now;
    if (!this.path.length) return;
    if (this.written < this.path.length) {
      const until = Math.min(this.path.length, this.written + dt * 62);
      for (let i = Math.floor(this.written); i < Math.floor(until); i++) this.marks.push({ x: this.path[i][0], y: this.path[i][1], age: 0, stays: true, lift: i === 0 });
      this.written = until;
      this.tip = [...this.path[Math.min(this.path.length - 1, Math.floor(until))]];
    } else {
      const goal = this.hand ?? this.path[this.path.length - 1], ease = 1 - Math.exp(-(this.hand ? 17 : 5) * dt);
      this.tip = [this.tip[0] + (goal[0] - this.tip[0]) * ease, this.tip[1] + (goal[1] - this.tip[1]) * ease];
      if (this.hand) this.marks.push({ x: this.tip[0], y: this.tip[1], age: 0, stays: false, lift: !this.painting });
      this.painting = !!this.hand;
    }
    this.marks = this.marks.filter(m => m.stays || (m.age += dt) < FADE);
    this.draw(dt);
  };

  private draw(dt: number): void {
    const ctx = this.ctx!, dark = this.theme.isDarkTheme(), pen = this.pen(), [x, y] = this.tip, writing = this.written < this.path.length || !!this.hand;
    ctx.clearRect(0, 0, this.w, this.h);
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.globalCompositeOperation = dark && !pen ? 'lighter' : 'source-over';
    // Soft light first, then the hot core.
    const passes: [string, number, number][] = pen ? [[dark ? '#e6ff3d' : '#dff000', 11, dark ? .8 : .95]] : dark ? [['#ff9a2e', 15, .13], ['#ffc65c', 6, .42], ['#fff6da', 2, .95]] : [['#ffb43d', 12, .2], ['#f08a00', 4.5, .75], ['#b45309', 1.4, .85]];
    for (const [colour, width, alpha] of passes) {
      ctx.strokeStyle = colour; ctx.lineWidth = width;
      for (let i = 1; i < this.marks.length; i++) {
        const a = this.marks[i - 1], b = this.marks[i];
        if (b.lift) continue;
        ctx.globalAlpha = alpha * (b.stays ? 1 : (1 - b.age / FADE) ** 1.4);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
    }
    if (!pen && dt) {
      for (let n = writing ? 4 : 1; n > 0; n--) {
        const a = Math.random() * 6.3, v = 40 + Math.random() * 190;
        this.flecks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, life: .22 + Math.random() * .5 });
      }
      this.flecks = this.flecks.filter(f => (f.age += dt) < f.life);
      ctx.lineWidth = 1.3;
      for (const f of this.flecks) {
        f.vy += 260 * dt; f.x += f.vx * dt; f.y += f.vy * dt;
        ctx.globalAlpha = 1 - f.age / f.life; ctx.strokeStyle = dark ? '#ffdf9a' : '#d97706';
        ctx.beginPath(); ctx.moveTo(f.x - f.vx * .035, f.y - f.vy * .035); ctx.lineTo(f.x, f.y); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    const tool = this.tool().nativeElement;
    tool.style.opacity = '1';
    tool.style.transform = `translate(${x}px, ${y}px)${pen ? '' : ` rotate(${Math.random() * 7}deg) scale(${.94 + Math.random() * .12})`}`;
  }
}

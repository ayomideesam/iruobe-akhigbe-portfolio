import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, NgZone, computed, effect, inject, input, signal, viewChild } from '@angular/core';
import { SeasonService } from '../core/services/season.service';
import { Glyph, HORIZON, SHOWS, Show, glow, glyphs, keepLetters, light, paintPostcard, paintStill, skyName, skylineBox } from './name-lights';
import { uiScale } from '../core/utils/ui-scale';
import { prefersStill, trimsFor } from './trims';

interface Dot { x: number; y: number; vx: number; vy: number; tx: number; ty: number; phase: number; age: number; wait: number }
interface Letter { ch: string; colour: string; dots: Dot[]; /** Seconds until its rocket arrives; the dots are dark until then. */ due: number; from: [number, number]; to: [number, number] }
interface Ember { x: number; y: number; vx: number; vy: number; age: number; life: number; colour: string; r: number }

/**
 * Lagos at night above the message form. Every letter typed into the name field goes up as its own rocket,
 * bursts, and gathers itself into that letter, with its light on the water. Over Christmas the letters come
 * down as shooting stars; on 4 January they are drones at sunrise. What is typed never leaves the page here.
 */
@Component({
  selector: 'app-season-sky',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <canvas #canvas aria-hidden="true"></canvas>
    <div class="bar">
      @if (name()) {
        <span class="say">{{ lit() }}</span>
        @if (!still) { <button type="button" (click)="again()">Again</button> }
        <button type="button" class="keep" (click)="keep()">Keep the picture</button>
      } @else { <span class="say">{{ show()?.invite }}</span> }
    </div>
  `,
  styles: `
    :host { position: relative; display: block; height: 100%; border-radius: 18px; overflow: hidden; background: #0a1226; box-shadow: 0 24px 60px -30px rgba(0, 0, 0, .8), inset 0 0 0 1px rgba(255, 255, 255, .12); isolation: isolate; }
    canvas { position: absolute; inset: 0; width: 100%; height: 100%; touch-action: pan-y; cursor: crosshair; }
    .bar { position: absolute; left: 12px; right: 12px; bottom: 10px; display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 8px; pointer-events: none; }
    .say { margin-right: auto; padding: 7px 13px; border-radius: 12px; background: rgba(6, 11, 28, .72); color: #fff; font: 600 .8rem/1.35 Sora, sans-serif; }
    button { min-height: 36px; padding: 0 14px; border: 1px solid rgba(255, 255, 255, .34); border-radius: 18px; background: rgba(6, 11, 28, .72); color: #fff; font: 600 .78rem/1.2 Sora, sans-serif; cursor: pointer; pointer-events: auto; transition: transform .25s cubic-bezier(.34, 1.7, .5, 1); }
    .keep { border-color: transparent; background: #ffc94d; color: #241600; }
    button:hover { transform: translateY(-2px); }
    button:active { transform: scale(.96); }
    button:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
    @media (hover: none) { button { min-height: 44px; border-radius: 22px; } }
    @media (max-width: 520px) { .bar { left: 8px; right: 8px; bottom: 8px; gap: 6px; } .say { flex: 1 1 100%; font-size: .74rem; } button { flex: 1; } }
    @media print { :host { display: none; } }
  `
})
export class SeasonSkyComponent implements AfterViewInit {
  /** What the visitor has typed so far. */
  readonly text = input<string | null | undefined>('');
  private readonly season = inject(SeasonService);
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');

  private readonly style = computed(() => trimsFor(this.season.day())?.sparks ?? null);
  protected readonly show = computed<Show | null>(() => { const s = this.style(); return s ? SHOWS[s] : null; });
  protected readonly name = computed(() => skyName(this.text()));
  protected readonly lit = computed(() => this.style() === 'notes' ? 'Good morning from Lagos.' : 'Look up. That is you, over Lagos.');
  protected readonly still = prefersStill();

  private readonly picture = signal<HTMLImageElement | null>(null);
  private ctx: CanvasRenderingContext2D | null = null;
  private letters: Letter[] = [];
  private embers: Ember[] = [];
  private grain = 4;
  private w = 0;
  private h = 0;
  private raf = 0;
  private last = 0;
  private time = 0;
  private quiet = 0;
  private cheered = true;
  private idle = .6;
  private pointer: [number, number] | null = null;

  constructor() {
    effect(() => {
      const name = this.name();
      if (!this.picture()) return;
      this.zone.runOutsideAngular(() => this.still ? this.drawStill() : this.spell(name));
    });
  }

  ngAfterViewInit(): void {
    const canvas = this.canvas().nativeElement, show = this.show();
    if (!show || !(this.ctx = canvas.getContext('2d'))) return;
    this.zone.runOutsideAngular(() => {
      const off = new AbortController(), on = { signal: off.signal };
      const place = (e: PointerEvent): [number, number] => { const b = canvas.getBoundingClientRect(), z = uiScale(); return [(e.clientX - b.left) / z, (e.clientY - b.top) / z]; };
      canvas.addEventListener('pointermove', e => { this.pointer = place(e); }, on);
      canvas.addEventListener('pointerleave', () => { this.pointer = null; }, on);
      canvas.addEventListener('click', e => { const [x, y] = place(e as PointerEvent); this.touch(x, y); }, on);

      const seen = new IntersectionObserver(([e]) => {
        cancelAnimationFrame(this.raf);
        this.raf = 0;
        if (e.isIntersecting && this.picture() && !this.still) { this.last = 0; this.raf = requestAnimationFrame(this.frame); }
      });
      // The skyline is fetched only when the form is close.
      const near = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        near.disconnect();
        const img = new Image();
        img.src = `assets/season/${show.picture}.webp`;
        void Promise.all([img.decode(), document.fonts?.load('600 100px Outfit').catch(() => null)]).then(() => {
          if (off.signal.aborted) return;
          this.measure();
          this.picture.set(img);
          seen.observe(this.host);
        }, () => { /* no picture: the panel stays a dark sky with its invitation */ });
      }, { rootMargin: '500px' });
      const size = new ResizeObserver(() => { if (this.measure()) { if (this.still) this.drawStill(); else this.spell(this.name()); } });
      near.observe(this.host);
      size.observe(this.host);
      this.destroyRef.onDestroy(() => { off.abort(); seen.disconnect(); near.disconnect(); size.disconnect(); cancelAnimationFrame(this.raf); });
    });
  }

  /** Lets everything fall and launches the whole name again. */
  protected again(): void {
    this.zone.runOutsideAngular(() => { this.letters.forEach(l => this.drop(l)); this.letters = []; this.spell(this.name()); });
  }

  /** Saves the sky as a picture. On a phone that can share files it opens the share sheet. */
  protected async keep(): Promise<void> {
    const picture = this.picture(), show = this.show(), out = document.createElement('canvas'), ctx = out.getContext('2d');
    if (!picture || !show || !ctx) return;
    out.width = 1600; out.height = 1120;
    paintPostcard(ctx, this.name(), show, picture);
    const blob = await new Promise<Blob | null>(done => out.toBlob(done, 'image/jpeg', .92));
    if (!blob) return;
    const file = new File([blob], 'my-name-over-lagos.jpg', { type: 'image/jpeg' });
    if (matchMedia('(hover: none)').matches && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; }
    }
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob); link.download = file.name; link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 4000);
  }

  private measure(): boolean {
    const w = this.host.clientWidth, h = this.host.clientHeight, dpr = Math.min(devicePixelRatio * uiScale() || 1, 2), canvas = this.canvas().nativeElement;
    if (!w || !h || (w === this.w && h === this.h)) return false;
    this.w = w; this.h = h;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    this.ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    return true;
  }

  private drawStill(): void {
    const picture = this.picture(), show = this.show();
    if (picture && show && this.ctx) paintStill(this.ctx, this.w, this.h, this.name(), show, picture);
  }

  private spell(name: string): void {
    const show = this.show();
    if (!show || !this.w) return;
    const next = glyphs(name, this.w, this.h, this.w < 560 ? 720 : 1300), kept = keepLetters(this.letters.map(l => l.ch), next.glyphs.map(g => g.ch));
    this.letters.forEach((l, i) => { if (!kept.includes(i)) this.drop(l); });
    if (next.size) this.grain = next.size;
    let launched = 0;
    this.letters = next.glyphs.map((g, i) => {
      const old = this.letters[kept[i]], colour = show.colours[i % show.colours.length];
      if (!old) return this.launch(g, colour, g.points.length ? launched++ * .09 : 0);
      old.colour = colour; old.to = [g.x, g.y];
      old.dots = g.points.map(([tx, ty], n) => {
        const d = old.dots[n] ?? { ...(old.dots[Math.floor(Math.random() * old.dots.length)] ?? this.dot(g.x, g.y)), phase: Math.random() * 6.3 };
        return Object.assign(d, { tx, ty });
      });
      return old;
    });
    this.quiet = 0; this.cheered = !name;
  }

  private dot(x: number, y: number): Dot { return { x, y, vx: 0, vy: 0, tx: x, ty: y, phase: Math.random() * 6.3, age: 0, wait: 0 }; }

  private launch(g: Glyph, colour: string, delay: number): Letter {
    const { w, h } = this, style = this.style(), line = h * HORIZON;
    const from: [number, number] = style === 'stars' ? [g.x - w * .3, -h * .18] : [g.x + (Math.random() - .5) * w * .06, line];
    return {
      ch: g.ch, colour, due: delay + (style === 'notes' ? 0 : .52), from, to: [g.x, g.y],
      dots: g.points.map(([tx, ty], n) => {
        const d = this.dot(g.x, g.y), a = Math.random() * 6.3, v = (.25 + Math.random() * .75) * Math.min(300, h * .95);
        // Drones take off one by one from a row on the shore. Everything else starts as a burst.
        return style === 'notes' ? { ...d, tx, ty, x: tx + (Math.random() - .5) * 30, y: line - 1, wait: delay + n / g.points.length * .7 } : { ...d, tx, ty, vx: Math.cos(a) * v, vy: Math.sin(a) * v };
      })
    };
  }

  /** A letter that is gone lets go of its light, which falls towards the water. */
  private drop(l: Letter): void {
    if (l.due > 0) return;
    l.dots.forEach((d, i) => { if (i % 2 === 0) this.embers.push({ x: d.x, y: d.y, vx: d.vx * .3 + (Math.random() - .5) * 50, vy: -Math.random() * 40, age: 0, life: .9 + Math.random() * .7, colour: l.colour, r: this.grain }); });
  }

  private burst(x: number, y: number, colour: string, reach: number, count = 64): void {
    for (let i = 0; i < count; i++) {
      const a = i / count * Math.PI * 4 + Math.random() * .1, v = reach * (i < count / 2 ? .86 + Math.random() * .14 : .3 + Math.random() * .4);
      this.embers.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, life: 1 + Math.random() * .8, colour, r: Math.max(2.4, this.h * .009) });
    }
  }

  private touch(x: number, y: number): void {
    const colours = this.show()?.colours;
    if (!colours || this.still) return;
    for (const l of this.letters) for (const d of l.dots) {
      const dx = d.x - x, dy = d.y - y, far = Math.hypot(dx, dy) || 1, push = 620 * Math.exp(-far / (this.h * .55));
      d.vx += dx / far * push + (Math.random() - .5) * 90; d.vy += dy / far * push + (Math.random() - .5) * 90;
    }
    if (y < this.h * HORIZON) this.burst(x, y, colours[Math.floor(Math.random() * colours.length)], this.h * .5);
  }

  private readonly frame = (now: number): void => {
    this.raf = requestAnimationFrame(this.frame);
    const ctx = this.ctx!, picture = this.picture()!, show = this.show(), style = this.style(), { w, h } = this;
    const dt = this.last ? Math.min(.034, Math.max(0, (now - this.last) / 1000)) : .016;
    this.last = now; this.time += dt;
    if (!show) return;
    const t = this.time, box = skylineBox(w, h, picture.naturalWidth, picture.naturalHeight);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    ctx.drawImage(picture, box.x, box.y, box.w, box.h);
    ctx.globalCompositeOperation = 'lighter';
    if (this.letters.length) this.cheer(dt, show, style); else this.waiting(ctx, dt, show, style);
    for (const l of this.letters) this.letter(ctx, l, dt, t, style);

    const drag = Math.exp(-1.5 * dt);
    this.embers = this.embers.filter(e => (e.age += dt) < e.life && e.y < h * HORIZON + 4);
    if (this.embers.length > 900) this.embers.splice(0, this.embers.length - 900);
    this.embers.forEach((e, i) => {
      e.vx *= drag; e.vy = e.vy * drag + 62 * dt; e.x += e.vx * dt; e.y += e.vy * dt;
      light(ctx, e.colour, e.x, e.y, e.r * 1.6, (1 - e.age / e.life) ** .7, h, t, i % 3 === 0);
    });
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  };

  /** Before anyone types: something small going on in the distance. */
  private waiting(ctx: CanvasRenderingContext2D, dt: number, show: Show, style: string | null): void {
    const { w, h } = this;
    if (style === 'notes') {
      for (let i = 0; i < 26; i++) light(ctx, show.colours[i % 3], w * (.5 + .36 * Math.sin(this.time * .21 + i * .24)), h * (.34 + .13 * Math.sin(this.time * .5 + i * .5)), 5, .8, h, this.time, true);
      return;
    }
    if ((this.idle -= dt) > 0) return;
    this.idle = 1.1 + Math.random() * 1.2;
    this.burst(w * (.1 + Math.random() * .8), h * (.14 + Math.random() * .34), show.colours[Math.floor(Math.random() * show.colours.length)], h * (.2 + Math.random() * .3), 46);
  }

  /** Once the typing stops, the name gets its applause, and the rest of the city keeps celebrating beside it. */
  private cheer(dt: number, show: Show, style: string | null): void {
    if (style !== 'notes' && (this.idle -= dt) < 0) {
      this.idle = 1.6 + Math.random() * 1.6;
      this.burst(this.w * (Math.random() < .5 ? .02 + Math.random() * .12 : .86 + Math.random() * .12), this.h * (.12 + Math.random() * .4), show.colours[Math.floor(Math.random() * show.colours.length)], this.h * (.2 + Math.random() * .2), 40);
    }
    if (this.cheered || (this.quiet += dt) < 1.7) return;
    this.cheered = true;
    if (style === 'notes' || this.letters.length < 2) return;
    [[.08, .22], [.92, .18], [.16, .56], [.85, .55]].forEach(([x, y], i) => setTimeout(() => this.burst(this.w * x, this.h * y, show.colours[i % show.colours.length], this.h * .55, 84), i * 230));
  }

  private letter(ctx: CanvasRenderingContext2D, l: Letter, dt: number, t: number, style: string | null): void {
    const { h } = this;
    if (l.due > 0) {
      l.due -= dt;
      const p = 1 - Math.max(0, l.due) / .52;
      if (p < 0) return;
      const ease = style === 'stars' ? p * p : 1 - (1 - p) ** 2;
      const x = l.from[0] + (l.to[0] - l.from[0]) * ease, y = l.from[1] + (l.to[1] - l.from[1]) * ease;
      for (let i = 0; i < 9; i++) { const k = i * .035; light(ctx, i < 2 ? '#ffffff' : l.colour, x - (l.to[0] - l.from[0]) * k, y - (l.to[1] - l.from[1]) * k, 7 - i * .6, .9 - i * .09, h, t, true); }
      if (l.due > 0) return;
      for (const d of l.dots) { d.x = l.to[0]; d.y = l.to[1]; }
      ctx.globalAlpha = .8;
      ctx.drawImage(glow(l.colour), l.to[0] - h * .5, l.to[1] - h * .5, h, h);
    }
    const drones = style === 'notes', pull = drones ? 9 : 30, hold = Math.exp(-(drones ? 5.2 : 6.4) * dt), near = this.pointer, reach = h * .16;
    l.dots.forEach((d, i) => {
      if ((d.wait -= dt) > 0) return;
      d.age += dt;
      // Let the burst open before the letter calls its light back.
      const call = drones ? 1 : Math.min(1, Math.max(0, (d.age - .22) * 2.4));
      d.vx = (d.vx + (d.tx - d.x) * pull * call * dt) * (call ? hold : Math.exp(-2 * dt));
      d.vy = (d.vy + (d.ty - d.y) * pull * call * dt) * (call ? hold : Math.exp(-2 * dt));
      if (near) {
        const dx = d.x - near[0], dy = d.y - near[1], far = Math.hypot(dx, dy) || 1;
        if (far < reach) { d.vx += dx / far * (1 - far / reach) * 900 * dt; d.vy += dy / far * (1 - far / reach) * 900 * dt; }
      }
      d.x += d.vx * dt; d.y += d.vy * dt;
      const blink = drones ? .82 + .18 * Math.sin(t * 2 + d.phase) : .74 + .26 * Math.sin(t * 4.2 + d.phase);
      light(ctx, l.colour, d.x, d.y, this.grain * (drones ? 1.3 : 1.55), blink, h, t, i % 2 === 0);
    });
    if (!drones && l.dots.length && Math.random() < dt * .8) {
      const d = l.dots[Math.floor(Math.random() * l.dots.length)];
      this.embers.push({ x: d.x, y: d.y, vx: 0, vy: 8, age: 0, life: 1.5, colour: l.colour, r: this.grain * .8 });
    }
  }
}

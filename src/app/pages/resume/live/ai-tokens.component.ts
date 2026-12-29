import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, NgZone, inject, signal, viewChild } from '@angular/core';

/** Splits a line the way a model reads it: short pieces, long words in several. Returns offsets into the text. */
export function tokenise(text: string): [number, number][] {
  const out: [number, number][] = [];
  for (const { 0: word, index } of text.matchAll(/\S+/g)) {
    let at = 0;
    while (word.length - at > 6) { out.push([index + at, index + at + 4]); at += 4; }
    out.push([index + at, index + word.length]);
  }
  return out;
}

/** The emblem's shapes for a line, chosen by what the line says. Versions are read from it, so they stay current. */
export function shapesFor(line: string): readonly string[] {
  const versions = line.match(/\d+\.\d+/g);
  if (versions) return versions;
  return /MCP/.test(line) ? ['plug'] : /\.md/.test(line) ? ['#'] : /tests/.test(line) ? ['tick'] : ['spark'];
}

/** The card the effect plays on. The direct parent is a `display: contents` wrapper: it has no box, so it is never "seen". */
export function cardOf(host: Element): HTMLElement | null { return host.closest<HTMLElement>('.skill-tier'); }

interface Dot { x: number; y: number; vx: number; vy: number; colour: string; late: number }
interface Piece { x: number; y: number; w: number; h: number; at: number; colour: string; cover: string; good: boolean }
interface Flight { dot: number; piece: Piece; from: number; fx: number; fy: number; bend: number }

const DOTS = 360, RADIUS = 23, GAP = 58, FLY = 430;
const PALETTE = ['#e07b58', '#8b7cf6', '#35a878', '#dfa32c', '#4f94ee'], GREEN = '#2fb277';
const TINT: Record<string, string> = { spark: '#e07b58', plug: '#4f94ee', '#': '#dfa32c', tick: GREEN };

/**
 * The AI tier of the skills at work. Its emblem is made of tokens: they fly out and write the lines of the card one
 * piece at a time, tick off the tests and audits, then gather again. Pointing at a line has it written again and turns
 * the emblem into what that line is about. The words stay in the page throughout: the canvas only covers and uncovers them.
 */
@Component({
  selector: 'app-ai-tokens',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', '[class.on]': 'on()' },
  template: `<span class="edge"><i></i></span><canvas #canvas></canvas>`,
  styles: `
    :host { position: absolute; inset: 0; pointer-events: none; }
    canvas { position: absolute; left: -10px; top: -32px; width: calc(100% + 32px); height: calc(100% + 42px); }
    /* A comet running round the frame: a turning cone of light seen only through a ring as thin as the border. */
    .edge { position: absolute; inset: -1.5px; border-radius: 11px; padding: 2px; overflow: hidden; opacity: 0; transition: opacity .8s; mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0); }
    .edge i { position: absolute; left: 50%; top: 50%; width: 170%; aspect-ratio: 1; margin: -85% 0 0 -85%; background: conic-gradient(transparent 0 62%, #8b7cf6 80%, #e07b58 93%, #ffe9dc 98%, transparent 100%); animation: turn 5.5s linear infinite paused; pointer-events: none; }
    :host(.on) .edge { opacity: 1; }
    :host(.on) .edge i { animation-play-state: running; }
    @keyframes turn { to { transform: rotate(1turn); } }
    @media (prefers-reduced-motion: reduce) { .edge { display: none; } }
    @media print { :host { display: none; } }
  `
})
export class AiTokensComponent implements AfterViewInit {
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  protected readonly on = signal(false);

  private ctx: CanvasRenderingContext2D | null = null;
  private card!: HTMLElement;
  private width = 0;
  private size = '';
  private dots: Dot[] = [];
  private pieces: Piece[] = [];
  private flights: Flight[] = [];
  private shapes: readonly string[] = ['spark'];
  private queue: { at: number; shapes: readonly string[] }[] = [];
  private shapeSince = 0;
  private ringAt = -9999;
  private raf = 0;
  private pointer: [number, number] | null = null;
  private readonly points = new Map<string, Float32Array>();

  ngAfterViewInit(): void {
    const card = cardOf(this.host);
    this.ctx = this.canvas().nativeElement.getContext('2d');
    if (!card || !this.ctx) return;
    this.card = card;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.zone.runOutsideAngular(() => {
      let written = false, wait: ReturnType<typeof setTimeout> | undefined;
      const lines = this.lines();
      const sized = new ResizeObserver(() => {
        const writing = this.pieces.length > 0;
        if (!this.fit()) return;
        if (still) this.paint(0, true); else if (writing) this.write(lines); // the lines moved, so start them again
      });
      const seen = new IntersectionObserver(entries => {
        const e = entries[entries.length - 1]; // a fast scroll can report several crossings at once
        this.on.set(e.isIntersecting && !still);
        cancelAnimationFrame(this.raf);
        if (!e.isIntersecting || still) return;
        this.raf = requestAnimationFrame(t => this.frame(t));
        if (!written) wait ??= setTimeout(() => { written = true; this.write(lines); }, 450);
      }, { threshold: .3 });
      const enter = (line: HTMLElement) => () => {
        this.show(shapesFor(line.textContent ?? ''));
        if (still) this.paint(0, true); else if (written && !this.pieces.length) this.write([line]);
      };
      const leave = () => { this.pointer = null; if (!this.queue.length) this.show(['spark']); if (still) this.paint(0, true); };
      const move = (e: PointerEvent) => { const r = this.canvas().nativeElement.getBoundingClientRect(), z = r.width / this.width; this.pointer = [(e.clientX - r.left) / z, (e.clientY - r.top) / z]; };
      const enters = lines.map(line => { const run = enter(line); line.addEventListener('pointerenter', run); return () => line.removeEventListener('pointerenter', run); });
      card.addEventListener('pointerleave', leave);
      card.addEventListener('pointermove', move, { passive: true });
      this.fit();
      sized.observe(card); seen.observe(card);
      this.destroyRef.onDestroy(() => {
        sized.disconnect(); seen.disconnect(); clearTimeout(wait); cancelAnimationFrame(this.raf);
        enters.forEach(stop => stop()); card.removeEventListener('pointerleave', leave); card.removeEventListener('pointermove', move);
      });
    });
  }

  private lines(): HTMLElement[] { return [...this.card.querySelectorAll<HTMLElement>('.skill-chip, .skill-tier-note')]; }
  private centre(): [number, number] { return [this.width - 34, 33]; }

  /** Measures the card again. False when nothing changed: a repeat report must not stop the writing halfway. */
  private fit(): boolean {
    const el = this.canvas().nativeElement, zoom = el.getBoundingClientRect().width / el.offsetWidth || 1, k = Math.min(devicePixelRatio * zoom, 3), size = `${el.offsetWidth}x${el.offsetHeight}@${k}`;
    if (size === this.size) return false;
    this.size = size;
    this.width = el.offsetWidth;
    el.width = Math.round(el.offsetWidth * k); el.height = Math.round(el.offsetHeight * k);
    this.ctx?.setTransform(k, 0, 0, k, 0, 0);
    this.pieces = []; this.flights = []; this.queue = []; this.show(['spark']);
    const [cx, cy] = this.centre(), at = this.shape('spark');
    this.dots = Array.from({ length: DOTS }, (_, i) => ({ x: cx + at[i * 2], y: cy + at[i * 2 + 1], vx: 0, vy: 0, colour: TINT['spark'], late: Math.random() * 140 }));
    return true;
  }

  private show(shapes: readonly string[]): void { this.shapes = shapes; this.shapeSince = performance.now(); }

  /** Has the lines written again, one after another, by tokens that leave the emblem. */
  private write(lines: readonly HTMLElement[]): void {
    const box = this.canvas().nativeElement.getBoundingClientRect(), z = box.width / this.width, now = performance.now();
    const paper = getComputedStyle(this.card.closest('.resume-left') ?? this.card).backgroundColor;
    let at = now + 520, n = 0;
    this.pieces = []; this.flights = []; this.queue = [];
    for (const line of lines) {
      const text = line.textContent ?? '', words = line.classList.contains('skill-chip') ? getComputedStyle(line).backgroundColor : paper;
      const nodes: Text[] = [], walk = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
      while (walk.nextNode()) nodes.push(walk.currentNode as Text);
      if (nodes.length !== 1) continue;
      if (lines.length > 1) this.queue.push({ at: at - 380, shapes: shapesFor(text) });
      for (const [from, to] of tokenise(text)) {
        const range = document.createRange();
        range.setStart(nodes[0], from); range.setEnd(nodes[0], to);
        const r = range.getBoundingClientRect(), word = text.slice(from, to);
        const piece: Piece = { x: (r.left - box.left) / z, y: (r.top - box.top) / z, w: r.width / z, h: r.height / z, at, colour: PALETTE[n % PALETTE.length], cover: words, good: /^(tests|audits)\b/.test(word) };
        if (piece.good) piece.colour = GREEN;
        this.pieces.push(piece);
        for (let k = 0; k < 4; k++) this.flights.push({ dot: (n * 4 + k) * 7 % DOTS, piece, from: at - FLY + k * 22, fx: 0, fy: 0, bend: (Math.random() - .5) * 90 });
        at += GAP; n++;
      }
      at += 150;
    }
    if (lines.length > 1) this.queue.push({ at: at + 500, shapes: ['spark'] });
  }

  private frame(now: number): void {
    this.paint(now, false);
    this.raf = requestAnimationFrame(t => this.frame(t));
  }

  private paint(now: number, still: boolean): void {
    const ctx = this.ctx!, [cx, cy] = this.centre();
    while (this.queue.length && now >= this.queue[0].at) {
      this.show(this.queue.shift()!.shapes);
      if (!this.queue.length && this.pieces.length > 14) this.ringAt = now;
    }
    ctx.clearRect(0, 0, this.width, this.canvas().nativeElement.offsetHeight);
    this.words(ctx, now);

    // The frame gives way to the emblem.
    const paper = getComputedStyle(this.card.closest('.resume-left') ?? this.card).backgroundColor;
    ctx.globalAlpha = 1; ctx.fillStyle = paper; ctx.beginPath(); ctx.arc(cx, cy, RADIUS + 3, 0, 7); ctx.fill();

    const age = now - this.shapeSince, name = this.shapes[Math.floor(Math.max(0, age) / 1150) % this.shapes.length], index = this.shapes.indexOf(name);
    const target = this.shape(name), tint = TINT[name] ?? PALETTE[index % 2];
    const turn = name === 'spark' ? now / 5200 : 0, breath = name === 'spark' ? 1 + Math.sin(now / 620) * .07 : 1, cos = Math.cos(turn) * breath, sin = Math.sin(turn) * breath;
    const busy = new Map<number, Flight>();
    this.flights = this.flights.filter(f => now < f.piece.at + 60);
    for (const f of this.flights) if (now >= f.from) busy.set(f.dot, f);

    this.dots.forEach((d, i) => {
      const f = busy.get(i);
      if (f) {
        if (!f.fx) { f.fx = d.x; f.fy = d.y; }
        const t = Math.min(1, (now - f.from) / Math.max(1, f.piece.at - f.from)), e = t * t * (3 - 2 * t), ex = f.piece.x + f.piece.w * ((i % 4) + .5) / 4, ey = f.piece.y + f.piece.h / 2;
        const px = d.x, py = d.y;
        d.x = f.fx + (ex - f.fx) * e + Math.sin(e * Math.PI) * f.bend; d.y = f.fy + (ey - f.fy) * e;
        d.vx = (d.x - px) * .4; d.vy = (d.y - py) * .4; d.colour = f.piece.colour;
      } else {
        const sx = target[i * 2], sy = target[i * 2 + 1], tx = cx + sx * cos - sy * sin, ty = cy + sx * sin + sy * cos;
        if (still) { d.x = tx; d.y = ty; d.colour = tint; }
        else if (age > d.late) {
          d.vx = (d.vx + (tx - d.x) * .12) * .7; d.vy = (d.vy + (ty - d.y) * .12) * .7;
          if (Math.abs(tx - d.x) + Math.abs(ty - d.y) < 22) d.colour = tint;
        }
        if (this.pointer && !still) {
          const dx = d.x - this.pointer[0], dy = d.y - this.pointer[1], far = Math.hypot(dx, dy);
          if (far < 15 && far > .1) { d.vx += dx / far * 1.9; d.vy += dy / far * 1.9; }
        }
        d.x += d.vx; d.y += d.vy;
      }
      ctx.globalAlpha = f ? 1 : .8 + (i % 5) * .05;
      ctx.fillStyle = d.colour;
      const s = f ? 3 : 1.35;
      ctx.fillRect(d.x - s / 2, d.y - s / 2, s, s);
    });

    const ring = (now - this.ringAt) / 900;
    if (ring >= 0 && ring < 1) { ctx.globalAlpha = (1 - ring) * .8; ctx.strokeStyle = GREEN; ctx.lineWidth = 2 * (1 - ring) + .4; ctx.beginPath(); ctx.arc(cx, cy, 14 + ring * 18, 0, 7); ctx.stroke(); }
    ctx.globalAlpha = 1;
  }

  /** Covers the pieces still to come, tints each one as it lands and ticks the two words that are the gate. */
  private words(ctx: CanvasRenderingContext2D, now: number): void {
    let caret: Piece | undefined, busy = false;
    const start = (this.pieces[0]?.at ?? 0) - 520;
    for (const p of this.pieces) {
      const age = now - p.at;
      if (age < 0) {
        busy = true;
        ctx.globalAlpha = Math.min(1, (now - start) / 160); ctx.fillStyle = p.cover;
        ctx.fillRect(p.x - 1, p.y - 1, p.w + 2, p.h + 2);
        continue;
      }
      caret = p;
      const life = p.good ? 3200 : 1000;
      if (age < life) {
        busy = true;
        ctx.globalAlpha = .46 * Math.min(1, (life - age) / 600); ctx.fillStyle = p.colour;
        ctx.beginPath(); ctx.roundRect(p.x - 1, p.y, p.w + 2, p.h, 3); ctx.fill();
        if (p.good) this.tick(ctx, p.x + p.w - 1, p.y + 1, Math.min(1, age / 280), Math.min(1, (life - age) / 600));
      }
    }
    if (caret && this.pieces.some(p => now < p.at)) { ctx.globalAlpha = 1; ctx.fillStyle = '#e07b58'; ctx.fillRect(caret.x + caret.w + 2, caret.y + 1, 3.5, caret.h - 2); }
    if (this.pieces.length && !busy && !this.queue.length) this.pieces = [];
  }

  private tick(ctx: CanvasRenderingContext2D, x: number, y: number, grown: number, alpha: number): void {
    const r = 6.5 * (1 + Math.sin(grown * Math.PI) * .5) * Math.min(1, grown * 2);
    ctx.globalAlpha = alpha; ctx.fillStyle = GREEN; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.7; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(x - r * .42, y); ctx.lineTo(x - r * .08, y + r * .36); ctx.lineTo(x + r * .46, y - r * .34); ctx.stroke();
  }

  /** Draws the shape once, out of sight, and spreads the dots evenly over what was inked. */
  private shape(name: string): Float32Array {
    const known = this.points.get(name);
    if (known) return known;
    const n = 96, pad = document.createElement('canvas'); pad.width = pad.height = n;
    const c = pad.getContext('2d', { willReadFrequently: true })!;
    c.translate(n / 2, n / 2); c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = 11;
    if (name === 'spark') for (let i = 0; i < 11; i++) {
      const a = i / 11 * Math.PI * 2, long = i % 2 ? 36 : 45;
      c.beginPath(); c.moveTo(Math.cos(a - .09) * 7, Math.sin(a - .09) * 7); c.lineTo(Math.cos(a) * long, Math.sin(a) * long); c.lineTo(Math.cos(a + .09) * 7, Math.sin(a + .09) * 7); c.lineWidth = 5; c.stroke(); c.fill();
    } else if (name === 'plug') {
      c.rotate(Math.PI / 5);
      c.beginPath(); c.roundRect(-23, -12, 46, 27, [4, 4, 16, 16]); c.fill();
      c.lineCap = 'butt'; c.lineWidth = 9; c.beginPath(); c.moveTo(-12, -16); c.lineTo(-12, -42); c.moveTo(12, -16); c.lineTo(12, -42); c.stroke();
      c.lineWidth = 8; c.beginPath(); c.moveTo(0, 15); c.lineTo(0, 46); c.stroke();
    } else if (name === 'tick') { c.lineWidth = 14; c.beginPath(); c.moveTo(-32, 4); c.lineTo(-10, 26); c.lineTo(34, -24); c.stroke(); }
    else if (name === '#') { c.lineWidth = 10; c.beginPath(); for (const o of [-15, 15]) { c.moveTo(o + 7, -40); c.lineTo(o - 7, 40); c.moveTo(-40, o); c.lineTo(40, o); } c.stroke(); }
    else { c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 62px Outfit, Sora, sans-serif`; c.fillText(name, 0, 4, n); }
    const { data } = c.getImageData(0, 0, n, n), inked: number[] = [];
    for (let i = 3; i < data.length; i += 4) if (data[i] > 120) inked.push((i - 3) / 4);
    const out = new Float32Array(DOTS * 2);
    for (let i = 0; i < DOTS; i++) {
      // The golden ratio spreads the picks over the ink without clumps, and scatters neighbours across the shape.
      const p = inked[Math.floor((i * .618034 % 1) * inked.length)] ?? 0;
      out[i * 2] = (p % n - n / 2) / (n / 2) * RADIUS; out[i * 2 + 1] = (Math.floor(p / n) - n / 2) / (n / 2) * RADIUS;
    }
    this.points.set(name, out);
    return out;
  }
}

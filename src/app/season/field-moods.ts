import { FieldMood, FieldView, nameStation } from '../core/ambient/letter-field';
import { festiveDay } from './season-days';

export interface FestiveMood extends FieldMood {
  /** Throws confetti from both lower corners. */
  celebrate(): void;
}

const GOLD = (dark: boolean) => dark ? '255,201,96' : '160,98,8';
const PAPER = ['#ffc94d', '#ff5a4d', '#7c8cff', '#45d6c4', '#ffffff'];
const PAPER_ON_LIGHT = ['#e0a010', '#e0342b', '#4f46e5', '#0e9f8e', '#f27a1a'];

const amount = (w: number, many: number) => Math.round(many * Math.min(1, Math.max(0.45, w / 1300)));
const wrap = (v: number, max: number, pad: number) => v < -pad ? max + pad : v > max + pad ? -pad : v;

interface Mote { x: number; y: number; z: number; ph: number }
interface Paper { x: number; y: number; vx: number; vy: number; w: number; h: number; spin: number; a: number; flip: number; c: number; thrown: boolean }

/** December: harmattan. Warm dust on a dry wind, a little of it close to the lens. */
class Harmattan implements FestiveMood {
  private motes: Mote[] = [];
  private speck: HTMLCanvasElement | null = null;
  private speckDark: boolean | null = null;

  /** @param assembled whether the letters should spell the name right now */
  constructor(private readonly assembled: () => boolean) {}

  rgb(dark: boolean): string { return GOLD(dark); }
  celebrate(): void { /* the dust carries on */ }
  station(i: number, view: FieldView) { return this.assembled() ? nameStation(i, view) : null; }

  drawMotes(ctx: CanvasRenderingContext2D, { w, h, t, dark, mouse }: FieldView, dt: number): void {
    const n = amount(w, 110);
    while (this.motes.length < n) this.motes.push({ x: Math.random() * w, y: Math.random() * h, z: Math.random() ** 2, ph: Math.random() * 6.3 });
    this.motes.length = n;
    const speck = this.sprite(dark), gust = 1 + 0.6 * Math.sin(t * 0.00023) + 0.3 * Math.sin(t * 0.0011);
    for (const m of this.motes) {
      m.x += (6 + 40 * m.z) * gust * dt;
      m.y += (Math.sin(t * 0.0006 + m.ph) * 7 + 2) * dt;
      const dx = m.x - mouse.x, dy = m.y - mouse.y, d = Math.hypot(dx, dy);
      if (d < 130 && d > 0.1) { const push = (1 - d / 130) * 150 * dt; m.x += dx / d * push; m.y += dy / d * push; }
      const near = m.z > 0.8, r = near ? 9 + (m.z - 0.8) * 60 : 1.6 + m.z * 4.2;
      m.x = wrap(m.x, w, 24); m.y = wrap(m.y, h, 24);
      ctx.globalAlpha = near ? 0.13 : (0.3 + 0.45 * Math.abs(Math.sin(m.ph + t * 0.0007))) * (dark ? 1 : 0.8);
      ctx.drawImage(speck, m.x - r, m.y - r, r * 2, r * 2);
    }
    ctx.globalAlpha = 1;
  }

  /** One soft speck, drawn once and stamped many times: far cheaper than a gradient per mote. */
  private sprite(dark: boolean): HTMLCanvasElement {
    if (this.speck && this.speckDark === dark) return this.speck;
    const c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = c.height = 48;
    if (g) {
      const fill = g.createRadialGradient(24, 24, 0, 24, 24, 24), rgb = dark ? '255,206,128' : '176,116,32';
      fill.addColorStop(0, `rgba(${rgb},1)`); fill.addColorStop(0.35, `rgba(${rgb},.55)`); fill.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = fill;
      g.fillRect(0, 0, 48, 48);
    }
    this.speckDark = dark;
    return this.speck = c;
  }
}

/** The New Year holiday: confetti, and every so often the letters gather to sign the name. */
class Confetti implements FestiveMood {
  readonly everywhere = true;
  private papers: Paper[] = [];
  private throwNext = 0;
  private startedAt = -1;

  constructor(private readonly density: number) {}

  rgb(dark: boolean): string { return GOLD(dark); }
  celebrate(): void { this.throwNext = 130; }

  station(i: number, view: FieldView) {
    if (this.startedAt < 0) this.startedAt = view.t;
    return (view.t - this.startedAt) % 26_000 < 9_000 ? nameStation(i, view) : null;
  }

  drawMotes(ctx: CanvasRenderingContext2D, { w, h, t, dark, mouse }: FieldView, dt: number): void {
    const falling = this.papers.filter(p => !p.thrown).length, n = amount(w, this.density);
    for (let i = falling; i < n; i++) this.papers.push(this.paper(Math.random() * w, Math.random() * h, 0, 0, false));
    if (this.throwNext) {
      for (let i = amount(w, this.throwNext); i > 0; i--) {
        const left = i % 2 === 0, a = (0.9 + Math.random() * 0.5) * (left ? 1 : -1), power = h * (0.9 + Math.random() * 1.1);
        this.papers.push(this.paper(left ? -10 : w + 10, h * 0.96, Math.cos(a) * power * (left ? 1 : -1) * 0.8, -Math.abs(Math.sin(a)) * power, true));
      }
      this.throwNext = 0;
    }
    const colours = dark ? PAPER : PAPER_ON_LIGHT;
    for (const p of this.papers) {
      const fall = 26 + p.w * 4.5;
      p.vx += (Math.sin(t * 0.0009 + p.flip) * 16 - p.vx) * Math.min(1, dt * 1.6);
      p.vy += (fall - p.vy) * Math.min(1, dt * 1.9);
      const dx = p.x - mouse.x, dy = p.y - mouse.y, d = Math.hypot(dx, dy);
      if (d < 110 && d > 0.1) { p.vx += dx / d * 260 * dt; p.vy += dy / d * 260 * dt; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.spin * dt;
      if (!p.thrown) { p.x = wrap(p.x, w, 12); if (p.y > h + 12) { p.y = -12; p.x = Math.random() * w; } }
      const turn = Math.cos(t * 0.003 * (0.6 + Math.abs(p.spin) * 0.3) + p.flip); // tumbling shows the paper edge-on
      ctx.save();
      ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.scale(1, turn);
      ctx.globalAlpha = (p.thrown ? 0.85 : dark ? 0.42 : 0.5) * // drifting paper stays behind the reading
         (0.55 + 0.45 * Math.abs(turn));
      ctx.fillStyle = colours[p.c];
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
    this.papers = this.papers.filter(p => !p.thrown || p.y < h + 12 || p.vy < 0);
  }

  private paper(x: number, y: number, vx: number, vy: number, thrown: boolean): Paper {
    const w = 3.5 + Math.random() * 4.5;
    return { x, y, vx, vy, w, h: w * (1.4 + Math.random()), spin: (Math.random() - 0.5) * 4, a: Math.random() * 6.3, flip: Math.random() * 6.3, c: Math.floor(Math.random() * PAPER.length), thrown };
  }
}

/** Back to work. The dots form a grid and the letters stand in line. Disturb them and they return. */
class Office implements FestiveMood {
  private dots: { x: number; y: number }[] = [];

  rgb(dark: boolean): string { return dark ? '150,178,255' : '37,70,190'; }
  celebrate(): void { this.dots.forEach(d => { d.x += (Math.random() - 0.5) * 320; d.y += (Math.random() - 0.5) * 320; }); }
  station(i: number, view: FieldView) { return nameStation(i, view); }

  drawMotes(ctx: CanvasRenderingContext2D, { w, h, dark, mouse }: FieldView, dt: number): void {
    const cols = Math.max(5, Math.round(w / 96)), rows = Math.max(6, Math.round(h / 96)), n = cols * rows;
    while (this.dots.length < n) this.dots.push({ x: Math.random() * w, y: Math.random() * h });
    this.dots.length = n;
    ctx.fillStyle = `rgba(${this.rgb(dark)},${dark ? 0.34 : 0.3})`;
    ctx.beginPath();
    this.dots.forEach((d, i) => {
      const tx = (i % cols + 0.5) * w / cols, ty = (Math.floor(i / cols) + 0.5) * h / rows, k = dt ? Math.min(1, dt * 1.7) : 1;
      d.x += (tx - d.x) * k; d.y += (ty - d.y) * k;
      const dx = d.x - mouse.x, dy = d.y - mouse.y, m = Math.hypot(dx, dy);
      if (dt && m < 120 && m > 0.1) { const push = (1 - m / 120) * 170 * dt; d.x += dx / m * push; d.y += dy / m * push; }
      ctx.moveTo(d.x + 1.5, d.y); ctx.arc(d.x, d.y, 1.5, 0, 7);
    });
    ctx.fill();
  }
}

/** The background for a festive day, or null outside the season. `left` is milliseconds to midnight on 31 December. */
export function fieldMoodFor(day: string, left: () => number): FestiveMood | null {
  const festive = festiveDay(day);
  switch (festive?.chapter) {
    case 'trimming': case 'christmas': case 'lastBus': return new Harmattan(() => false);
    case 'eve': return new Harmattan(() => left() < 60_000); // everyone in place for the last minute
    case 'newYear': return new Confetti(80);
    case 'holiday': return new Confetti(26);
    case 'workResumes': case 'secondDay': return new Office();
    default: return null;
  }
}

/** Lets a special occasion change how the field looks and moves without the field knowing about it. */
export interface FieldMood {
  /** Letter colour as "r,g,b". */
  rgb(dark: boolean): string;
  /** Draws whatever takes the place of the stars. `dt` is seconds, and 0 for a still picture. */
  drawMotes(ctx: CanvasRenderingContext2D, view: FieldView, dt: number): void;
  /** Belongs in front of the hero too, such as the confetti of a new year. Dust and stars do not. */
  readonly everywhere?: boolean;
  /** Where letter `i` should stand, or null to let it wander. */
  station(i: number, view: FieldView): { x: number; y: number; size: number } | null;
}

export interface FieldView {
  w: number;
  h: number;
  /** Milliseconds on the animation clock. */
  t: number;
  dark: boolean;
  mouse: { x: number; y: number };
}

export interface FieldInputs {
  dark: () => boolean;
  mood: () => FieldMood | null;
  /** Letter visibility, 0 to 1. */
  presence: () => number;
  /** How far down the window, in pixels, the dots stay away: the hero is a picture with a life of its own. */
  clearTo?: () => number;
  /** Large-display zoom of the page, see ui-scale.ts. */
  scale: () => number;
  /** Draw a still picture instead of animating. */
  still: boolean;
}

interface Letter {
  ch: string; x: number; y: number; vx: number; vy: number;
  size: number; op: number; rot: number; vr: number; born: number;
  /** 0 wandering, 1 standing in line. */
  order: number;
}
interface Star { x: number; y: number; r: number; ph: number; sp: number }

const NAME = 'AKHIGBEIRUOBE';
const SPOTLIGHT = 540;

/**
 * The site's ambient background: the letters of the owner's name adrift among faint stars, shying away
 * from the pointer. The wandering physics are the design prototype's constants, unchanged.
 */
export class LetterField {
  private readonly ctx: CanvasRenderingContext2D | null;
  private readonly abort = new AbortController();
  private readonly mouse = { x: -9e3, y: -9e3 };
  private readonly spot = { x: 0, y: 0 };
  private letters: Letter[] = [];
  private stars: Star[] = [];
  private W = 0;
  private H = 0;
  private z = 1;
  private raf = 0;
  private last = 0;

  constructor(private readonly canvas: HTMLCanvasElement, private readonly spotlight: HTMLElement | null, private readonly inputs: FieldInputs) {
    this.ctx = canvas.getContext('2d');
  }

  /** Call outside the Angular zone. */
  start(): void {
    if (!this.ctx) return;
    const on = { signal: this.abort.signal, passive: true } as const;
    window.addEventListener('resize', () => { this.resize(); this.redraw(); }, on);
    this.resize();
    if (this.inputs.still) {
      // The dots begin under the hero, and that line moves with the page.
      window.addEventListener('scroll', () => { cancelAnimationFrame(this.raf); this.raf = requestAnimationFrame(() => this.redraw()); }, on);
      this.redraw();
      return;
    }
    window.addEventListener('pointermove', e => { this.mouse.x = e.clientX; this.mouse.y = e.clientY; }, on);
    this.raf = requestAnimationFrame(this.loop);
  }

  /** Refreshes the still picture after the theme or mood changed. The animation refreshes itself. */
  redraw(): void {
    if (!this.inputs.still || !this.ctx || !this.W || !this.H) return;
    if (!this.letters.length) this.seed(0);
    this.draw(0, 0);
  }

  destroy(): void {
    this.abort.abort();
    cancelAnimationFrame(this.raf);
  }

  private resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.W = window.innerWidth;
    this.H = window.innerHeight;
    this.z = this.inputs.scale();
    this.canvas.width = this.W * dpr;
    this.canvas.height = this.H * dpr;
    this.ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  private seed(t: number): void {
    const { W, H } = this, { still } = this.inputs, depths = [{ s: 26, o: 0.10 }, { s: 42, o: 0.16 }, { s: 60, o: 0.22 }];
    this.letters = [...NAME].map((ch, i) => {
      const d = depths[i % 3], a = Math.random() * Math.PI * 2, sp = 2.2 + Math.random() * 3.4;
      return {
        // Letters burst from the middle and spread out. A still picture starts already spread.
        ch, x: still ? W * (i + 0.5) / NAME.length : W / 2, y: still ? H * (0.15 + 0.7 * Math.random()) : H * 0.42,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        size: d.s * (0.85 + Math.random() * 0.35), op: d.o + Math.random() * 0.05,
        rot: (Math.random() - 0.5) * 0.5, vr: (Math.random() - 0.5) * 0.004, born: still ? -1e3 : t, order: 0
      };
    });
    this.stars = Array.from({ length: 55 }, () => ({
      x: Math.random() * W, y: Math.random() * H, r: 0.6 + Math.random() * 1.3,
      ph: Math.random() * Math.PI * 2, sp: 0.3 + Math.random() * 0.8
    }));
    this.spot.x = W / 2;
    this.spot.y = H * 0.4;
  }

  private readonly loop = (t: number): void => {
    this.raf = requestAnimationFrame(this.loop);
    if (this.W !== window.innerWidth || this.H !== window.innerHeight) this.resize();
    if (!this.W || !this.H) return;
    if (!this.letters.length) this.seed(t);
    const dt = this.last ? Math.min((t - this.last) / 1000, 0.05) : 1 / 60;
    this.last = t;
    this.draw(t, dt);
    this.moveSpotlight();
  };

  private draw(t: number, dt: number): void {
    const ctx = this.ctx as CanvasRenderingContext2D, { W, H } = this, dark = this.inputs.dark(), mood = this.inputs.mood();
    const view: FieldView = { w: W, h: H, t, dark, mouse: this.mouse };
    const rgb = mood ? mood.rgb(dark) : dark ? '129,140,248' : '79,70,229';
    ctx.clearRect(0, 0, W, H);
    const clear = mood?.everywhere ? 0 : Math.max(0, this.inputs.clearTo?.() ?? 0);
    if (clear < H) {
      if (mood) mood.drawMotes(ctx, view, dt);
      else this.drawStars(ctx, t, rgb, dark);
      if (clear > 0) this.wipe(ctx, clear);
    }

    this.letters.forEach((L, i) => this.move(L, mood?.station(i, view) ?? null, dt));
    const presence = this.inputs.presence();
    if (presence <= 0.01) return;
    ctx.globalAlpha = presence;
    this.drawLines(ctx, rgb);
    for (const L of this.letters) this.drawLetter(ctx, L, t, rgb);
    ctx.globalAlpha = 1;
  }

  /** Takes the dots away down to this line, and lets them come up softly under it. */
  private wipe(ctx: CanvasRenderingContext2D, to: number): void {
    ctx.clearRect(0, 0, this.W, to);
    const edge = ctx.createLinearGradient(0, to, 0, to + 140);
    edge.addColorStop(0, 'rgba(0,0,0,1)'); edge.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = edge;
    ctx.fillRect(0, to, this.W, 140);
    ctx.globalCompositeOperation = 'source-over';
  }

  private drawStars(ctx: CanvasRenderingContext2D, t: number, rgb: string, dark: boolean): void {
    for (const s of this.stars) {
      const tw = 0.25 + 0.55 * Math.abs(Math.sin(s.ph + t * 0.001 * s.sp));
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7);
      ctx.fillStyle = 'rgba(' + rgb + ',' + (tw * (dark ? 0.5 : 0.35)).toFixed(3) + ')';
      ctx.fill();
    }
  }

  private drawLines(ctx: CanvasRenderingContext2D, rgb: string): void {
    const { letters } = this;
    ctx.lineWidth = 1;
    for (let i = 0; i < letters.length; i++) for (let j = i + 1; j < letters.length; j++) {
      const a = letters[i], b = letters[j], dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
      if (d2 >= 32400) continue;
      const loose = 1 - Math.min(a.order, b.order); // no web between letters that stand in line
      if (loose < 0.02) continue;
      ctx.strokeStyle = 'rgba(' + rgb + ',' + (0.07 * (1 - d2 / 32400) * loose).toFixed(3) + ')';
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
  }

  private move(L: Letter, station: ReturnType<FieldMood['station']>, dt: number): void {
    const { W, H, mouse } = this;
    if (!dt) { // still picture: stand where the mood says
      if (station) Object.assign(L, { x: station.x, y: station.y, size: station.size, order: 1, rot: 0 });
      return;
    }
    const dx = L.x - mouse.x, dy = L.y - mouse.y, dist = Math.hypot(dx, dy), glow = this.glow(L);
    if (glow && dist > 0.01) {
      const f = glow * 0.55;
      L.vx += (dx / dist) * f; L.vy += (dy / dist) * f;
    }
    L.order += ((station ? 1 : 0) - L.order) * Math.min(1, dt * 2.2);
    if (station) {
      const tx = station.x - L.x, ty = station.y - L.y, far = Math.hypot(tx, ty) || 1, want = Math.min(far * 0.05, 9);
      L.vx += (tx / far * want - L.vx) * 0.09; L.vy += (ty / far * want - L.vy) * 0.09;
      L.x += L.vx; L.y += L.vy;
      L.rot *= 0.94;
      return;
    }
    L.x += L.vx; L.y += L.vy;
    L.vx *= 0.965; L.vy *= 0.965;
    const sp = Math.hypot(L.vx, L.vy);
    if (sp < 0.12) { const a = Math.random() * Math.PI * 2; L.vx += Math.cos(a) * 0.02; L.vy += Math.sin(a) * 0.02; }
    const spd2 = Math.hypot(L.vx, L.vy);
    if (spd2 > 3.2) { L.vx *= 3.2 / spd2; L.vy *= 3.2 / spd2; }
    const m = 44;
    if (L.x < -m) L.x = W + m; else if (L.x > W + m) L.x = -m;
    if (L.y < -m) L.y = H + m; else if (L.y > H + m) L.y = -m;
    L.rot += L.vr;
    if (L.rot > 0.35 || L.rot < -0.35) L.vr *= -1;
  }

  private glow(L: Letter): number {
    return Math.max(0, 1 - Math.hypot(L.x - this.mouse.x, L.y - this.mouse.y) / 230);
  }

  private drawLetter(ctx: CanvasRenderingContext2D, L: Letter, t: number, rgb: string): void {
    const glow = this.glow(L), born = Math.min(1, (t - L.born) / 900), k = L.order;
    const lined = k > 0.001 ? this.lineSize() : 0, size = L.size + (lined - L.size) * k, op = L.op + (0.2 - L.op) * k; // page text sits on top
    ctx.save();
    ctx.translate(L.x, L.y);
    ctx.rotate(L.rot);
    ctx.font = '400 ' + size + 'px Macondo, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(' + rgb + ',0.8)';
    ctx.shadowBlur = 4 + glow * 22;
    ctx.fillStyle = 'rgba(' + rgb + ',' + ((op + glow * 0.30) * born).toFixed(3) + ')';
    ctx.fillText(L.ch, 0, 0);
    ctx.restore();
  }

  private lineSize(): number {
    const view: FieldView = { w: this.W, h: this.H, t: this.last, dark: true, mouse: this.mouse };
    return nameStation(0, view).size;
  }

  private moveSpotlight(): void {
    const { mouse, spot, z } = this;
    if (mouse.x > -8e3) { spot.x += (mouse.x - spot.x) * 0.07; spot.y += (mouse.y - spot.y) * 0.07; }
    // transform, not left/top: those re-run layout on every frame.
    if (this.spotlight) this.spotlight.style.transform = `translate3d(${spot.x / z - SPOTLIGHT / 2}px, ${spot.y / z - SPOTLIGHT / 2}px, 0)`;
  }
}

/** The letters' places when they spell the name: along the foot of the screen, in two rows on phones. */
export function nameStation(i: number, { w, h }: Pick<FieldView, 'w' | 'h'>): { x: number; y: number; size: number } {
  const first = 7, twoRows = w < 640, right = w - 96; // the WhatsApp button lives in the corner
  if (twoRows) {
    const lower = i >= first, step = Math.min(38, (right - 20) / first), n = lower ? NAME.length - first : first, k = lower ? i - first : i;
    return { x: 20 + step * (k + 0.5 + (first - n) / 2), y: h - (lower ? 38 : 38 + step * 1.15), size: step };
  }
  const slots = NAME.length + 1, step = Math.min(64, (right - 40) / slots), k = i < first ? i : i + 1; // one slot of space between names
  const middle = Math.min(w / 2, right - slots * step / 2); // centred, unless that would reach the button
  return { x: middle + (k - (slots - 1) / 2) * step, y: h - 48, size: step * 0.92 };
}

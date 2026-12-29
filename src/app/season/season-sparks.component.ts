import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, NgZone, effect, inject, untracked, viewChild } from '@angular/core';
import { SeasonService } from '../core/services/season.service';
import { ThemeService } from '../core/services/theme.service';
import { Trims, prefersStill, trimsFor } from './trims';

interface Spark { x: number; y: number; vx: number; vy: number; age: number; life: number; size: number; turn: number; spin: number; colour: string }

const LIMIT = 260;
const COLOURS: Record<Trims['sparks'], { dark: string[]; light: string[] }> = {
  stars: { dark: ['#ffd76a', '#fff3cf', '#ff6b6b', '#5be39b'], light: ['#c98a00', '#e0a800', '#d62f3a', '#12894f'] },
  fireworks: { dark: ['#ffd76a', '#ff7ac6', '#6ee7ff', '#a5b4fc', '#fff'], light: ['#c98a00', '#d61f86', '#0284a8', '#4f46e5'] },
  notes: { dark: ['#ffe066', '#ff9ecb', '#8be9fd'], light: ['#f2c200', '#ef6bab', '#22b3cf'] }
};

/** How many sparks a press throws: a few from a control, a full firework from open space over New Year. */
export function sparkCount(style: Trims['sparks'], onControl: boolean): number {
  if (onControl) return style === 'notes' ? 7 : 14;
  return style === 'fireworks' ? 46 : style === 'stars' ? 9 : 0;
}

/** Every press answers with a burst. Nothing runs between bursts. */
@Component({
  selector: 'app-season-sparks',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<canvas #canvas aria-hidden="true"></canvas>`,
  styles: `
    canvas { position: fixed; inset: 0; z-index: 1500; width: 100%; height: 100%; pointer-events: none; }
    @media print { canvas { display: none; } }
  `
})
export class SeasonSparksComponent implements AfterViewInit {
  private readonly season = inject(SeasonService);
  private readonly theme = inject(ThemeService);
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');

  private ctx: CanvasRenderingContext2D | null = null;
  private sparks: Spark[] = [];
  private raf = 0;
  private last = 0;

  constructor() {
    effect(() => {
      const at = this.season.bursts(), style = untracked(() => trimsFor(this.season.day())?.sparks);
      if (at && style && !prefersStill()) this.zone.runOutsideAngular(() => untracked(() => this.burst(style, at.x, at.y, 46, true)));
    });
  }

  ngAfterViewInit(): void {
    if (prefersStill()) return;
    this.zone.runOutsideAngular(() => {
      const pressed = (e: MouseEvent) => this.press(e);
      addEventListener('click', pressed, { capture: true, passive: true });
      this.destroyRef.onDestroy(() => { removeEventListener('click', pressed, { capture: true }); cancelAnimationFrame(this.raf); });
    });
  }

  private press(e: MouseEvent): void {
    const style = trimsFor(this.season.day())?.sparks, target = e.target;
    if (!style || !(target instanceof Element) || target.closest('input, textarea, select, label') || getSelection()?.toString()) return;
    const control = target.closest('a, button, summary, [role="button"], [role="link"]');
    let { clientX: x, clientY: y } = e;
    if (control && !e.detail) { // pressed with the keyboard
      const r = control.getBoundingClientRect();
      x = r.left + r.width / 2; y = r.top + r.height / 2;
    }
    this.burst(style, x, y, sparkCount(style, !!control), !control);
  }

  private burst(style: Trims['sparks'], x: number, y: number, count: number, open: boolean): void {
    if (!count) return;
    const colours = COLOURS[style][this.theme.isDarkTheme() ? 'dark' : 'light'], power = open && style === 'fireworks' ? 330 : 210;
    const tint = Math.floor(Math.random() * colours.length); // a firework is mostly one colour
    for (let i = 0; i < count; i++) {
      const angle = i / count * Math.PI * 2 + Math.random() * .4, speed = power * (.35 + Math.random() * .65);
      this.sparks.push({
        x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 60, age: 0,
        life: (open ? .95 : .6) * (.7 + Math.random() * .5), size: 2.5 + Math.random() * 3, turn: angle, spin: (Math.random() - .5) * 14,
        colour: colours[Math.random() < .7 ? tint : i % colours.length]
      });
    }
    this.sparks.splice(0, Math.max(0, this.sparks.length - LIMIT));
    if (this.raf) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  private readonly frame = (now: number): void => {
    const canvas = this.canvas().nativeElement, ctx = this.ctx ??= canvas.getContext('2d'), dpr = Math.min(devicePixelRatio || 1, 2);
    this.raf = 0;
    if (!ctx) return;
    const w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr), dt = Math.min(.04, (now - this.last) / 1000);
    this.last = now;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    const style = trimsFor(this.season.day())?.sparks, drag = Math.exp(-2.6 * dt);
    this.sparks = this.sparks.filter(s => (s.age += dt) < s.life);
    for (const s of this.sparks) {
      s.vx *= drag; s.vy = s.vy * drag + (style === 'notes' ? 260 : 170) * dt;
      s.x += s.vx * dt; s.y += s.vy * dt; s.turn += s.spin * dt;
      ctx.globalAlpha = Math.min(1, (1 - s.age / s.life) * 1.8);
      ctx.fillStyle = ctx.strokeStyle = s.colour;
      if (style === 'fireworks') {
        ctx.lineWidth = s.size * .6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(s.x - s.vx * .05, s.y - s.vy * .05); ctx.lineTo(s.x, s.y); ctx.stroke();
      } else {
        ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.turn);
        if (style === 'notes') ctx.fillRect(-s.size, -s.size, s.size * 2.2, s.size * 2.2);
        else star(ctx, s.size * 1.5);
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
    if (this.sparks.length) this.raf = requestAnimationFrame(this.frame);
  };
}

function star(ctx: CanvasRenderingContext2D, r: number): void {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const d = i % 2 ? r * .32 : r, a = i * Math.PI / 4;
    ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d);
  }
  ctx.fill();
}

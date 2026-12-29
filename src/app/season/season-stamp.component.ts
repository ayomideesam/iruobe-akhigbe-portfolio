import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, NgZone, inject, signal, viewChild } from '@angular/core';
import { SeasonService } from '../core/services/season.service';
import { MARK_SIZE, Mark, PRESSES, marksFor, paintMark } from './stamp-marks';
import { prefersStill, trimsFor } from './trims';

const LIMIT = 12;

/**
 * A rubber stamp and its ink pad beside the name on the CV. It greets the visitor with one mark on arrival. Picked
 * up, it follows the pointer and stamps the CV wherever it is pressed, three times a dip, then goes back to the pad.
 * Covers the whole CV so the ink scrolls with it, and lets every press through to links and buttons.
 */
@Component({
  selector: 'app-season-stamp',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.held]': 'held()' },
  template: `
    <div #ink class="ink" aria-hidden="true"></div>
    <div #kit class="kit">
      <img class="pad" src="assets/season/cv-inkpad.webp" alt="" width="282" height="300">
      <button #button type="button" (click)="pick($event)" [attr.aria-pressed]="held()" [attr.aria-label]="held() ? 'Put the rubber stamp back' : 'Pick up the rubber stamp and stamp this CV'">
        <img src="assets/season/cv-stamp.webp" alt="" width="216" height="300">
      </button>
      <p aria-hidden="true">{{ held() ? 'Press anywhere on the CV' : 'Take the stamp' }}</p>
    </div>
    <img #tool class="tool" src="assets/season/cv-stamp.webp" alt="" width="216" height="300" aria-hidden="true">
    <span class="said" role="status">{{ said() }}</span>
  `,
  styles: `
    :host { position: absolute; inset: 0; z-index: 4; pointer-events: none; }
    .ink { position: absolute; inset: 0; overflow: hidden; mix-blend-mode: multiply; }
    :host-context(.dark-theme) .ink { mix-blend-mode: screen; }
    .kit { position: absolute; right: 2.4rem; top: var(--kit, 60px); width: 208px; height: 150px; }
    .pad { position: absolute; right: 0; bottom: 14px; width: 112px; height: auto; filter: drop-shadow(0 12px 12px rgba(0, 0, 0, .4)); }
    button { position: absolute; left: 0; bottom: 12px; width: 98px; padding: 0; border: 0; background: none; cursor: grab; pointer-events: auto; border-radius: 10px; transition: transform .45s cubic-bezier(.3, 1.8, .5, 1); }
    button img, .tool { display: block; width: 100%; height: auto; filter: drop-shadow(0 12px 10px rgba(0, 0, 0, .42)); }
    button:hover { transform: translateY(-9px) rotate(-7deg); }
    button:focus-visible { outline: 3px solid var(--link-color, #60a5fa); outline-offset: 4px; }
    :host.held button img, .away button img { opacity: 0; }
    :host.held button { border: 2px dashed color-mix(in srgb, currentColor 40%, transparent); height: 128px; cursor: pointer; }
    p { position: absolute; left: 0; right: 0; bottom: -14px; margin: 0; font: 600 12px/1.3 Sora, sans-serif; text-align: center; color: var(--text-secondary); }
    .tool { position: absolute; left: 0; top: 0; width: 98px; opacity: 0; transform-origin: 40% 90%; will-change: transform; }
    .said { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
    @media (max-width: 1100px) { .kit { right: 1.2rem; width: 160px; height: 118px; } .pad { width: 84px; } button, .tool { width: 76px; } :host.held button { height: 98px; } }
    /* On a phone the kit stands under the name, on the desk the page makes for it. */
    @media (max-width: 768px) { .kit { left: 1rem; right: auto; } }
    @media print { :host { display: none; } }
  `
})
export class SeasonStampComponent implements AfterViewInit {
  private readonly season = inject(SeasonService);
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly ink = viewChild.required<ElementRef<HTMLElement>>('ink');
  private readonly kit = viewChild.required<ElementRef<HTMLElement>>('kit');
  private readonly button = viewChild.required<ElementRef<HTMLElement>>('button');
  private readonly tool = viewChild.required<ElementRef<HTMLElement>>('tool');

  /** The CV itself. app-season stands in between and has no box of its own. */
  private get page(): HTMLElement | null { return this.host.closest('.resume-content'); }

  protected readonly held = signal(false);
  protected readonly said = signal('');
  private presses = 0;
  private turn = 0;
  private busy = false;
  private audio: AudioContext | null = null;
  private drop: (() => void) | null = null;

  ngAfterViewInit(): void {
    const { page } = this, header = page?.querySelector<HTMLElement>('.resume-header-wrapper');
    if (!page || !header) return;
    this.zone.runOutsideAngular(() => {
      const sized = new ResizeObserver(() => this.kit().nativeElement.style.setProperty('--kit', `${header.offsetHeight - this.kit().nativeElement.offsetHeight + (innerWidth > 768 ? 14 : -18)}px`));
      sized.observe(header);
      // The greeting waits for the fonts, or the ink would set in the wrong letters.
      const greet = setTimeout(() => void document.fonts.ready.then(() => this.greet()), 900);
      this.destroyRef.onDestroy(() => { sized.disconnect(); clearTimeout(greet); this.drop?.(); void this.audio?.close(); });
    });
  }

  protected pick(e: MouseEvent): void {
    e.stopPropagation();
    if (this.held()) { this.drop?.(); return; }
    if (this.busy) return;
    this.wake();
    // From the keyboard there is no pointer to follow, so the stamp comes down beside the name by itself.
    if (!e.detail) { void this.press(...this.spare()); return; }
    this.carry(e);
  }

  /** Client coordinates in the CV's own pixels. The page is scaled with CSS zoom, so the two differ. */
  private local(x: number, y: number): [number, number] {
    const r = this.host.getBoundingClientRect(), z = r.width / this.host.offsetWidth || 1;
    return [(x - r.left) / z, (y - r.top) / z];
  }

  private carry(e: MouseEvent): void {
    const page = this.page!, tool = this.tool().nativeElement, still = prefersStill(), touch = matchMedia('(hover: none)').matches;
    let [x, y] = this.local(e.clientX, e.clientY), tx = x, ty = y, raf = 0, idle: ReturnType<typeof setTimeout> | undefined;
    this.held.set(true);
    this.presses = 0;
    const place = () => {
      const dx = tx - x, dy = ty - y;
      x += dx * .28; y += dy * .28;
      if (!this.busy) tool.style.transform = this.pose(x, y, -34, Math.max(-16, Math.min(16, dx * .3)));
      raf = Math.abs(dx) + Math.abs(dy) > .3 ? requestAnimationFrame(place) : 0;
    };
    const move = (m: PointerEvent) => { [tx, ty] = this.local(m.clientX, m.clientY); if (!touch && !still) raf ||= requestAnimationFrame(place); };
    const wait = () => { clearTimeout(idle); idle = setTimeout(() => this.drop?.(), 20000); };
    const pressed = (c: MouseEvent) => {
      const target = c.target as Element;
      if (this.busy || target.closest('a, button') || getSelection()?.toString()) return;
      wait();
      [x, y] = [tx, ty] = this.local(c.clientX, c.clientY);
      void this.press(x, y).then(() => { if (++this.presses >= PRESSES.length) this.drop?.(); });
    };
    const key = (k: KeyboardEvent) => { if (k.key === 'Escape') this.drop?.(); };
    if (!touch && !still) { tool.style.opacity = '1'; place(); }
    wait();
    addEventListener('pointermove', move, { passive: true });
    page.addEventListener('click', pressed);
    addEventListener('keydown', key);
    this.drop = () => {
      this.drop = null;
      cancelAnimationFrame(raf); clearTimeout(idle);
      removeEventListener('pointermove', move); page.removeEventListener('click', pressed); removeEventListener('keydown', key);
      tool.style.opacity = '0';
      this.held.set(false);
      if (!still && this.button().nativeElement.animate) this.button().nativeElement.animate([{ transform: 'translateY(-46px) rotate(-12deg)' }, { transform: 'translateY(4px)', offset: .7 }, { transform: 'none' }], { duration: 420, easing: 'ease-in' });
    };
  }

  private pose(x: number, y: number, lift: number, tilt = 0): string {
    const { offsetWidth: w, offsetHeight: h } = this.tool().nativeElement;
    return `translate(${x - w * .47}px, ${y - h * .86 + lift}px) rotate(${tilt}deg)`;
  }

  private marks(): readonly Mark[] {
    const day = this.season.day(), style = trimsFor(day)?.sparks;
    return style ? marksFor(style, day) : [];
  }

  /** On the lower right corner of the name's frame, where the paper is empty. */
  private greet(): void {
    const frame = this.page?.querySelector('.header-box')?.getBoundingClientRect();
    if (!frame || !this.marks().length) return;
    const [x, y] = this.local(frame.right, frame.bottom), at = innerWidth <= 768 ? [-62, 52] : innerWidth <= 1100 ? [12, 24] : [-18, -6];
    void this.press(x + at[0], y + at[1], true);
  }

  private spare(): [number, number] {
    const [x, y] = this.local(...(r => [r.left, r.top] as [number, number])(this.kit().nativeElement.getBoundingClientRect()));
    return [Math.max(130, x - 60 - Math.random() * 180), Math.max(60, y + 20 + Math.random() * 60)];
  }

  private async press(x: number, y: number, greeting = false): Promise<void> {
    const marks = this.marks(), mark = greeting ? marks[0] : marks[1 + this.turn++ % (marks.length - 1)];
    if (!mark) return;
    this.busy = true;
    const tool = this.tool().nativeElement, was = this.held(), tablet = innerWidth > 768 && innerWidth <= 1100, [w, h] = MARK_SIZE[mark.shape];
    const tilt = greeting ? -13 : -15 + Math.random() * 26, strength = PRESSES[greeting ? 0 : Math.min(this.presses, PRESSES.length - 1)];
    const print = document.createElement('canvas'), dpr = Math.min(devicePixelRatio || 1, 2);
    print.width = w * dpr; print.height = h * dpr;
    print.style.cssText = `position:absolute;left:${x - w / 2}px;top:${y - h / 2}px;width:${w}px;height:${h}px;transform:rotate(${tilt}deg) scale(${tablet ? .72 : 1});opacity:0`;
    const ctx = print.getContext('2d');
    if (ctx) { ctx.scale(dpr, dpr); paintMark(ctx, mark, this.host.closest('.dark-theme') ? '#ff5d64' : '#c4162a'); }
    const land = () => {
      this.ink().nativeElement.append(print);
      while (this.ink().nativeElement.childElementCount > LIMIT) this.ink().nativeElement.firstElementChild?.remove();
      print.style.opacity = String(strength * .92);
      this.said.set(greeting ? '' : `Stamped: ${mark.words}, ${mark.under}`);
    };
    if (prefersStill() || !tool.animate) { land(); this.busy = false; return; }
    if (!was) { tool.style.opacity = '1'; this.kit().nativeElement.classList.add('away'); }
    const home = this.local(...(r => [r.left + r.width * .47, r.top + r.height * .86] as [number, number])(this.button().nativeElement.getBoundingClientRect()));
    const down = tool.animate(was
      ? [{ transform: this.pose(x, y, -34) }, { transform: this.pose(x, y, -58, 5), offset: .45 }, { transform: this.pose(x, y, 4), easing: 'ease-in' }]
      : [{ transform: this.pose(...home, 0) }, { transform: this.pose(home[0], home[1], -52, 9), offset: .3 }, { transform: this.pose(x, y, -86, 7), offset: .78, easing: 'cubic-bezier(.7, 0, 1, .6)' }, { transform: this.pose(x, y, 4) }], { duration: was ? 190 : 950, easing: 'ease-in-out', fill: 'forwards' });
    await down.finished.catch(() => undefined);
    land();
    if (!greeting) this.thud();
    this.page?.animate([{ transform: 'none' }, { transform: 'translateY(2.5px)', offset: .3 }, { transform: 'none' }], { duration: 170 });
    // Wet ink is dark, then it dries.
    print.animate([{ opacity: 1 }, { opacity: strength * .92 }], { duration: 1500 });
    const up = tool.animate(was
      ? [{ transform: this.pose(x, y, 4) }, { transform: this.pose(x, y, -34) }]
      : [{ transform: this.pose(x, y, 4) }, { transform: this.pose(x, y, -70, -8), offset: .3 }, { transform: this.pose(home[0], home[1], -36, -4), offset: .82 }, { transform: this.pose(...home, 0) }], { duration: was ? 220 : 900, delay: was ? 60 : 150, easing: 'ease-in-out', fill: 'both' });
    await up.finished.catch(() => undefined);
    tool.style.transform = this.pose(x, y, -34);
    down.cancel(); up.cancel();
    if (!was) { tool.style.opacity = '0'; this.kit().nativeElement.classList.remove('away'); }
    this.busy = false;
  }

  /** Browsers allow sound only from a press, so the arrival is silent. */
  private wake(): void {
    if (this.season.muted()) return;
    try { this.audio ??= new AudioContext(); void this.audio.resume(); } catch { /* no sound on this device */ }
  }

  private thud(): void {
    const ctx = this.audio;
    if (!ctx || ctx.state !== 'running' || this.season.muted()) return;
    const t = ctx.currentTime, osc = ctx.createOscillator(), env = ctx.createGain();
    osc.frequency.setValueAtTime(150, t); osc.frequency.exponentialRampToValueAtTime(48, t + .12);
    env.gain.setValueAtTime(.5, t); env.gain.exponentialRampToValueAtTime(.001, t + .2);
    osc.connect(env).connect(ctx.destination); osc.start(t); osc.stop(t + .22);
  }
}

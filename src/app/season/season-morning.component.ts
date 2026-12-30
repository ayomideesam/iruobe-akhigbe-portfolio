import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, NgZone, computed, inject, isDevMode, signal } from '@angular/core';
import { SeasonService } from '../core/services/season.service';
import { uiScale } from '../core/utils/ui-scale';
import { Chimes } from './engine/chimes';
import { alarmSays, everyMinute, handsAt, hourOf, play, sayingsFor, skyAtHour, timeOf } from './home-night';
import { moonMask, moonTurn } from './engine/moon';
import { Sky } from './engine/sky';
import { prefersStill, trimsFor } from './trims';

/**
 * The sky at the visitor's own hour, above the last panel: the sun from six until it sets, then the moon of that night while it is up.
 * It arrives as a time lapse of the hours just gone. The alarm clock tells the real time, and ringing it runs a whole day through the sky.
 */
@Component({
  selector: 'app-season-morning',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.up]': 'up()', '[class.crowing]': 'crowing()', '[class.ringing]': 'ringing()' },
  template: `
    <div class="sky" aria-hidden="true" [class.plain]="plain()" [attr.data-at]="sky().name">
      @if (plain()) { <span class="air">@if (!sky().night || sky().moonUp) { <i class="orb" [class.moon]="sky().night" [style.left.%]="orb().x * 100" [style.bottom.%]="orb().alt / 28 * 100" [style.mask-image]="mask()" [style.rotate]="sky().night ? sky().moon.arc + 'deg' : null"></i> }</span> } @else { <canvas></canvas> }
    </div>
    <div class="ledge">
      <button type="button" class="alarm" [attr.aria-label]="'Alarm clock: it is ' + time()" (click)="ring()">
        <img src="assets/season/clock.webp" alt="" width="178" height="243" loading="lazy">
        <svg viewBox="0 0 178 243" aria-hidden="true">
          <path class="hand" [style.transform]="'rotate(' + hands().hour + 'deg)'" d="M86.6 153 87.4 118a5 5 0 1 1 4 0l.8 35zM89.4 104l2.3 12h-4.6z"></path>
          <path class="hand" [style.transform]="'rotate(' + hands().minute + 'deg)'" d="M87.7 156 88.4 92l1-5 1 5 .7 64z"></path>
          <path class="hand second" [style.animation-delay]="since" d="M89 160V90h.8v70z"></path>
          <circle cx="89.4" cy="146.7" r="5.4"></circle>
        </svg>
      </button>
      <button type="button" class="cock" aria-label="Wake the cockerel" (click)="crow(true)">
        @if (hat(); as h) {
          <img class="still" [src]="'assets/season/cock-' + h + '.webp'" alt="" width="360" height="402" loading="lazy">
          <img class="loud" [src]="'assets/season/cock-crow-' + h + '.webp'" alt="" width="360" height="402" loading="lazy">
        } @else {
          <img class="still" src="assets/season/cock.webp" alt="" width="313" height="329" loading="lazy">
          <img class="loud bare" src="assets/season/cock-crow.webp" alt="" width="288" height="341" loading="lazy">
        }
      </button>
      <span role="status">
        @if (crowing()) { <q class="by-cock">{{ say()?.morning }}</q> }
        @if (ringing()) { <q class="by-clock">{{ alarm() }}</q> }
      </span>
    </div>
  `,
  styles: `
    :host { display: contents; }
    /* A window of real sky on top of the panel. Together they are one card, and the panel's edge is the shore we stand on. */
    .sky { position: absolute; left: var(--sky-x, 24px); right: var(--sky-x, 24px); top: calc(var(--ledge, 190px) - var(--sky, 180px)); height: var(--sky, 180px); border-radius: 28px 28px 0 0; overflow: hidden; background: #0b1226; box-shadow: 0 24px 80px -30px rgba(0, 0, 0, .6); pointer-events: none; }
    canvas { display: block; width: 100%; height: 100%; opacity: 0; transition: opacity 1.1s; }
    :host(.up) canvas { opacity: 1; }
    /* Without WebGL: the same hours in plain colours. */
    .plain { background: linear-gradient(#2f6fb8, #a9cfe8 78%, #35637f 80%, #1b3c55); }
    .plain[data-at='sunrise'] { background: linear-gradient(#54719f, #f0a878 78%, #5a5a72 80%, #2a3350); }
    .plain[data-at='sunset'] { background: linear-gradient(#3d5487, #e98a4e 78%, #6a4a52 80%, #2b2a45); }
    .plain:is([data-at='moonlight'], [data-at='starlight']) { background: linear-gradient(#050a1a, #16233f 78%, #0c1526 80%, #060b18); }
    .air { position: absolute; inset: 0 0 20%; overflow: hidden; }
    .orb { position: absolute; width: 74px; height: 74px; margin: 0 0 -37px -37px; border-radius: 50%; background: radial-gradient(circle, #fff 35%, #ffe9ae); box-shadow: 0 0 70px 26px rgba(255, 214, 140, .6); }
    .orb.moon { background: url('/assets/season/moon.webp') center / cover; box-shadow: 0 0 60px 14px rgba(200, 215, 255, .35); }
    .ledge { position: absolute; left: 24px; right: 24px; top: 0; height: var(--ledge, 190px); z-index: 2; pointer-events: none; }
    button { position: absolute; bottom: -5px; padding: 0; border: 0; background: none; cursor: pointer; pointer-events: auto; transform-origin: 50% 100%; transition: transform .35s cubic-bezier(.3, 1.8, .5, 1); }
    button:hover { transform: scale(1.06); }
    button:focus-visible { outline: 2px solid var(--pr); outline-offset: 5px; border-radius: 16px; }
    button img { display: block; width: 100%; height: auto; filter: drop-shadow(0 9px 8px rgba(0, 0, 0, .38)); }
    .cock { right: 7%; width: 164px; height: 172px; }
    .cock img { position: absolute; left: 0; bottom: 0; }
    .cock .loud { opacity: 0; } .cock .loud.bare { width: 92%; left: 1%; }
    :host(.crowing) .loud { opacity: 1; } :host(.crowing) .still { opacity: 0; }
    .alarm { left: 7%; width: 84px; height: 115px; }
    .alarm svg { position: absolute; inset: 0; width: 100%; height: 100%; }
    .hand { fill: #1b1a1a; transform-origin: 89.4px 146.7px; }
    .second { fill: #b3121d; animation: spin 60s steps(60) infinite; }
    .alarm circle { fill: #a98a45; stroke: #4d3c17; stroke-width: 1.4; }
    :host(.ringing) .alarm :is(img, svg) { animation: shake .09s linear 24 alternate; }
    q { position: absolute; padding: 10px 15px; background: #fff; color: #10131f; font: 700 14.5px/1.3 Sora, sans-serif; quotes: none; box-shadow: 0 8px 22px rgba(0, 0, 0, .34); animation: pop .35s cubic-bezier(.3, 1.7, .5, 1); }
    .by-cock { right: calc(7% + 164px); bottom: 118px; border-radius: 16px 16px 3px 16px; }
    .by-clock { left: calc(7% + 92px); bottom: 62px; max-width: 250px; border-radius: 16px 16px 16px 3px; }
    @keyframes spin { to { transform: rotate(360deg); } }
    @keyframes shake { from { transform: rotate(-7deg) translateX(-2px); } to { transform: rotate(7deg) translateX(2px); } }
    @keyframes pop { from { opacity: 0; transform: scale(.4); } }
    @media (max-width: 767px) {
      .cock { width: 118px; height: 124px; right: 3%; } .alarm { width: 62px; height: 85px; left: 4%; }
      .by-cock { right: 12px; bottom: 140px; font-size: 13px; } .by-clock { left: calc(4% + 78px); bottom: 26px; max-width: min(118px, 30vw); font-size: 13px; }
    }
    @media (prefers-reduced-motion: reduce) { q, .alarm img, .alarm svg { animation: none !important; } .second { display: none; } canvas, button { transition: none; } }
    @media print { .sky, .ledge { display: none; } }
  `
})
export class SeasonMorningComponent implements AfterViewInit {
  private readonly season = inject(SeasonService);
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly chimes = new Chimes();
  private readonly waits = new Set<ReturnType<typeof setTimeout>>();
  protected readonly up = signal(false);
  protected readonly crowing = signal(false);
  protected readonly ringing = signal(false);
  /** No WebGL2 here, or it was lost: show the plain sky. */
  protected readonly plain = signal(false);
  protected readonly orb = computed(() => this.sky().night ? this.sky().moon : this.sky().sun);
  private frame = 0;
  /** Seconds left of a time lapse, how long it lasts and how many hours it runs through. */
  private lapse = { from: 0, ms: 0, hours: 0 };
  private flare = 0;
  private readonly now = signal(this.season.wallClock());
  protected readonly sky = computed(() => skyAtHour(hourOf(this.now()), moonTurn(this.now())));
  protected readonly mask = computed(() => this.sky().night ? moonMask(this.sky().moon.turn) : null);
  protected readonly time = computed(() => timeOf(this.now()));
  protected readonly hands = computed(() => handsAt(this.now()));
  protected readonly alarm = computed(() => alarmSays(this.now()));
  /** The second hand starts where the minute already is. */
  protected readonly since = `-${this.now().getSeconds()}s`;
  protected readonly say = computed(() => sayingsFor(this.season.day()));
  protected readonly hat = computed(() => trimsFor(this.season.day())?.hat ?? null);

  ngAfterViewInit(): void {
    this.destroyRef.onDestroy(this.zone.runOutsideAngular(() => everyMinute(() => this.now.set(this.season.wallClock()))));
    const panel = this.host.closest('section')?.querySelector('.cta-panel');
    if (!panel) return;
    this.zone.runOutsideAngular(() => {
      const seen = new IntersectionObserver(entries => {
        if (!entries.some(e => e.isIntersecting)) return;
        seen.disconnect();
        this.up.set(true);
        if (!prefersStill()) this.lapse = { from: performance.now(), ms: 3600, hours: 5 };
        // At night it sleeps until somebody wakes it.
        if (!this.sky().night) this.later(() => this.crow(false), 1500);
      }, { threshold: .25 });
      seen.observe(panel);
      this.openSky();
      this.destroyRef.onDestroy(() => { seen.disconnect(); this.waits.forEach(clearTimeout); this.chimes.destroy(); });
    });
  }

  /** Draws the sky while it is on screen, about thirty times a second; once a minute for people who prefer less motion. */
  private openSky(): void {
    const canvas = this.host.querySelector('canvas');
    if (!canvas) return;
    let sky: Sky | undefined, last = -1e9, visible = false;
    const still = prefersStill();
    const paint = (t: number) => {
      const { from, ms, hours } = this.lapse, p = ms ? Math.min(1, (t - from) / ms) : 1, left = (1 - p) ** 3 * hours;
      const real = hourOf(this.now()) + (still ? 0 : this.now().getSeconds() ? 0 : new Date().getSeconds() / 3600), hour = ((real - left) % 24 + 24) % 24;
      this.flare += ((this.crowing() ? .8 : 0) - this.flare) * .08;
      sky?.draw(skyAtHour(hour, moonTurn(this.now())), still ? 40 : t / 1000 % 5000 + hours * p * 2, this.flare);
      if (hours > 12) this.turn(p < 1 ? hour : null);
    };
    const tick = (t: number) => {
      this.frame = visible ? requestAnimationFrame(tick) : 0;
      if (t - last < (still ? 1000 : 30)) return;
      last = t;
      paint(t);
    };
    const fail = () => { cancelAnimationFrame(this.frame); this.frame = 0; visible = false; near.disconnect(); this.plain.set(true); };
    const near = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !sky) {
        try { sky = new Sky(canvas, 'assets/season/moon.webp', () => { last = -1e9; }); } catch (error) { if (isDevMode()) console.error(error); return fail(); }
        fit.observe(canvas);
      }
      if (visible && !this.frame) this.frame = requestAnimationFrame(tick);
    }, { rootMargin: '200px' });
    const fit = new ResizeObserver(() => { sky?.resize(canvas.clientWidth, canvas.clientHeight, devicePixelRatio * uiScale()); last = -1e9; });
    canvas.addEventListener('webglcontextlost', fail);
    near.observe(canvas);
    this.destroyRef.onDestroy(() => { canvas.removeEventListener('webglcontextlost', fail); near.disconnect(); fit.disconnect(); cancelAnimationFrame(this.frame); sky?.destroy(); });
  }

  /** The hands run with the sky while a day goes by. Null puts them back on the real time. */
  private turn(hour: number | null): void {
    const { hour: h, minute } = hour === null ? this.hands() : { hour: hour % 12 * 30, minute: hour % 1 * 360 };
    this.host.querySelectorAll<HTMLElement>('.hand:not(.second)').forEach((hand, i) => { hand.style.transform = `rotate(${i ? minute : h}deg)`; });
    if (hour === null) this.lapse = { from: 0, ms: 0, hours: 0 };
  }

  protected crow(pressed: boolean): void {
    if (this.crowing()) return;
    this.crowing.set(true);
    if (pressed) play('cock', this.season.muted(), .55);
    if (!prefersStill()) this.host.querySelector('.cock')?.animate?.([{ transform: 'none' }, { transform: 'scale(1.08, .9)', offset: .08 }, { transform: 'scale(.95, 1.12) rotate(-4deg)', offset: .18 }, { transform: 'scale(.97, 1.08) rotate(-3deg)', offset: .85 }, { transform: 'none' }], { duration: 2600, easing: 'ease-out' });
    this.later(() => this.crowing.set(false), 2900);
  }

  protected ring(): void {
    if (this.ringing()) return;
    this.now.set(this.season.wallClock());
    this.ringing.set(true);
    this.chimes.muted = this.season.muted();
    this.chimes.unlock();
    // It rings for a reason: the button to press is the one that moves.
    if (!prefersStill()) this.host.closest('section')?.querySelector('.cta-buttons .btn-primary')?.animate?.([{ transform: 'none' }, { transform: 'scale(1.09) rotate(-1.5deg)', offset: .2 }, { transform: 'scale(1.09) rotate(1.5deg)', offset: .5 }, { transform: 'scale(1.06) rotate(-1deg)', offset: .8 }, { transform: 'none' }], { duration: 640, iterations: 5, easing: 'ease-in-out' });
    for (let i = 0; i < 16; i++) this.later(() => this.chimes.ring(i % 2 ? 12 : 11, .5), 60 + i * 95);
    if (!prefersStill()) this.lapse = { from: performance.now(), ms: 9000, hours: 24 };
    this.later(() => this.ringing.set(false), 4200);
  }

  private later(run: () => void, ms: number): void {
    const id = setTimeout(() => { this.waits.delete(id); run(); }, ms);
    this.waits.add(id);
  }
}

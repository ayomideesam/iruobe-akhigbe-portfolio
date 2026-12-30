import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, NgZone, computed, inject, signal } from '@angular/core';
import { SeasonService } from '../core/services/season.service';
import { CLOCK_IN, MIDNIGHT, crossesMidnight, everyMinute, hourOf, moonAt, nightAt, sayingsFor, skyAtHour, timeOf } from './home-night';
import { moonMask, moonTurn } from './engine/moon';
import { prefersStill } from './trims';

/**
 * The sky behind the Home page. By day the sun keeps the visitor company down the right-hand margin, after dark the moon does if it is up that night,
 * and at the last panel it steps into the window there. The clock shows the visitor's real time, and pressing it moves on.
 */
@Component({
  selector: 'app-season-night',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.up]': 'up()', '[class.arrived]': 'arrived()', '[class.day]': '!sky().night', '[style.--light]': 'sky().light' },
  template: `
    <div class="sky" aria-hidden="true">
      <div class="stars"></div>
      <div class="track">
        @if (sky().moonUp) { <span class="moon"><img src="assets/season/moon.webp" alt="" width="344" height="341" [style.mask-image]="mask()" [style.rotate]="lean()"></span> } @else if (!sky().night) {
          <span class="sun"><i class="shine"></i><img src="assets/season/sun.webp" alt="" width="560" height="560"><i class="white"></i></span>
        }
      </div>
    </div>
    <button type="button" class="clock" [class.struck]="struck()" [class.telling]="telling()" [attr.aria-label]="'It is ' + time() + '. ' + next()" (click)="skip()">
      @if (sky().moonUp) { <img src="assets/season/moon.webp" alt="" width="344" height="341" [style.mask-image]="mask()" [style.rotate]="lean()"> } @else if (sky().night) {
        <svg viewBox="0 0 26 26" width="26" height="26" fill="currentColor" aria-hidden="true"><path d="M10 3.5l1.8 5.7 5.7 1.8-5.7 1.8L10 18.5l-1.8-5.7L2.5 11l5.7-1.8zM20 13.5l.9 2.6 2.6.9-2.6.9-.9 2.6-.9-2.6-2.6-.9 2.6-.9zM19 3l.7 1.8 1.8.7-1.8.7L19 8l-.7-1.8-1.8-.7 1.8-.7z"/></svg>
      } @else { <img class="big" src="assets/season/sun.webp" alt="" width="560" height="560"> }
      <span class="time">{{ time() }}</span>
      <!-- How far down the page we are, with the window of sky at the end. -->
      <span class="night" aria-hidden="true"><i [style.transform]="'translateX(' + 38 * done() + 'px)'"></i><b></b></span>
      <span class="say">@if (telling() && !struck()) { <span>Scroll, and the {{ body() }} {{ body() === 'stars' ? 'come' : 'comes' }} with you.</span> } @else { {{ struck() ? say()?.midnight : next() }} }</span>
    </button>
  `,
  styles: `
    :host { display: contents; }
    .sky { position: fixed; inset: 0; z-index: 0; overflow: hidden; opacity: 0; pointer-events: none; transition: opacity .8s; }
    :host(.up) .sky { opacity: 1; }
    .stars { position: absolute; inset: 0; opacity: .9; transition: opacity 1.6s; background-image: radial-gradient(1.4px 1.4px at 22% 31%, #fff, transparent), radial-gradient(1.1px 1.1px at 71% 12%, #dbe6ff, transparent), radial-gradient(1.7px 1.7px at 46% 78%, #fff, transparent), radial-gradient(1.1px 1.1px at 88% 61%, #ffeecb, transparent), radial-gradient(1.2px 1.2px at 9% 84%, #dbe6ff, transparent); background-size: 230px 210px, 310px 270px, 390px 350px, 270px 330px, 350px 230px; }
    :host(.day) .stars { opacity: 0; }
    .track { position: absolute; inset: 0; transition: transform .35s linear; will-change: transform; }
    .track > * { position: absolute; left: min(98%, calc(50% + 760px)); top: 0; width: clamp(96px, 14vw, 210px); translate: -50% -50%; opacity: .92; transition: opacity 1.2s; }
    .moon { filter: drop-shadow(0 0 34px rgba(214, 226, 255, .55)); }
    .moon img { display: block; width: 100%; height: auto; }
    /* The picture has its own corona, so it is drawn larger than the disc. Low sun: red and dim. High sun: white in the middle and lighting the page around it. */
    .sun { aspect-ratio: 1; }
    .sun > * { position: absolute; inset: -19.5%; }
    .sun img { width: 139%; height: 139%; filter: hue-rotate(calc(-20deg * (1 - var(--light)))) saturate(calc(1.7 - .7 * var(--light))) brightness(calc(.8 + .42 * var(--light))); }
    .shine { inset: -210% !important; opacity: calc(.22 + .5 * var(--light)); background: radial-gradient(closest-side, rgba(255, 190, 96, .62), rgba(255, 140, 66, .22) 34%, rgba(255, 120, 60, .07) 62%, transparent); }
    .white { opacity: calc(.92 * var(--light)); background: radial-gradient(closest-side, #fffef6 30%, rgba(255, 240, 190, .82) 48%, rgba(255, 214, 130, .3) 66%, transparent 92%); }
    :host(.arrived) .track > * { opacity: 0; }
    :host-context(.thm-light) .stars { opacity: 0; } :host-context(.thm-light) .moon { opacity: .3; filter: none; }

    .clock { position: fixed; left: 20px; bottom: 22px; z-index: 40; display: flex; align-items: center; height: 44px; padding: 0 9px; border: 1px solid var(--gbrd2); border-radius: 99px; background: color-mix(in srgb, var(--bg) 84%, transparent); color: var(--tx); font: 600 14px/1 Outfit, sans-serif; cursor: pointer; opacity: 0; visibility: hidden; transform: translateY(16px); transition: opacity .35s, transform .45s cubic-bezier(.3, 1.6, .5, 1), visibility 0s .45s; }
    :host(.up) .clock { opacity: 1; visibility: visible; transform: none; transition-delay: 0s; }
    .clock:focus-visible { outline: 2px solid var(--pr); outline-offset: 3px; }
    .clock img { flex: none; width: 26px; height: 26px; object-fit: contain; }
    .clock svg { flex: none; color: #cfdcff; } :host-context(.thm-light) .clock svg { color: #4a5bb0; }
    .clock .big { transform: scale(1.32); }
    .time { flex: none; min-width: 8ch; margin-left: 8px; font-variant-numeric: tabular-nums; text-align: left; }
    .say { display: grid; max-width: 0; overflow: hidden; white-space: nowrap; font-weight: 500; opacity: 0; transition: max-width .45s cubic-bezier(.3, 1, .4, 1), opacity .3s; }
    .clock:hover .say, .clock:focus-visible .say, .struck .say { max-width: 200px; padding: 0 7px 0 4px; opacity: 1; }
    .night { position: relative; flex: none; width: 58px; height: 14px; margin: 0 4px 0 8px; }
    .night::before { content: ''; position: absolute; left: 3px; right: 16px; top: 6px; height: 2px; border-radius: 2px; background: linear-gradient(90deg, #5b6cc4, #ff9d3c); }
    .night i { position: absolute; left: 0; top: 4px; width: 6px; height: 6px; border-radius: 50%; background: var(--tx); transition: transform .3s linear; }
    .night b { position: absolute; right: 0; top: 1px; width: 12px; height: 12px; border-radius: 50%; background: radial-gradient(circle, #fff6d8 30%, #ffb43c); box-shadow: 0 0 8px rgba(255, 170, 70, .8); }
    :host(:not(.day)) .night b { background: radial-gradient(circle at 38% 36%, #fff 20%, #b9c3da); box-shadow: 0 0 8px rgba(200, 215, 255, .7); } :host(:not(.day)) .night::before { background: linear-gradient(90deg, #5b6cc4, #dfe6fa); }
    .telling .say { max-width: 200px; padding: 0 9px 0 6px; white-space: normal; line-height: 1.3; font-size: 13px; text-align: left; opacity: 1; } .telling { height: 54px; }
    .struck { border-color: #ffc94d; box-shadow: 0 0 0 3px rgba(255, 201, 77, .25), 0 0 34px rgba(255, 201, 77, .5); }
    @media (max-width: 1099px) { .track > * { opacity: .4; } }
    .telling { background: var(--bg); }
    @media (max-width: 767px) { .clock { left: 14px; bottom: 16px; } .telling .night { display: none; } .telling .say { max-width: 158px; } }
    @media (max-width: 339px) { .telling .time { display: none; } }
    @media (prefers-reduced-motion: reduce) { .track, .clock, .say, .sky, .night i { transition: none; } }
    @media print { .sky, .clock { display: none; } }
  `
})
export class SeasonNightComponent implements AfterViewInit {
  private readonly season = inject(SeasonService);
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly t = signal(-1);
  private readonly now = signal(this.season.wallClock());
  protected readonly struck = signal(false);
  /** The first time the clock appears it says what it is for. */
  protected readonly telling = signal(false);
  private told = false;
  protected readonly up = computed(() => this.t() > 0 && this.t() < 1.03);
  protected readonly late = computed(() => this.t() >= MIDNIGHT - .01);
  protected readonly arrived = computed(() => this.t() >= CLOCK_IN);
  protected readonly done = computed(() => Math.min(1, Math.max(0, this.t())));
  protected readonly sky = computed(() => skyAtHour(hourOf(this.now()), moonTurn(this.now())));
  protected readonly mask = computed(() => moonMask(this.sky().moon.turn));
  /** Its lit side points at the sun: on its back as it rises, over it as it sets. */
  protected readonly lean = computed(() => `${this.sky().moon.arc}deg`);
  protected readonly time = computed(() => timeOf(this.now()));
  protected readonly body = computed(() => this.sky().moonUp ? 'moon' : this.sky().night ? 'stars' : 'sun');
  protected readonly next = computed(() => this.late() ? `Show the ${this.sky().name}` : `Follow the ${this.body()}`);
  protected readonly say = computed(() => sayingsFor(this.season.day()));
  private tell?: ReturnType<typeof setTimeout>;
  private rest: ReturnType<typeof setTimeout>[] = [];
  private ends = (): [Element, Element] | null => {
    const first = document.getElementById('projects'), last = document.getElementById('cta');
    return first && last ? [first, last] : null;
  };

  ngAfterViewInit(): void {
    this.zone.runOutsideAngular(() => {
      let wait: ReturnType<typeof setTimeout> | undefined;
      const onScroll = () => { wait ??= setTimeout(() => { wait = undefined; this.look(); }, 100); };
      addEventListener('scroll', onScroll, { passive: true });
      addEventListener('resize', onScroll, { passive: true });
      this.look();
      const stop = everyMinute(() => this.now.set(this.season.wallClock()));
      this.destroyRef.onDestroy(() => { stop(); removeEventListener('scroll', onScroll); removeEventListener('resize', onScroll); clearTimeout(wait); clearTimeout(this.tell); this.rest.forEach(clearTimeout); });
    });
  }

  private look(): void {
    const ends = this.ends();
    if (!ends) return;
    const before = this.t(), now = Math.round(nightAt(ends[0].getBoundingClientRect().top, ends[1].getBoundingClientRect().top, innerHeight) * 1000) / 1000;
    this.t.set(now);
    if (this.up() && !this.told) {
      this.told = true;
      this.telling.set(true);
      this.tell = setTimeout(() => this.telling.set(false), 6500);
    }
    this.host.querySelector<HTMLElement>('.track')!.style.transform = `translateY(${moonAt(now)}%)`;
    // Not when the page opens halfway down, only when somebody scrolls past it.
    if (before > -1 && crossesMidnight(before, now)) this.strike();
    else if (this.struck() && Math.abs(now - MIDNIGHT) > .14) this.struck.set(false);
  }

  /** Midnight: the clock says so and the sky answers. */
  private strike(): void {
    if (this.struck()) return;
    this.struck.set(true);
    this.rest.forEach(clearTimeout);
    this.rest = prefersStill() ? [] : [[.16, .3], [.84, .24], [.5, .2], [.28, .16], [.72, .34]].map(([x, y], i) => setTimeout(() => this.season.bursts.set({ x: innerWidth * x, y: innerHeight * y }), i * 260));
    this.rest.push(setTimeout(() => this.struck.set(false), 5200));
  }

  protected skip(): void {
    const ends = this.ends();
    if (!ends) return;
    const [first, last] = ends.map(e => e.getBoundingClientRect().top), to = this.late() ? 1.02 : MIDNIGHT + .012;
    scrollBy({ top: first + to * (last - first) - innerHeight * .55, behavior: prefersStill() ? 'auto' : 'smooth' });
  }
}

import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, NgZone, computed, inject, signal } from '@angular/core';
import { SeasonService } from '../core/services/season.service';
import { CLOCK_IN, MIDNIGHT, crossesMidnight, everyMinute, moonAt, nightAt, sayingsFor, timeOf } from './home-night';
import { prefersStill } from './trims';

/**
 * The sky behind the Home page. Scrolling moves it: the moon rises over the first project, stands highest
 * halfway and goes down as the sky warms behind the last panel. The clock shows the visitor's real time, and pressing it
 * skips ahead in the sky.
 */
@Component({
  selector: 'app-season-night',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.up]': 'up()', '[class.dawn]': 'dawn()' },
  template: `
    <div class="sky" aria-hidden="true">
      <div class="stars"></div>
      <div class="glow"></div>
      <div class="track"><img src="assets/season/moon.webp" alt="" width="344" height="341"></div>
    </div>
    <button type="button" class="clock" [class.struck]="struck()" [class.telling]="telling()" [attr.aria-label]="'It is ' + time() + '. ' + next()" (click)="skip()">
      @if (dawn()) { <i class="disc"></i> } @else { <img src="assets/season/moon.webp" alt="" width="344" height="341"> }
      <span class="time">{{ time() }}</span>
      <!-- How far the night has got, with sunrise at the end of it. -->
      <span class="night" aria-hidden="true"><i [style.transform]="'translateX(' + 38 * done() + 'px)'"></i><b></b></span>
      <span class="say">@if (telling() && !struck()) { <span>Scroll, and the night turns to sunrise.</span> } @else { {{ struck() ? say()?.midnight : next() }} }</span>
    </button>
  `,
  styles: `
    :host { display: contents; }
    .sky { position: fixed; inset: 0; z-index: 0; overflow: hidden; opacity: 0; pointer-events: none; transition: opacity .8s; }
    :host(.up) .sky { opacity: 1; }
    .stars { position: absolute; inset: 0; opacity: .9; transition: opacity 1.6s; background-image: radial-gradient(1.4px 1.4px at 22% 31%, #fff, transparent), radial-gradient(1.1px 1.1px at 71% 12%, #dbe6ff, transparent), radial-gradient(1.7px 1.7px at 46% 78%, #fff, transparent), radial-gradient(1.1px 1.1px at 88% 61%, #ffeecb, transparent), radial-gradient(1.2px 1.2px at 9% 84%, #dbe6ff, transparent); background-size: 230px 210px, 310px 270px, 390px 350px, 270px 330px, 350px 230px; }
    .glow { position: absolute; inset: 40% -10% -20%; opacity: 0; transition: opacity 1.6s; background: radial-gradient(60% 90% at 50% 100%, rgba(255, 158, 74, .55), rgba(255, 96, 110, .26) 45%, transparent 75%); }
    :host(.dawn) .stars { opacity: 0; } :host(.dawn) .glow { opacity: 1; }
    .track { position: absolute; inset: 0; transition: transform .35s linear; will-change: transform; }
    .track img { position: absolute; left: min(98%, calc(50% + 760px)); top: 0; width: clamp(96px, 14vw, 210px); height: auto; translate: -50% -50%; opacity: .92; filter: drop-shadow(0 0 34px rgba(214, 226, 255, .55)); transition: opacity 1.2s; }
    :host(.dawn) .track img { opacity: .34; }
    :host-context(.thm-light) .stars { opacity: 0; } :host-context(.thm-light) .track img { opacity: .3; filter: none; }

    .clock { position: fixed; left: 20px; bottom: 22px; z-index: 40; display: flex; align-items: center; height: 44px; padding: 0 9px; border: 1px solid var(--gbrd2); border-radius: 99px; background: color-mix(in srgb, var(--bg) 84%, transparent); color: var(--tx); font: 600 14px/1 Outfit, sans-serif; cursor: pointer; opacity: 0; visibility: hidden; transform: translateY(16px); transition: opacity .35s, transform .45s cubic-bezier(.3, 1.6, .5, 1), visibility 0s .45s; }
    :host(.up) .clock { opacity: 1; visibility: visible; transform: none; transition-delay: 0s; }
    .clock:focus-visible { outline: 2px solid var(--pr); outline-offset: 3px; }
    .clock img { flex: none; width: 26px; height: 26px; object-fit: contain; }
    .disc { flex: none; width: 24px; height: 24px; border-radius: 50%; background: radial-gradient(circle, #fff6d8 30%, #ffb43c); }
    .time { flex: none; min-width: 8ch; margin-left: 8px; font-variant-numeric: tabular-nums; text-align: left; }
    .say { display: grid; max-width: 0; overflow: hidden; white-space: nowrap; font-weight: 500; opacity: 0; transition: max-width .45s cubic-bezier(.3, 1, .4, 1), opacity .3s; }
    .clock:hover .say, .clock:focus-visible .say, .struck .say { max-width: 200px; padding: 0 7px 0 4px; opacity: 1; }
    .night { position: relative; flex: none; width: 58px; height: 14px; margin: 0 4px 0 8px; }
    .night::before { content: ''; position: absolute; left: 3px; right: 16px; top: 6px; height: 2px; border-radius: 2px; background: linear-gradient(90deg, #5b6cc4, #ff9d3c); }
    .night i { position: absolute; left: 0; top: 4px; width: 6px; height: 6px; border-radius: 50%; background: var(--tx); transition: transform .3s linear; }
    .night b { position: absolute; right: 0; top: 1px; width: 12px; height: 12px; border-radius: 50%; background: radial-gradient(circle, #fff6d8 30%, #ffb43c); box-shadow: 0 0 8px rgba(255, 170, 70, .8); }
    .telling .say { max-width: 200px; padding: 0 9px 0 6px; white-space: normal; line-height: 1.3; font-size: 13px; text-align: left; opacity: 1; } .telling { height: 54px; }
    .struck { border-color: #ffc94d; box-shadow: 0 0 0 3px rgba(255, 201, 77, .25), 0 0 34px rgba(255, 201, 77, .5); }
    @media (max-width: 1099px) { .track img { opacity: .4; } }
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
  private readonly now = signal(new Date());
  protected readonly struck = signal(false);
  /** The first time the clock appears it says what it is for. */
  protected readonly telling = signal(false);
  private told = false;
  protected readonly up = computed(() => this.t() > 0 && this.t() < 1.03);
  protected readonly late = computed(() => this.t() >= MIDNIGHT - .01);
  protected readonly dawn = computed(() => this.t() >= CLOCK_IN);
  protected readonly done = computed(() => Math.min(1, Math.max(0, this.t())));
  protected readonly time = computed(() => timeOf(this.now()));
  protected readonly next = computed(() => this.late() ? 'Show the sunrise' : 'Show the full moon');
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
      const stop = everyMinute(() => this.now.set(new Date()));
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

import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, NgZone, computed, inject, signal } from '@angular/core';
import { SeasonService } from '../core/services/season.service';
import { Chimes } from './engine/chimes';
import { alarmSays, everyMinute, handsAt, play, sayingsFor, timeOf } from './home-night';
import { prefersStill, trimsFor } from './trims';

/** The end of the night: the sun comes up behind the last panel, a cockerel says so, and the alarm clock tells the real time. */
@Component({
  selector: 'app-season-morning',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.up]': 'up()', '[class.crowing]': 'crowing()', '[class.ringing]': 'ringing()' },
  template: `
    <span class="sun" aria-hidden="true"><i class="rays"></i><i class="disc"></i></span>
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
    .sun { position: absolute; left: 50%; top: calc(var(--ledge, 190px) - 58px); z-index: -1; width: 0; height: 0; pointer-events: none; opacity: 0; transform: translateY(170px); transition: transform 2.4s cubic-bezier(.2, .8, .3, 1), opacity 1.2s; }
    :host(.up) .sun { opacity: 1; transform: none; }
    .sun i { position: absolute; border-radius: 50%; }
    .disc { left: -115px; top: -115px; width: 230px; height: 230px; background: radial-gradient(circle, #fff6d8 0 34%, #ffd36b 58%, #ff9d3c 100%); box-shadow: 0 0 90px 34px rgba(255, 170, 70, .55), 0 0 230px 90px rgba(255, 120, 90, .3); }
    .rays { left: -330px; top: -330px; width: 660px; height: 660px; background: repeating-conic-gradient(rgba(255, 205, 110, .3) 0 7deg, transparent 7deg 20deg); mask: radial-gradient(circle, #000 34%, transparent 70%); animation: spin 60s linear infinite; }
    :host(.crowing) .rays { scale: 1.22; } .rays { transition: scale .8s cubic-bezier(.2, 1, .4, 1); }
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
      .disc { left: -80px; top: -80px; width: 160px; height: 160px; } .rays { left: -230px; top: -230px; width: 460px; height: 460px; } .sun { top: calc(var(--ledge, 190px) - 40px); }
      .by-cock { right: 12px; bottom: 140px; font-size: 13px; } .by-clock { left: calc(4% + 78px); bottom: 26px; max-width: min(118px, 30vw); font-size: 13px; }
    }
    @media (prefers-reduced-motion: reduce) { .rays, q, .alarm img, .alarm svg { animation: none !important; } .second { display: none; } .sun, .rays, button { transition: none; } }
    @media print { .sun, .ledge { display: none; } }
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
  private readonly now = signal(new Date());
  protected readonly time = computed(() => timeOf(this.now()));
  protected readonly hands = computed(() => handsAt(this.now()));
  protected readonly alarm = computed(() => alarmSays(this.now()));
  /** The second hand starts where the minute already is. */
  protected readonly since = `-${this.now().getSeconds()}s`;
  protected readonly say = computed(() => sayingsFor(this.season.day()));
  protected readonly hat = computed(() => trimsFor(this.season.day())?.hat ?? null);

  ngAfterViewInit(): void {
    this.destroyRef.onDestroy(this.zone.runOutsideAngular(() => everyMinute(() => this.now.set(new Date()))));
    const panel = this.host.closest('section')?.querySelector('.cta-panel');
    if (!panel) return;
    this.zone.runOutsideAngular(() => {
      const seen = new IntersectionObserver(entries => {
        if (!entries.some(e => e.isIntersecting)) return;
        seen.disconnect();
        this.up.set(true);
        this.later(() => this.crow(false), 1500);
      }, { threshold: .25 });
      seen.observe(panel);
      this.destroyRef.onDestroy(() => { seen.disconnect(); this.waits.forEach(clearTimeout); this.chimes.destroy(); });
    });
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
    this.now.set(new Date());
    this.ringing.set(true);
    this.chimes.muted = this.season.muted();
    this.chimes.unlock();
    // It rings for a reason: the button to press is the one that moves.
    if (!prefersStill()) this.host.closest('section')?.querySelector('.cta-buttons .btn-primary')?.animate?.([{ transform: 'none' }, { transform: 'scale(1.09) rotate(-1.5deg)', offset: .2 }, { transform: 'scale(1.09) rotate(1.5deg)', offset: .5 }, { transform: 'scale(1.06) rotate(-1deg)', offset: .8 }, { transform: 'none' }], { duration: 640, iterations: 5, easing: 'ease-in-out' });
    for (let i = 0; i < 16; i++) this.later(() => this.chimes.ring(i % 2 ? 12 : 11, .5), 60 + i * 95);
    this.later(() => this.ringing.set(false), 4200);
  }

  private later(run: () => void, ms: number): void {
    const id = setTimeout(() => { this.waits.delete(id); run(); }, ms);
    this.waits.add(id);
  }
}

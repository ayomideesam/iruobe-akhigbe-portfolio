import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, NgZone, computed, inject, signal, viewChild } from '@angular/core';
import { SeasonService } from '../core/services/season.service';
import { BusRoute, lampsOn } from './bus-route';
import { Trims, prefersStill, trimsFor } from './trims';

/** Where the hubcaps sit in each picture, in % of its width and height. */
interface BusArt { height: number; hub: { w: number; h: number }; rear: { x: number; y: number }; front: { x: number; y: number } }
const ART: Record<Trims['bus'], BusArt> = {
  loaded: { height: 294, hub: { w: 9.9, h: 16.15 }, rear: { x: 21.68, y: 86.54 }, front: { x: 74.04, y: 87.27 } },
  office: { height: 279, hub: { w: 10.07, h: 17.3 }, rear: { x: 21.92, y: 86.08 }, front: { x: 74.34, y: 86.32 } }
};
const TYRE = .154; // tyre diameter as a share of the bus

/** Degrees a wheel turns while the bus covers `distance`, so the tyres never slide. */
export function wheelDegrees(distance: number, tyre: number): number {
  return tyre > 0 ? distance / (Math.PI * tyre) * 360 : 0;
}

/** Where the bus stops: a little right of centre, always clear of the WhatsApp button. */
export function parkingSpot(road: number, bus: number): number {
  return Math.max(0, Math.min(road - bus - 56, road * .58 - bus / 2));
}

/**
 * The last bus stop. The danfo drives in along the top of the footer each time a reader arrives there, and
 * pressing it sounds the horn and sends it round again. Pointing at a footer link puts that page on the sign and
 * in the conductor's mouth. The street lamp follows the sun in Lagos until somebody presses it.
 */
@Component({
  selector: 'app-season-road',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (trims(); as t) {
      <span class="sign" aria-hidden="true"><img src="assets/season/bus-stop.webp" alt="" width="183" height="320"><b [class.page]="route.pointed()">{{ route.pointed()?.name ?? 'Last bus stop' }}</b></span>
      <button type="button" class="lamp" [class.lit]="lit()" [attr.aria-pressed]="lit()" aria-label="Street lamp" (click)="pressed.set(!lit())">
        <span class="light"></span><img src="assets/season/street-lamp.webp" alt="" width="132" height="320"><span class="bulb"></span>
      </button>
      <button #bus type="button" class="bus" [class.parked]="parked()" (click)="honk()" [attr.aria-label]="'Danfo conductor: ' + t.call + ' Sound the horn'">
        <span class="call" aria-hidden="true">{{ said() || t.call }}</span>
        <span class="body">
          <span class="beam"></span>
          <img [src]="picture()" alt="" width="480" [attr.height]="art().height">
          @if (t.bus === 'loaded' && t.year !== '2027') { <svg class="card" viewBox="0 0 142 74"><rect width="142" height="74" rx="6" /><text x="71" y="59" textLength="108" lengthAdjust="spacingAndGlyphs">{{ t.year }}</text></svg> } <!-- the picture itself says 2027 -->
          @for (hub of hubs(); track $index) {
            <span class="hub" [style.left.%]="hub.left" [style.top.%]="hub.top" [style.width.%]="art().hub.w" [style.height.%]="art().hub.h"
              [style.background-image]="'url(' + picture() + ')'" [style.background-size]="hub.size" [style.background-position]="hub.at"></span>
          }
        </span>
      </button>
    }
  `,
  styles: `
    :host { position: absolute; left: 24px; right: 24px; bottom: 100%; height: clamp(112px, 13vw, 156px); overflow: hidden; pointer-events: none;
      -webkit-mask-image: linear-gradient(90deg, transparent, #000 5% 95%, transparent); mask-image: linear-gradient(90deg, transparent, #000 5% 95%, transparent); }
    .bus { position: absolute; left: 0; bottom: 0; width: clamp(118px, 15vw, 186px); padding: 0; border: 0; background: none; cursor: pointer; pointer-events: auto; visibility: hidden; }
    .bus.placed { visibility: visible; }
    .bus:focus-visible { outline: 2px solid var(--ac); outline-offset: -2px; border-radius: 8px; }
    .body { position: relative; display: block; animation: jolt .34s ease-in-out infinite; }
    .parked .body { animation: none; }
    .bus:hover .body { transform: translateY(-2px); }
    img { display: block; width: 100%; height: auto; }
    /* The card in the window: 354 to 389.5 across and 140.5 to 159 down in a picture of 480 by 294. */
    .card { position: absolute; left: 73.75%; top: 47.8%; width: 7.4%; height: auto; }
    .card rect { fill: #efcba9; }
    .card text { fill: #1c100a; font: 700 60px 'Arial Narrow', Arial, sans-serif; text-anchor: middle; }
    .hub { position: absolute; border-radius: 50%; }
    .beam { position: absolute; left: 97%; top: 56%; width: 46%; height: 34%; pointer-events: none; opacity: .55;
      background: linear-gradient(90deg, rgba(255, 224, 140, .85), transparent); clip-path: polygon(0 34%, 100% 0, 100% 100%, 0 56%); }
    .call { position: absolute; left: 50%; bottom: calc(100% + 7px); padding: 6px 12px; border-radius: 13px 13px 13px 3px; white-space: nowrap;
      font: 600 12.5px/1.3 Sora, sans-serif; color: #1b1300; background: #ffd23f; opacity: 0; transform: translate(-50%, 8px) scale(.9); transition: opacity .3s, transform .4s cubic-bezier(.34, 1.7, .5, 1); }
    .parked .call { opacity: 1; transform: translate(-50%, 0); }
    .sign { position: absolute; left: 6%; bottom: -34px; width: clamp(84px, 10vw, 112px); }
    .sign b { position: absolute; left: 4%; right: 4%; top: 3.6%; height: 23%; display: flex; align-items: center; justify-content: center; text-align: center; font: 800 clamp(11.5px, 1.35vw, 15px)/1.02 Outfit, sans-serif; color: #1b1300; }
    .sign .page { font-size: clamp(15px, 1.75vw, 20px); }
    .lamp { position: absolute; right: 5%; bottom: -4px; width: clamp(44px, 5.2vw, 62px); padding: 0; border: 0; background: none; cursor: pointer; pointer-events: auto; }
    .lamp:focus-visible { outline: 2px solid var(--ac); outline-offset: -2px; border-radius: 8px; }
    .bulb { position: absolute; left: -8%; top: -1%; width: 56%; aspect-ratio: 1.7; border-radius: 50%; background: radial-gradient(closest-side, #fffbe6, rgba(255, 214, 120, .75) 45%, transparent); }
    .light { position: absolute; right: 26%; top: 6%; width: 310%; height: 92%; pointer-events: none; background: radial-gradient(72% 100% at 84% 0, rgba(255, 219, 138, .62), rgba(255, 205, 110, .16) 58%, transparent 82%); clip-path: polygon(79% 0, 88% 0, 100% 100%, 26% 100%); }
    .bulb, .light { opacity: 0; transition: opacity .25s; }
    .lit .bulb, .lit .light { opacity: 1; animation: strike .7s steps(1); }
    :host-context(.thm-light) .lit .light { opacity: .75; }
    @keyframes strike { 0% { opacity: 0; } 18% { opacity: .9; } 30% { opacity: .1; } 52% { opacity: .8; } 64% { opacity: .2; } 100% { opacity: 1; } }
    @media (prefers-reduced-motion: reduce) { .lit .bulb, .lit .light { animation: none; } }
    @keyframes jolt { 50% { transform: translateY(-1.5px) rotate(-.35deg); } }
    @media print { :host { display: none; } }
  `
})
export class SeasonRoadComponent implements AfterViewInit {
  private readonly season = inject(SeasonService);
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);
  private readonly road = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly bus = viewChild<ElementRef<HTMLElement>>('bus');

  protected readonly trims = computed(() => trimsFor(this.season.day()));
  protected readonly picture = computed(() => `assets/season/danfo-${this.trims()?.bus}.webp`);
  protected readonly art = computed(() => ART[this.trims()?.bus ?? 'loaded']);
  /** Each hubcap is a window onto the same picture, so it can turn while the van stays level. */
  protected readonly hubs = computed(() => {
    const { hub, rear, front } = this.art();
    return [rear, front].map(({ x, y }) => {
      const left = x - hub.w / 2, top = y - hub.h / 2;
      return { left, top, size: `${1e4 / hub.w}% ${1e4 / hub.h}%`, at: `${left / (100 - hub.w) * 100}% ${top / (100 - hub.h) * 100}%` };
    });
  });
  protected readonly parked = signal(false);
  protected readonly route = inject(BusRoute);
  /** Null until the lamp is pressed. */
  protected readonly pressed = signal<boolean | null>(null);
  private readonly dark = signal(lampsOn(this.season.nowMs()));
  protected readonly lit = computed(() => this.pressed() ?? this.dark());
  protected readonly said = computed(() => { const stop = this.route.pointed(); return stop && (stop.path === this.route.here() ? 'You don reach already!' : stop.call); });

  private moves: Animation[] = [];
  private trip = 0;

  ngAfterViewInit(): void {
    this.zone.runOutsideAngular(() => {
      const seen = new IntersectionObserver(([entry]) => entry.isIntersecting ? void this.arrive() : this.leave(), { threshold: .4 });
      const sized = new ResizeObserver(() => { if (this.parked()) this.place(); });
      seen.observe(this.road);
      sized.observe(this.road);
      this.destroyRef.onDestroy(() => { this.trip++; this.stop(); seen.disconnect(); sized.disconnect(); });
    });
  }

  protected honk(): void {
    this.season.horns.update(n => n + 1);
    const bus = this.bus()?.nativeElement;
    if (!bus || !this.parked() || !this.canDrive(bus)) return;
    const trip = ++this.trip;
    this.zone.runOutsideAngular(async () => {
      this.parked.set(false);
      await this.drive(this.spot(bus), this.road.offsetWidth + 40, 1500, 'cubic-bezier(.55, 0, .85, .4)');
      if (trip === this.trip) await this.arrive();
    });
  }

  private async arrive(): Promise<void> {
    const bus = this.bus()?.nativeElement;
    if (!bus) return;
    const trip = ++this.trip;
    this.dark.set(lampsOn(this.season.nowMs()));
    if (this.canDrive(bus)) {
      this.parked.set(false);
      await this.drive(-bus.offsetWidth - 80, this.spot(bus), 2600, 'cubic-bezier(.2, .55, .3, 1)');
      if (trip !== this.trip) return;
    }
    this.place();
    this.parked.set(true);
  }

  private leave(): void {
    this.trip++;
    this.stop();
    this.parked.set(false);
    this.bus()?.nativeElement.classList.remove('placed');
  }

  private canDrive(bus: HTMLElement): boolean { return !prefersStill() && typeof bus.animate === 'function'; }

  private spot(bus: HTMLElement): number { return parkingSpot(this.road.offsetWidth, bus.offsetWidth); }

  private place(): void {
    const bus = this.bus()?.nativeElement;
    if (!bus) return;
    this.stop();
    bus.style.transform = `translateX(${this.spot(bus)}px)`;
    bus.classList.add('placed');
  }

  private stop(): void {
    this.moves.forEach(move => move.cancel());
    this.moves = [];
  }

  private async drive(from: number, to: number, duration: number, easing: string): Promise<void> {
    const bus = this.bus()?.nativeElement;
    if (!bus) return;
    this.stop();
    bus.classList.add('placed');
    const how: KeyframeAnimationOptions = { duration, easing, fill: 'both' }, turn = wheelDegrees(to - from, bus.offsetWidth * TYRE);
    this.moves = [
      bus.animate({ transform: [`translateX(${from}px)`, `translateX(${to}px)`] }, how),
      ...Array.from(bus.querySelectorAll('.hub'), hub => hub.animate({ transform: ['rotate(0deg)', `rotate(${turn}deg)`] }, how))
    ];
    await this.moves[0].finished.catch(() => undefined); // cancelled when the reader scrolls away
  }
}

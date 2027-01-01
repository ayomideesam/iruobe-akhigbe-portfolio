import {
  AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, NgZone, computed, effect, inject, signal, untracked, viewChild
} from '@angular/core';
import { AnalyticsService } from '../core/services/analytics.service';
import { RUN_THE_DAY, SeasonService, savesData } from '../core/services/season.service';
import { ThemeService } from '../core/services/theme.service';
import { uiScale } from '../core/utils/ui-scale';
import { AULD_LANG_SYNE, Chimes, JINGLE_BELLS, Note } from './engine/chimes';
import { dayAfter, newYearAt } from './season-days';
import { trimsFor } from './trims';
import { FestiveMood, fieldMoodFor } from './field-moods';
import { everyMinute } from './home-night';
import { LAST_CAMPAIGN_DAY, sceneryOf } from './engine/art';
import { moonTurn } from './engine/moon';
import { canRush, rushAt } from './engine/rush';
import { DAY_RUN, LIGHTS, clockOf, dayFrom, hourOf } from './engine/hours';
import { Box, Crew, Stage, StageLayout } from './engine/stage';
import { exchange, saying } from './engine/talk';
import { Passing, VEHICLES, dayPlan, hornOf } from './engine/traffic';
import { WaterSound } from './engine/water-sound';
import { Anchor, ElectionCardComponent } from './election-card.component';

/** What is called back from each boat. */
const GREETING: Record<Crew, string> = { canoe: 'How far!', fishers: 'Fish dey o!' };
/** From the teenagers before the first net of the day is out. */
const GOING_OUT = 'We dey go fish!';
/** From them after an empty net. */
const NO_FISH = 'Ah! No fish.';
/** And when they have packed up. */
const GOING_HOME = 'We dey go house!';
/** The pilot of the helicopter, over a bridge full of cars: that trouble is not mine. */
const PILOT = 'Traffic? Not my portion.';
/** Anything the visitor may be trying to use. The scene never steals its clicks. */
const CONTROLS = 'a, button, input, textarea, select, label, summary, [role="button"], [tabindex="0"], .nav-pill';

/** The year has just turned in front of the visitor. */
const isMidnight = (before: string, day: string): boolean => before.endsWith('-12-31') && day === dayAfter(before);

/** Milliseconds left as HHMMSS. */
export function countdown(left: number): string {
  const s = Math.max(0, Math.ceil(left / 1000));
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map(n => String(n).padStart(2, '0')).join('');
}

/**
 * Hosts the festive scene. Standalone in an NgModule app because `@defer` only accepts standalone
 * dependencies, and deferring it is what keeps the season out of everyone's initial bundle.
 */
/** The elements that have a box. On a phone the wrappers of the hero are `display: contents`, so it is what they hold that covers the water. */
export function boxed(el: Element): Element[] {
  return getComputedStyle(el).display === 'contents' ? Array.from(el.children).flatMap(boxed) : [el];
}

@Component({
  selector: 'app-season-stage',
  standalone: true,
  imports: [ElectionCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.bells-only]': '!season.hero()', '[class.away]': 'season.lagoon() && !season.hero()' },
  template: `
    <canvas #canvas aria-hidden="true"></canvas>
    @if (hint(); as h) { <span class="hint" aria-hidden="true" [style.left.px]="h.x" [style.top.px]="h.y"><i></i><b>Tap the water</b></span> }
    <span #bubble class="bubble" aria-hidden="true" [class.show]="calling()">{{ year() }}! {{ year() }}! Enter with your change!</span>
    <span #hello class="bubble hello" aria-hidden="true" [class.show]="greeting()" [class.horn]="farOff()">{{ greeting() || called }}</span>
    @if (votes()) {
      <!-- The buoys and flags are paint. This is where a keyboard finds them. -->
      <button #vote type="button" class="vote" aria-label="Nigeria votes on Saturday 16 January 2027. More" (focus)="standOnVote()" (click)="openVote()"></button>
      <app-election-card [day]="season.day()" (voted)="cheer()" />
    }
  `,
  styles: `
    :host { position: absolute; inset: 0 0 auto; z-index: 0; display: block; pointer-events: none; }
    /* Inner pages may paint their own background, so there the bells hang in front of it. */
    :host(.bells-only) { z-index: 2; }
    /* After the season the other pages have no bells, so there is nothing to draw. */
    :host(.away) { display: none; }
    canvas { display: block; width: 100%; }
    @media print { :host { display: none; } }
    .bubble {
      position: absolute; left: 0; top: 0; padding: 7px 13px; border-radius: 14px 14px 14px 3px;
      font: 600 13px/1.3 Sora, sans-serif; color: #1b1300; background: #ffd23f; white-space: nowrap;
      opacity: 0; transition: opacity .4s; will-change: transform;
    }
    .bubble.show { opacity: 1; }
    .hello { padding: 5px 11px; }
    /* A car is small, and so is what it says. */
    .horn { padding: 2px 7px; border-radius: 9px 9px 9px 2px; font-size: 12px; line-height: 1.25; transition-duration: .15s; }
    /* A finger taps the water, for whoever has not found out that it answers. */
    .hint { position: absolute; display: grid; justify-items: center; width: 132px; margin: -33px 0 0 -66px; animation: tell 7s both; }
    .hint b { padding: 7px 12px; border-radius: 99px; font: 600 13px/1.2 Sora, sans-serif; color: #fff; background: rgba(6, 18, 38, .82); white-space: nowrap; }
    .hint i { position: absolute; left: 50%; top: 50%; width: 150px; height: 46px; margin: -23px 0 0 -75px; border: 2px solid rgba(255, 255, 255, .85); border-radius: 50%; animation: ring 1.75s ease-out 4 both; }
    @keyframes tell { from, to { opacity: 0; } 8%, 90% { opacity: 1; } }
    @keyframes ring { from { opacity: 1; transform: scale(.6); } to { opacity: 0; transform: scale(1.3); } }
    @media (prefers-reduced-motion: reduce) { .hint, .hint i { animation: none; } .hint i { opacity: .7; } }
    .vote { position: absolute; left: 0; top: 0; width: 44px; height: 44px; padding: 0; border: 0; border-radius: 12px; background: none; }
    .vote:focus-visible { outline: 3px solid #ffd23f; outline-offset: 4px; }
  `
})
export class SeasonStageComponent implements AfterViewInit {
  protected readonly season = inject(SeasonService);
  private readonly analytics = inject(AnalyticsService);
  private readonly theme = inject(ThemeService);
  private readonly zone = inject(NgZone);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** The page itself. The direct parent is a `display: contents` wrapper, which has no box to measure. */
  private get shell(): HTMLElement | null { return this.host.closest<HTMLElement>('.app-shell'); }
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly bubble = viewChild.required<ElementRef<HTMLElement>>('bubble');
  private readonly hello = viewChild.required<ElementRef<HTMLElement>>('hello');
  protected readonly calling = signal(false);
  /** What somebody on the water calls back, and the last thing they said: it stays while the bubble fades. */
  protected readonly greeting = signal('');
  protected called = GREETING.canoe;
  private greetUntil = 0;
  /** Where the bubble hangs: over their heads, or moved to one side of what has to be read. */
  private shift = 0;
  /** How often the two boats have met, and how much has been said without a question. */
  private met = 0; private said = 0; private firstTo: Crew = 'fishers'; private overheard = false; private heardIt = false;
  /** Who says it: somebody in a boat, a horn on the road, or the pilot overhead. */
  private readonly speaker = signal<'boat' | 'horn' | 'pilot'>('boat');
  /** Far away, and so in small letters. */
  protected readonly farOff = computed(() => this.speaker() !== 'boat');
  /** The vehicle the pointer was last on, and when a horn last sounded: a hand that sweeps over a queue does not set off all of it. */
  private passed = '';
  private hornAt = -1e4;
  /** Where a phone is shown that the water answers to a touch. */
  protected readonly hint = signal<{ x: number; y: number } | null>(null);
  /** The year the conductor calls. */
  /** How the traffic of this date goes. */
  private readonly plan = computed(() => dayPlan(this.season.day()));
  protected readonly year = computed(() => this.season.festive()?.year);
  /** Something in the scene speaks of the election. */
  protected readonly votes = computed(() => !!this.season.hero() && this.season.sceneReady() && this.season.day() <= LAST_CAMPAIGN_DAY);
  private readonly voteCard = viewChild(ElectionCardComponent);
  private readonly vote = viewChild<ElementRef<HTMLElement>>('vote');

  private readonly still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  private readonly chimes = new Chimes();
  private readonly water = new WaterSound();
  private stage: Stage | null = null;
  private box = { w: 0, h: 0 };
  private raf = 0;
  private onScreen = true;
  private tuneTimers: ReturnType<typeof setTimeout>[] = [];
  private cursor = '';
  private lastDay = '';
  private field: FestiveMood | null = null;
  private fieldDay = '';
  /** The day that is running: how far it has come, 0 to 1, and when it last moved. */
  private day: { hourAt: (t: number) => number; t: number; last: number } | null = null;
  /** The next of the four lights, for someone who asked for less motion. -1 is the real hour. */
  private light = -1;
  private lightsLeft = 0;
  /** Somebody has rushed the clock: when it began, and the last number that was counted. */
  private rush: { from?: number; count: number } | null = null;
  private toldFor?: ReturnType<typeof setTimeout>;

  constructor() {
    const destroy = inject(DestroyRef);
    destroy.onDestroy(() => {
      cancelAnimationFrame(this.raf);
      this.stopTune();
      this.setCursor('');
      this.water.destroy();
      this.chimes.destroy();
      this.stage?.destroy();
      this.season.sceneReady.set(false);
      this.season.fieldMood.set(null);
      this.endDay();
      this.endRush();
    });

    effect(() => {
      const day = this.season.day(), dark = this.theme.isDarkTheme(), hero = this.season.hero();
      untracked(() => this.dress(day, dark, !!hero));
    });
    effect(() => {
      const day = this.season.day();
      this.field = fieldMoodFor(day, () => this.left());
      if (isMidnight(this.fieldDay, day)) this.field?.celebrate();
      this.fieldDay = day;
      this.season.fieldMood.set(this.field);
    });
    effect(() => { this.chimes.muted = this.water.muted = this.season.muted(); });
    this.onRequest(this.season.horns, () => this.chimes.horn());
    this.onRequest(this.season.plays, () => this.play());
    this.onRequest(this.season.days, () => void this.runDay());
    this.onRequest(this.season.tunes, () => this.tuneTimers.length ? this.stopTune() : this.playTune());
  }

  ngAfterViewInit(): void {
    if (savesData()) { this.season.sceneComing.set(false); return; }
    this.zone.runOutsideAngular(() => {
      try {
        this.stage = new Stage(this.canvas().nativeElement, this.still);
      } catch {
        this.season.sceneComing.set(false); // No WebGL2: the page keeps its everyday hero.
        return;
      }
      this.stage.onTalk = (who, what) => {
        if (what === 'greet') this.firstTo = who;
        const [greet, answer] = exchange(this.firstTo, this.met, hourOf(this.season.wallClock()));
        if (what === 'greet') this.heardIt = this.overhear(greet);
        else if (what === 'answer') { if (this.heardIt) this.overhear(answer); this.met++; } // nobody answers a question that was not to be seen
        else this.overhear(saying(what, this.said++));
      };
      this.stage.onRing = (bell, velocity) => { if (this.chimes.audio && !this.season.muted() && !this.season.heard()) this.season.heard.set(true); this.chimes.ring(bell, velocity); };
      // Fish leap whether or not anyone is playing. They are only heard while the water is.
      this.stage.onSound = (what, across, near) => { if (what !== 'fish' || this.water.awake) this.water.play(what, across, near); };
      this.tellTime();
      this.destroyed(everyMinute(() => { this.tellTime(); this.draw(); }));
      this.listen();
      this.dress(this.season.day(), this.theme.isDarkTheme(), !!this.season.hero());
    });
  }

  private onRequest(source: () => number, run: () => void): void {
    let seen = source();
    effect(() => {
      const n = source();
      if (n !== seen) { seen = n; untracked(run); }
    });
  }

  // ─── Scene ───

  private dress(day: string, dark: boolean, home: boolean): void {
    const { stage } = this, scenery = sceneryOf(day);
    if (!stage) return;
    const midnight = isMidnight(this.lastDay, day);
    if (day !== this.lastDay || !home) this.endRush();
    this.lastDay = day;
    stage.setMood({ ...scenery, dark });
    stage.date = Date.parse(day) / 86_400_000;
    this.measure();
    if (!home) { this.season.sceneReady.set(false); this.endDay(); this.water.hush(.6); }
    this.draw();
    // The hero fades up on load. Measure again once it has settled.
    const hero = this.season.hero();
    if (hero) void Promise.allSettled([hero.text, hero.slot].map(el => Promise.all((el.closest('.hero-col') ?? el).getAnimations().map(a => a.finished)))).then(() => { this.measure(); this.draw(); });
    stage.ready().then(() => {
      if (stage !== this.stage) return;
      this.draw();
      if (midnight) { stage.fireworks(18); this.playTune(); }
      else if (home && this.season.festive()?.chapter === 'newYear') stage.fireworks(5);
      if (home) this.teach();
      return stage.extras().then(() => { if (stage === this.stage) this.draw(); });
    }).catch(() => { if (stage === this.stage && !this.season.sceneReady()) this.season.sceneComing.set(false); }); // a missing file leaves the everyday hero in place
  }

  /** The lagoon keeps the visitor's own hour. */
  private tellTime(): void {
    const { stage } = this;
    if (!stage || this.day || this.lightsLeft) return;
    this.setHour(hourOf(this.season.wallClock()));
  }

  private setHour(hour: number): void {
    const stage = this.stage as Stage;
    stage.setHour(hour, moonTurn(this.season.wallClock()), this.plan());
    if (stage.bright !== this.season.sceneBright()) this.season.sceneBright.set(stage.bright);
  }

  private measure(): void {
    const { stage } = this, nav = document.querySelector('app-header .nav-pill'), shell = this.shell;
    if (!stage || !nav || !shell) return;
    const z = uiScale(), origin = shell.getBoundingClientRect(), hero = this.season.hero();
    const local = (el: Element) => {
      const r = el.getBoundingClientRect();
      return { x: (r.left - origin.left) / z, y: (r.top - origin.top) / z, w: r.width / z, h: r.height / z };
    };
    const n = nav.getBoundingClientRect(), bottom = n.bottom / z; // the pill is fixed, so this is its place at scroll 0
    const layout: StageLayout = {
      w: origin.width / z, h: Math.ceil(bottom + 190), dpr: Math.min(devicePixelRatio * z || 1, 2),
      nav: { left: (n.left - origin.left) / z, right: (n.right - origin.left) / z, bottom },
      bell: innerHeight / z < 500 ? 40 : 62, // a phone on its side has no height to spare
      slot: null, text: null, page: pageColour()
    };
    if (hero) {
      const poster = getComputedStyle(hero.text).display === 'contents'; // portrait phone, see home.component.css
      const slot = local(hero.slot), text = local(poster ? hero.head : hero.text), end = local(poster ? hero.foot : hero.section);
      layout.h = Math.ceil(end.y + end.h + (poster ? 44 : 60));
      layout.slot = slot;
      const caption = document.querySelector('app-season-caption');
      layout.covers = () => [...boxed(hero.text), hero.foot, ...Array.from(document.querySelectorAll('.whatsapp-float')), ...(caption ? [caption, ...Array.from(caption.children)] : [])].map(local).filter(b => b.w > 0 && b.h > 0)
        .concat({ x: 0, y: (innerHeight - shell.getBoundingClientRect().top) / z, w: layout.w, h: 1e5 }); // and nothing below the fold
      layout.text = { left: text.x, right: text.x + text.w, top: text.y, bottom: text.y + text.h };
    }
    this.box = { w: layout.w, h: layout.h };
    this.canvas().nativeElement.style.height = `${layout.h}px`;
    stage.setLayout(layout);
  }

  /** Milliseconds to midnight in Lagos at the turn of the year. */
  private left(): number { return newYearAt(this.season.festive()?.year ?? 0) - this.season.nowMs(); }

  /** The real countdown, or the joke that somebody has set off. */
  private moveClock(stage: Stage, now: number): void {
    const left = this.left(), rush = this.rush;
    if (!rush) { stage.setClock(countdown(left)); return; }
    const shown = canRush(left) ? rushAt(left, now - (rush.from ??= now)) : null;
    if (shown?.act === 'count' && shown.left !== rush.count) stage.ringBell(9 - shown.left / 1000, .7); // a higher bell for each
    if (shown?.act !== 'count' && rush.count) { stage.shake(); this.tellTooSoon(); }
    rush.count = shown?.act === 'count' ? shown.left : 0;
    stage.setClock(countdown(shown?.left ?? left), !!shown && shown.act !== 'count');
    if (!shown) this.rush = null;
  }

  private tellTooSoon(): void {
    clearTimeout(this.toldFor);
    this.season.tooSoon.set(true);
    this.toldFor = setTimeout(() => this.season.tooSoon.set(false), 7000);
  }

  private endRush(): void {
    this.rush = null;
    clearTimeout(this.toldFor);
    this.season.tooSoon.set(false);
  }

  private readonly loop = (now: number): void => {
    this.raf = 0;
    const { stage } = this;
    if (!stage) return;
    this.moveDay(now);
    if (this.season.festive()?.chapter === 'eve') this.moveClock(stage, now);
    if (this.water.awake && !this.season.heard()) this.season.heard.set(true);
    const complete = stage.frame(now);
    if (complete && this.season.hero() && !this.season.sceneReady()) this.season.sceneReady.set(true);
    const d = stage.danfo();
    const call = !!d?.parked && now % 15000 < 5000; // a conductor calls, then waits
    if (call !== this.calling()) this.calling.set(call);
    if (d && call) this.bubble().nativeElement.style.transform = `translate(${Math.max(8, Math.min(this.box.w - 290, d.x - d.w * .1))}px, ${d.y - 34}px)`;
    if (this.water.rotor(stage.rotor()) && !this.season.heard()) this.season.heard.set(true);
    const greets = now < this.greetUntil, who = this.speaker(), crew = greets ? who === 'horn' ? stage.tooting() : who === 'pilot' ? stage.pilot() : stage.crew() : null;
    const says = crew ? this.called : '';
    if (says !== this.greeting()) this.greeting.set(says);
    if (crew) this.hello().nativeElement.style.transform = `translate(${Math.max(8, Math.min(this.box.w - this.called.length * 9 - 26, crew.x - 12 - this.shift))}px, ${crew.y - (this.farOff() ? 24 : 34)}px)`;
    if (!this.still || greets) this.draw();
  };

  private draw(): void {
    if (!this.raf && this.onScreen && !document.hidden) this.raf = requestAnimationFrame(this.loop);
  }

  // ─── Input ───

  private listen(): void {
    const abort = new AbortController(), on = { signal: abort.signal, passive: true } as const, canvas = this.canvas().nativeElement;
    const at = (e: PointerEvent | MouseEvent) => {
      const r = canvas.getBoundingClientRect();
      return { x: (e.clientX - r.left) / r.width * this.box.w, y: (e.clientY - r.top) / r.height * this.box.h };
    };
    const free = (e: Event) => !(e.target instanceof Element && e.target.closest(CONTROLS));

    addEventListener('pointermove', e => {
      const card = this.voteCard();
      if (card?.contains(e.target)) return;
      const { x, y } = at(e), stage = this.stage as Stage;
      stage.pointer(x, y, y < this.box.h);
      const road = free(e) && !!this.season.hero() && this.clearRoad(stage, x, y), under = road ? stage.carAt(x, y, 0) : null; // a car under a flag is still a car
      const news = free(e) && !!this.season.hero() && !under && !!stage.campaignAt(x, y);
      if (e.pointerType === 'mouse') card?.over(news ? () => this.inWindow(stage.campaignAt(x, y)) : null);
      const hot = free(e) && (stage.bellAt(x, y) >= 0 || !!this.season.hero() && (stage.overDanfo(x, y) || news || stage.buoyAt(x, y) >= 0 || stage.birdAt(x, y) || stage.overPiece(x, y) || !!stage.boatAt(x, y))), above = free(e) && !!this.season.hero() && !hot && stage.pilotAt(x, y);
      const car = under ?? (road && !hot ? stage.carAt(x, y, 4) : null);
      if (e.pointerType === 'mouse') { if (above && !car) this.wave(false); else this.passBy(car, x); }
      this.setCursor(hot || car || above ? 'pointer' : '');
    }, on);
    document.addEventListener('pointerleave', () => { this.stage?.pointer(-1e4, -1e4, false); this.voteCard()?.over(null); }, on);
    // Browsers only allow sound after a press, so any press on the page prepares it.
    let touch = false;
    addEventListener('pointerdown', e => { touch = e.pointerType !== 'mouse'; this.unlock(); }, on);
    addEventListener('pointerup', () => this.unlock(), on); // for a finger, this is the press that counts
    addEventListener('keydown', () => this.unlock(), on);
    addEventListener('click', e => {
      if (!free(e) || this.voteCard()?.contains(e.target)) return;
      const { x, y } = at(e), stage = this.stage as Stage, bell = stage.bellAt(x, y);
      if (bell >= 0) { stage.ringBell(bell); this.touched('bell'); }
      else if (!this.season.hero()) return;
      else if (stage.overDanfo(x, y)) { stage.honk(); this.chimes.horn(); this.touched('danfo'); }
      else if (stage.pilotAt(x, y, touch ? 18 : 6)) { this.wave(true); this.learnt(); this.touched('aircraft'); }
      else if (this.clearRoad(stage, x, y) && stage.carAt(x, y, touch ? 9 : 0)) { this.toot(stage.carAt(x, y, touch ? 9 : 0) as Passing, x); this.touched('car'); }
      else if (stage.campaignAt(x, y, touch ? 12 : 4)) {
        const buoy = stage.buoyAt(x, y);
        if (buoy >= 0) { this.water.wake(); stage.knockBuoy(buoy); }
        if (touch) this.voteCard()?.show(null, true);
      }
      else if (stage.buoyAt(x, y) >= 0) { this.water.wake(); stage.knockBuoy(stage.buoyAt(x, y)); this.touched('buoy'); } // a plain one, after the campaign
      else if (stage.birdAt(x, y, touch ? 36 : 24)) { this.water.wake(); stage.startle(x, y); this.learnt(); this.touched('bird'); }
      else if (stage.overPiece(x, y)) this.play();
      else if (stage.boatAt(x, y, touch ? 14 : 6)) {
        const crew = stage.boatAt(x, y, touch ? 14 : 6) as Crew;
        this.water.wake(); stage.hail(crew); this.touched(crew === 'canoe' ? 'canoe' : 'boat'); this.speaker.set('boat'); this.shift = 0; this.overheard = false; this.called = crew === 'canoe' ? GREETING.canoe : stage.homeward ? GOING_HOME : stage.haul === 'none' ? NO_FISH : stage.haul ? GREETING.fishers : GOING_OUT; this.greetUntil = performance.now() + 2400; this.learnt();
      }
      else if (stage.carAt(x, y)) { this.toot(stage.carAt(x, y) as Passing, x); this.touched('car'); }
      else if (stage.splash(x, y)) { this.water.wake(); this.learnt(); this.touched('water'); }
      else if (touch && stage.carAt(x, y, 16)) { this.toot(stage.carAt(x, y, 16) as Passing, x); this.touched('car'); } // on a phone a car is smaller than a finger
      this.draw();
    }, on);
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.water.hush(.3); this.draw(); }, on);

    const seen = new IntersectionObserver(([entry]) => { this.onScreen = entry.isIntersecting; if (!this.onScreen) this.water.hush(1.5); this.draw(); });
    seen.observe(canvas);
    let frame = 0;
    const resized = new ResizeObserver(() => { cancelAnimationFrame(frame); frame = requestAnimationFrame(() => { this.measure(); this.draw(); }); });
    if (this.shell) resized.observe(this.shell);
    this.destroyed(() => { abort.abort(); seen.disconnect(); resized.disconnect(); cancelAnimationFrame(frame); });
  }

  private touched(what: string): void { this.analytics.trackOnce('lagoon_touch', what); }

  /** Nothing that floats or flies is in front of the road here. */
  private clearRoad(stage: Stage, x: number, y: number): boolean { return stage.buoyAt(x, y) < 0 && !stage.birdAt(x, y) && !stage.boatAt(x, y); }

  /** A mouse on a vehicle: its driver sounds the horn, once each time it is met. */
  private passBy(car: Passing | null, x: number): void {
    const which = car ? `${car.seed}:${car.id}` : '';
    if (which === this.passed || which && performance.now() - this.hornAt < 420) return;
    this.passed = which;
    if (car) this.toot(car, x);
  }

  /** Two people on the water talk to each other. It is only shown where it covers nothing, and never over an answer to the visitor. */
  private overhear(words: string): boolean {
    const { stage } = this, now = performance.now(), crew = stage?.crew(), wide = words.length * 9 + 26;
    if (!stage || !crew || now < this.greetUntil && !this.overheard) return false;
    const shift = [0, wide - 24, -28, -60].find(s => crew.x - 12 - s > 4 && crew.x - 12 - s + wide < this.box.w - 4 && stage.clearOf(crew.x - 12 - s, crew.y - 36, wide, 34));
    if (shift === undefined) return false;
    this.shift = shift; this.called = words; this.speaker.set('boat'); this.overheard = true; this.greetUntil = now + 2200;
    return true;
  }

  /** A mouse on the helicopter, once each time they meet, or a tap: the pilot flashes the light and answers, and from then on the blades can be heard. */
  private wave(asked: boolean): void {
    const { stage } = this, at = stage?.pilot();
    if (!stage || !at || !asked && this.passed === 'pilot') return;
    this.passed = 'pilot';
    // Beside the countdown if there is room, and never over the words if that can be helped.
    const wide = PILOT.length * 7 + 14, fits = [0, wide - 24, wide / 2].filter(s => at.x - 12 - s > 8 && at.x - 12 - s + wide < this.box.w - 8 && stage.clearOf(at.x - 12 - s, at.y - 24, wide, 22));
    this.shift = fits.find(s => [0, .5, 1].every(k => !stage.hidden(at.x - 12 - s + wide * k, at.y - 14))) ?? fits[0] ?? 0;
    stage.wink();
    this.water.board();
    this.called = PILOT; this.speaker.set('pilot'); this.overheard = false; this.greetUntil = performance.now() + 2600;
    this.draw();
  }

  private toot(car: Passing, x: number): void {
    const now = this.hornAt = performance.now();
    this.stage?.toot(car);
    this.chimes.toot(VEHICLES[car.vehicle].horn, x / this.box.w);
    if (this.chimes.audio?.state === 'running' && !this.season.muted()) this.season.heard.set(true); // and the button that mutes it says so
    this.called = hornOf(car); this.shift = 0; this.overheard = false; this.speaker.set('horn'); this.greetUntil = now + 1300;
    this.draw();
  }

  private readonly destroyRef = inject(DestroyRef);
  private destroyed(run: () => void): void { this.destroyRef.onDestroy(run); }

  private unlock(): void { this.chimes.unlock(); this.water.use(this.chimes.audio); }

  private setCursor(value: string): void {
    if (value !== this.cursor) document.documentElement.style.cursor = this.cursor = value;
  }

  /** Once a visit, on a touch screen, a moment after the scene has settled. */
  private teach(): void {
    if (this.taught || this.still || !matchMedia('(pointer: coarse)').matches) return;
    this.taught = true;
    const show = setTimeout(() => {
      const { stage } = this;
      if (!stage || this.wet || !this.season.hero()) return;
      this.hint.set(stage.waterAt());
      hide = setTimeout(() => this.hint.set(null), 7000);
    }, 3200);
    let hide: ReturnType<typeof setTimeout> | undefined;
    this.destroyed(() => { clearTimeout(show); clearTimeout(hide); });
  }

  private taught = false;
  private wet = false;
  private learnt(): void { this.wet = true; if (this.hint()) this.zone.run(() => this.hint.set(null)); }

  // ─── The election ───

  private inWindow(box: Box | null): Anchor | null {
    if (!box) return null;
    const r = this.canvas().nativeElement.getBoundingClientRect(), k = r.width / this.box.w;
    return { left: r.left + box.x * k, top: r.top + box.y * k, width: box.w * k, height: box.h * k };
  }

  /** The button has no picture of its own: it stands round a buoy or a flag. */
  protected standOnVote(): void {
    const box = this.stage?.campaignBox(), el = this.vote()?.nativeElement;
    if (!box || !el) return;
    Object.assign(el.style, { left: `${box.x}px`, top: `${box.y}px`, width: `${box.w}px`, height: `${box.h}px` });
    el.scrollIntoView({ block: 'nearest' });
  }

  protected openVote(): void { this.voteCard()?.show(this.inWindow(this.stage?.campaignBox() ?? null)); }

  protected cheer(): void {
    const { stage } = this;
    if (stage) this.zone.runOutsideAngular(() => [0, 4, 7, 12].forEach((bell, i) => setTimeout(() => stage.ringBell(bell, .5), 120 + i * 90)));
    this.draw();
  }

  // ─── A day in twelve seconds ───

  private async runDay(): Promise<void> {
    const { stage, season } = this;
    if (!stage || !season.sceneReady()) return;
    if (season.dayRunning()) { this.endDay(); return; }
    const hero = season.hero();
    // On a phone the button lies below the water. Bring back as much of the scene as fits above it.
    if (hero && hero.slot.getBoundingClientRect().top < 0) hero.foot.scrollIntoView({ block: 'end', behavior: this.still ? 'auto' : 'smooth' });
    season.dayRunning.set(true);
    season.dayLabel.set('Loading…');
    try { await stage.everyHour(); } catch {
      if (stage === this.stage && season.dayRunning()) { season.dayRunning.set(false); season.dayLabel.set('Try again'); }
      return;
    }
    if (stage !== this.stage || !season.dayRunning()) return; // left, or stopped while loading
    if (this.still) { this.nextLight(); return; }
    this.day = { hourAt: dayFrom(hourOf(season.wallClock())), t: 0, last: 0 };
    this.draw();
  }

  private moveDay(now: number): void {
    const { day, season } = this;
    if (!day) return;
    // Counted in frames that were drawn, so it waits while the scene is out of sight.
    day.t += day.last ? Math.min(.1, (now - day.last) / 1000) / DAY_RUN : 0;
    day.last = now;
    if (day.t >= 1) { this.endDay(); return; }
    const hour = day.hourAt(day.t), label = clockOf(hour);
    this.setHour(hour);
    if (label !== season.dayLabel()) season.dayLabel.set(label);
  }

  /** One light for each press, and after the fourth the real hour again. */
  private nextLight(): void {
    const { season } = this;
    season.dayRunning.set(false);
    if (this.lightsLeft === 1) { this.endDay(); this.draw(); return; }
    if (!this.lightsLeft) {
      const now = hourOf(season.wallClock());
      this.light = Math.max(0, LIGHTS.findIndex(([h]) => h > now + .75));
      this.lightsLeft = LIGHTS.length + 1;
    } else this.light = (this.light + 1) % LIGHTS.length;
    this.lightsLeft--;
    this.setHour(LIGHTS[this.light][0]);
    season.dayLabel.set(this.lightsLeft === 1 ? 'Back to now' : `See ${LIGHTS[(this.light + 1) % LIGHTS.length][1]}`);
    this.draw();
  }

  private endDay(): void {
    this.day = null;
    this.lightsLeft = 0;
    this.season.dayRunning.set(false);
    this.season.dayLabel.set(RUN_THE_DAY);
    this.tellTime();
  }

  // ─── Play ───

  private play(): void {
    this.field?.celebrate();
    const { stage } = this;
    if (!stage) return;
    const { piece } = sceneryOf(this.season.day());
    if (piece === 'clock') {
      if (this.rush) return; // it is on its way already
      if (!this.still && canRush(this.left())) this.rush = { count: 0 };
      else { stage.shake(); this.tellTooSoon(); }
    } else if (piece === 'year') stage.fireworks(5);
    else stage.shake();
    // A handful of bells answer.
    this.zone.runOutsideAngular(() => [0, 4, 7, 9, 12].forEach((bell, i) => setTimeout(() => stage.ringBell(bell, .55), i * 85)));
    this.draw();
  }

  private playTune(): void {
    const { stage } = this;
    if (!stage) return;
    const newYear = trimsFor(this.season.day())?.sparks !== 'stars', notes: readonly Note[] = newYear ? AULD_LANG_SYNE : JINGLE_BELLS, beat = newYear ? 440 : 270;
    this.season.tunePlaying.set(true);
    this.zone.runOutsideAngular(() => {
      let at = 60;
      for (const [bell, beats] of notes) {
        this.tuneTimers.push(setTimeout(() => { stage.ringBell(bell, .9); this.draw(); }, at));
        at += beats * beat;
      }
      this.tuneTimers.push(setTimeout(() => this.stopTune(), at));
    });
  }

  private stopTune(): void {
    this.tuneTimers.forEach(clearTimeout);
    this.tuneTimers = [];
    this.season.tunePlaying.set(false);
  }
}

/** The page background from the design token, as 0..1 components. */
function pageColour(): readonly [number, number, number] {
  const hex = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim().replace('#', '');
  const n = parseInt(hex.length === 3 ? hex.replace(/./g, '$&$&') : hex.slice(0, 6), 16);
  return Number.isNaN(n) ? [.035, .055, .11] : [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
}

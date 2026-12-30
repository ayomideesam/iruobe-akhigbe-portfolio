import {
  AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, NgZone, computed, effect, inject, signal, untracked, viewChild
} from '@angular/core';
import { NEW_YEAR, RUN_THE_DAY, SeasonService } from '../core/services/season.service';
import { ThemeService } from '../core/services/theme.service';
import { uiScale } from '../core/utils/ui-scale';
import { AULD_LANG_SYNE, Chimes, JINGLE_BELLS, Note } from './engine/chimes';
import { FestiveMood, fieldMoodFor } from './field-moods';
import { everyMinute, hourOf } from './home-night';
import { LAST_CAMPAIGN_DAY } from './engine/buoys';
import { DAY_RUN, LIGHTS, clockOf, dayFrom } from './engine/hours';
import { Box, Stage, StageLayout, StageMood } from './engine/stage';
import { Anchor, ElectionCardComponent } from './election-card.component';

const MOODS: Record<string, Omit<StageMood, 'dark' | 'campaign'>> = {
  '2026-12-29': { piece: 'tree', office: false, danfo: 'crossing', fireworksEvery: 0 },
  '2026-12-30': { piece: 'tree', office: false, danfo: 'parked', fireworksEvery: 0 },
  '2026-12-31': { piece: 'clock', office: false, danfo: 'none', fireworksEvery: 0 },
  '2027-01-01': { piece: 'year', office: false, danfo: 'none', fireworksEvery: 1.7 },
  '2027-01-02': { piece: 'year', office: false, danfo: 'none', fireworksEvery: 5 },
  '2027-01-03': { piece: 'year', office: false, danfo: 'none', fireworksEvery: 9 },
  '2027-01-04': { piece: 'mug', office: true, danfo: 'none', fireworksEvery: 0 }
};

/** From 5 January: the lagoon by itself. */
const LAGOON: Omit<StageMood, 'dark' | 'campaign'> = { piece: 'none', office: false, danfo: 'none', fireworksEvery: 0 };

/** Anything the visitor may be trying to use. The scene never steals its clicks. */
const CONTROLS = 'a, button, input, textarea, select, label, summary, [role="button"], [tabindex="0"], .nav-pill';

/** Time left until midnight in Lagos, as HHMMSS. */
export function countdown(now: number): string {
  const s = Math.max(0, Math.ceil((NEW_YEAR - now) / 1000));
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map(n => String(n).padStart(2, '0')).join('');
}

/**
 * Hosts the festive scene. Standalone in an NgModule app because `@defer` only accepts standalone
 * dependencies, and deferring it is what keeps the season out of everyone's initial bundle.
 */
@Component({
  selector: 'app-season-stage',
  standalone: true,
  imports: [ElectionCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.bells-only]': '!season.hero()', '[class.away]': 'season.lagoon() && !season.hero()' },
  template: `
    <canvas #canvas aria-hidden="true"></canvas>
    <span #bubble class="bubble" aria-hidden="true" [class.show]="calling()">2027! 2027! Enter with your change!</span>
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
    .vote { position: absolute; left: 0; top: 0; width: 44px; height: 44px; padding: 0; border: 0; border-radius: 12px; background: none; }
    .vote:focus-visible { outline: 3px solid #ffd23f; outline-offset: 4px; }
  `
})
export class SeasonStageComponent implements AfterViewInit {
  protected readonly season = inject(SeasonService);
  private readonly theme = inject(ThemeService);
  private readonly zone = inject(NgZone);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** The page itself. The direct parent is a `display: contents` wrapper, which has no box to measure. */
  private get shell(): HTMLElement | null { return this.host.closest<HTMLElement>('.app-shell'); }
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly bubble = viewChild.required<ElementRef<HTMLElement>>('bubble');
  protected readonly calling = signal(false);
  /** Something in the scene speaks of the election. */
  protected readonly votes = computed(() => !!this.season.hero() && this.season.sceneReady() && this.season.day() <= LAST_CAMPAIGN_DAY);
  private readonly voteCard = viewChild(ElectionCardComponent);
  private readonly vote = viewChild<ElementRef<HTMLElement>>('vote');

  private readonly still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  private readonly chimes = new Chimes();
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

  constructor() {
    const destroy = inject(DestroyRef);
    destroy.onDestroy(() => {
      cancelAnimationFrame(this.raf);
      this.stopTune();
      this.setCursor('');
      this.chimes.destroy();
      this.stage?.destroy();
      this.season.sceneReady.set(false);
      this.season.fieldMood.set(null);
      this.endDay();
    });

    effect(() => {
      const day = this.season.day(), dark = this.theme.isDarkTheme(), hero = this.season.hero();
      untracked(() => this.dress(day, dark, !!hero));
    });
    effect(() => {
      const day = this.season.day();
      this.field = fieldMoodFor(day, () => NEW_YEAR - this.season.nowMs());
      if (this.fieldDay === '2026-12-31' && day === '2027-01-01') this.field?.celebrate();
      this.fieldDay = day;
      this.season.fieldMood.set(this.field);
    });
    effect(() => { this.chimes.muted = this.season.muted(); });
    this.onRequest(this.season.horns, () => this.chimes.horn());
    this.onRequest(this.season.plays, () => this.play());
    this.onRequest(this.season.days, () => void this.runDay());
    this.onRequest(this.season.tunes, () => this.tuneTimers.length ? this.stopTune() : this.playTune());
  }

  ngAfterViewInit(): void {
    // The scene costs about 700 KB. Someone who asked their browser to save data keeps the everyday hero.
    if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
    this.zone.runOutsideAngular(() => {
      try {
        this.stage = new Stage(this.canvas().nativeElement, 'assets/season/', this.still);
      } catch {
        return; // No WebGL2: the page keeps its everyday hero.
      }
      this.stage.onRing = (bell, velocity) => this.chimes.ring(bell, velocity);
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
    const { stage } = this, mood = MOODS[day] ?? (this.season.lagoon() ? LAGOON : undefined);
    if (!stage || !mood) return;
    const midnight = this.lastDay === '2026-12-31' && day === '2027-01-01';
    this.lastDay = day;
    stage.setMood({ ...mood, dark, campaign: day <= LAST_CAMPAIGN_DAY });
    this.measure();
    if (!home) { this.season.sceneReady.set(false); this.endDay(); }
    this.draw();
    // The hero fades up on load. Measure again once it has settled.
    const hero = this.season.hero();
    if (hero) void Promise.allSettled([hero.text, hero.slot].map(el => Promise.all((el.closest('.hero-col') ?? el).getAnimations().map(a => a.finished)))).then(() => { this.measure(); this.draw(); });
    stage.ready().then(() => {
      if (stage !== this.stage) return;
      this.draw();
      if (midnight) { stage.fireworks(18); this.playTune(); }
      else if (home && day === '2027-01-01') stage.fireworks(5);
      return stage.extras().then(() => { if (stage === this.stage) this.draw(); });
    }).catch(() => undefined); // A missing file leaves the everyday hero in place.
  }

  /** The lagoon keeps the visitor's own hour. */
  private tellTime(): void {
    const { stage } = this;
    if (!stage || this.day || this.lightsLeft) return;
    this.setHour(hourOf(this.season.wallClock()));
  }

  private setHour(hour: number): void {
    const stage = this.stage as Stage;
    stage.setHour(hour);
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
      layout.covers = () => [hero.text, hero.foot, ...Array.from(document.querySelectorAll('.whatsapp-float')), ...(caption ? [caption, ...Array.from(caption.children)] : [])].map(local).filter(b => b.w > 0 && b.h > 0)
        .concat({ x: 0, y: (innerHeight - shell.getBoundingClientRect().top) / z, w: layout.w, h: 1e5 }); // and nothing below the fold
      layout.text = { left: text.x, right: text.x + text.w, top: text.y, bottom: text.y + text.h };
    }
    this.box = { w: layout.w, h: layout.h };
    this.canvas().nativeElement.style.height = `${layout.h}px`;
    stage.setLayout(layout);
  }

  private readonly loop = (now: number): void => {
    this.raf = 0;
    const { stage } = this;
    if (!stage) return;
    this.moveDay(now);
    if (this.season.day() === '2026-12-31') stage.setClock(countdown(this.season.nowMs()));
    const complete = stage.frame(now);
    if (complete && this.season.hero() && !this.season.sceneReady()) this.season.sceneReady.set(true);
    const d = stage.danfo();
    const call = !!d?.parked && now % 15000 < 5000; // a conductor calls, then waits
    if (call !== this.calling()) this.calling.set(call);
    if (d && call) this.bubble().nativeElement.style.transform = `translate(${Math.max(8, Math.min(this.box.w - 290, d.x - d.w * .1))}px, ${d.y - 34}px)`;
    if (!this.still) this.draw();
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
      const news = free(e) && !!this.season.hero() && !!stage.campaignAt(x, y);
      if (e.pointerType === 'mouse') card?.over(news ? () => this.inWindow(stage.campaignAt(x, y)) : null);
      const hot = free(e) && (stage.bellAt(x, y) >= 0 || !!this.season.hero() && (stage.overDanfo(x, y) || news || stage.overPiece(x, y)));
      this.setCursor(hot ? 'pointer' : '');
    }, on);
    document.addEventListener('pointerleave', () => { this.stage?.pointer(-1e4, -1e4, false); this.voteCard()?.over(null); }, on);
    // Browsers only allow sound after a press, so any press on the page prepares it.
    let touch = false;
    addEventListener('pointerdown', e => { touch = e.pointerType !== 'mouse'; this.chimes.unlock(); }, on);
    addEventListener('keydown', () => this.chimes.unlock(), on);
    addEventListener('click', e => {
      if (!free(e) || this.voteCard()?.contains(e.target)) return;
      const { x, y } = at(e), stage = this.stage as Stage, bell = stage.bellAt(x, y);
      if (bell >= 0) stage.ringBell(bell);
      else if (!this.season.hero()) return;
      else if (stage.overDanfo(x, y)) { stage.honk(); this.chimes.horn(); }
      else if (stage.campaignAt(x, y, touch ? 12 : 4)) {
        const buoy = stage.buoyAt(x, y);
        if (buoy >= 0) stage.knockBuoy(buoy);
        if (touch) this.voteCard()?.show(null, true);
      }
      else if (stage.overPiece(x, y)) this.play();
      else stage.splash(x, y);
      this.draw();
    }, on);
    document.addEventListener('visibilitychange', () => this.draw(), on);

    const seen = new IntersectionObserver(([entry]) => { this.onScreen = entry.isIntersecting; this.draw(); });
    seen.observe(canvas);
    let frame = 0;
    const resized = new ResizeObserver(() => { cancelAnimationFrame(frame); frame = requestAnimationFrame(() => { this.measure(); this.draw(); }); });
    if (this.shell) resized.observe(this.shell);
    this.destroyed(() => { abort.abort(); seen.disconnect(); resized.disconnect(); cancelAnimationFrame(frame); });
  }

  private readonly destroyRef = inject(DestroyRef);
  private destroyed(run: () => void): void { this.destroyRef.onDestroy(run); }

  private setCursor(value: string): void {
    if (value !== this.cursor) document.documentElement.style.cursor = this.cursor = value;
  }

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
    if (MOODS[this.season.day()]?.piece === 'year') stage.fireworks(5);
    else stage.shake();
    // A handful of bells answer.
    this.zone.runOutsideAngular(() => [0, 4, 7, 9, 12].forEach((bell, i) => setTimeout(() => stage.ringBell(bell, .55), i * 85)));
    this.draw();
  }

  private playTune(): void {
    const { stage } = this;
    if (!stage) return;
    const newYear = this.season.day() >= '2026-12-31', notes: readonly Note[] = newYear ? AULD_LANG_SYNE : JINGLE_BELLS, beat = newYear ? 440 : 270;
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

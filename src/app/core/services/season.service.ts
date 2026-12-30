import type { FieldMood } from '../ambient/letter-field';
import { DestroyRef, Injectable, NgZone, computed, inject, signal } from '@angular/core';
import { hourAt, hourOf } from '../../season/engine/hours';

/** What the festive scene shows. `off` means the site is its ordinary self. */
export type SeasonPhase = 'off' | 'freeze' | 'countdown' | 'newYear' | 'weekend' | 'workResumes';

export interface SeasonCopy {
  title: string;
  note: string;
  /** Label of the button that plays with the sculpture. */
  action: string;
}

/** The home page lends the scene its hero: the section, the centrepiece slot and the text to stay clear of. */
export interface SeasonHero {
  section: HTMLElement;
  slot: HTMLElement;
  /** The whole text column. On portrait phones it has no box: its parts join the scene's own layout. */
  text: HTMLElement;
  /** The words that stand in the sky on portrait phones. */
  head: HTMLElement;
  /** On portrait phones the water ends after this. */
  foot: HTMLElement;
}

export const RUN_THE_DAY = 'Run the day';

const MUTE_KEY = 'iru-season-muted';

/** First and last festive day in Lagos. From 5 January only the lagoon is left: no tree, no bells, nothing on the other pages. */
export const SEASON_START = '2026-12-29';
export const SEASON_LAST = '2027-01-04';

/** Midnight in Lagos. Nigeria is UTC+1 all year, with no daylight saving. */
export const NEW_YEAR = Date.UTC(2026, 11, 31, 23, 0, 0);

const lagosDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Africa/Lagos', year: 'numeric', month: '2-digit', day: '2-digit'
});

/** The calendar day in Lagos, as YYYY-MM-DD. */
export function lagosDay(ms: number): string {
  return lagosDate.format(ms);
}

export function phaseOf(day: string): SeasonPhase {
  if (day < SEASON_START || day > SEASON_LAST) return 'off';
  if (day <= '2026-12-30') return 'freeze';
  if (day === '2026-12-31') return 'countdown';
  if (day === '2027-01-01') return 'newYear';
  return day === SEASON_LAST ? 'workResumes' : 'weekend';
}

export const SEASON_COPY: Record<string, SeasonCopy> = {
  '2026-12-29': { title: 'Change freeze till January.', note: 'Only good vibes are being deployed.', action: 'Shake the tree' },
  '2026-12-30': { title: 'Last bus to 2027.', note: 'Hold your change. The conductor will not have any.', action: 'Shake the tree' },
  '2026-12-31': { title: 'Releasing 2027 tonight.', note: 'No rollback plan. We go live at midnight, Lagos time.', action: 'Rush the clock' },
  '2027-01-01': { title: 'Happy New Year.', note: '2027 is live in production.', action: 'More fireworks' },
  '2027-01-02': { title: '2027 is stable.', note: 'No incidents so far. Nobody touch anything.', action: 'More fireworks' },
  '2027-01-03': { title: 'Last free Sunday.', note: 'Iron the shirt. Charge the laptop.', action: 'More fireworks' },
  '2027-01-04': { title: 'Work resumes today.', note: 'Change freeze lifted. So is the traffic.', action: 'Refill the mug' }
};

/** Reads `?season=2027-01-01` or `?season=2026-12-31T23:59:40` as Lagos time. */
export function previewTime(search: string): number | null {
  const raw = new URLSearchParams(search).get('season');
  const match = raw?.match(/^(\d{4}-\d{2}-\d{2})(?:T(\d{2}:\d{2})(?::(\d{2}))?)?$/);
  if (!match) return null;
  const ms = Date.parse(`${match[1]}T${match[2] ?? '09:00'}:${match[3] ?? '00'}+01:00`);
  return Number.isNaN(ms) ? null : ms;
}

/**
 * The festive calendar. One clock signal; the day, the phase and the copy are all derived from it.
 * The scene itself lives in src/app/season and is loaded with @defer only while `active()` is true,
 * and after that for the lagoon on the Home page alone.
 */
@Injectable({ providedIn: 'root' })
export class SeasonService {
  /** Preview offset, so `?season=…` replays any moment of the season, even after it ends. */
  private readonly offset = (() => {
    const at = typeof window === 'undefined' ? null : previewTime(window.location.search);
    return at === null ? 0 : at - Date.now();
  })();

  private readonly clock = signal(this.nowMs());

  readonly day = computed(() => lagosDay(this.clock()));
  readonly phase = computed(() => phaseOf(this.day()));
  readonly active = computed(() => this.phase() !== 'off');
  /** The season is over and the Home page keeps its view of the water. */
  readonly lagoon = computed(() => this.day() > SEASON_LAST);
  readonly copy = computed<SeasonCopy | null>(() => SEASON_COPY[this.day()] ?? null);

  /** Set by the scene once it has drawn a frame. Until then the page keeps its normal hero. */
  readonly sceneReady = signal(false);
  /** The scene is on its way, so the hero dresses for it from its first frame. Turns false when it will not come after all. */
  readonly sceneComing = signal(false);
  /** Whether it is light out on the lagoon. The words of the hero stand on it, so their ink follows this and not the theme. */
  readonly sceneBright = signal(hourAt(hourOf(this.wallClock())).bright);
  /** Requests from the page to the scene. Each bump is one request. */
  readonly plays = signal(0);
  readonly tunes = signal(0);
  readonly horns = signal(0);
  readonly tunePlaying = signal(false);
  /** Asks for a whole day on the lagoon, or for the end of the one that is running. */
  readonly days = signal(0);
  /** What the button for it says: the hour, while a day runs. */
  readonly dayLabel = signal(RUN_THE_DAY);
  readonly dayRunning = signal(false);
  /** Asks for a full burst at this point of the window. */
  readonly bursts = signal<{ x: number; y: number } | null>(null);

  /** How the drifting letters and dots behave today. Set by the scene's lazy chunk. */
  readonly fieldMood = signal<FieldMood | null>(null);

  readonly hero = signal<SeasonHero | null>(null);

  private readonly mute = signal(readMute());
  readonly muted = this.mute.asReadonly();

  constructor() {
    if (!this.active() && !this.lagoon()) return;
    this.expectScene();
    // Outside the zone, so a tick never re-checks the page. The signal only moves when the day does.
    const id = inject(NgZone).runOutsideAngular(() => setInterval(() => {
      const now = this.nowMs();
      if (lagosDay(now) !== this.day()) this.clock.set(now);
    }, 250));
    inject(DestroyRef).onDestroy(() => clearInterval(id));
  }

  /** Dresses the page for the scene from the first frame, and fetches the small picture that stands in for it. */
  private expectScene(): void {
    if (typeof window === 'undefined' || !('WebGL2RenderingContext' in window) || savesData()) return;
    this.sceneComing.set(true);
    if (!/^\/(home)?$/.test(window.location.pathname)) return;
    const { from, to, mix } = hourAt(hourOf(this.wallClock()));
    // Only this one: fetching the scene's own pictures early as well did not bring the scene sooner on a phone (30 Dec 2026, six loads).
    document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'preload', as: 'image', href: soonUrl(mix > .5 ? to : from), fetchPriority: 'high' }));
  }

  toggleMute(): void {
    this.mute.update(m => !m);
    try { localStorage.setItem(MUTE_KEY, String(this.mute())); } catch { /* storage unavailable: lasts for this visit */ }
  }

  /** What the clocks and the sky go by: the visitor's real time, or the hour asked for in a preview such as `?season=2026-12-30T14:00`. */
  wallClock(): Date {
    return new Date(typeof window !== 'undefined' && /[?&]season=[\d-]+T/.test(window.location.search) ? this.nowMs() : Date.now());
  }

  /** Current time, shifted by the preview offset. */
  nowMs(): number {
    return Date.now() + this.offset;
  }
}

/** A few KB of the lagoon at one hour, shown from the first frame until the scene itself has arrived. */
export const soonUrl = (plate: string): string => `assets/season/soon-${plate}.webp`;

/** Someone who asked their browser to save data keeps the everyday hero. */
export const savesData = (): boolean => !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;

function readMute(): boolean {
  try { return localStorage.getItem(MUTE_KEY) === 'true'; } catch { return false; }
}

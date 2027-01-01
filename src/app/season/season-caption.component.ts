import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { AnalyticsService } from '../core/services/analytics.service';
import { SeasonService } from '../core/services/season.service';
import { TOO_SOON, seasonCopy } from './season-copy';

/** Each press of "More fireworks" on 1 January greets in the next language. */
export const GREETINGS: readonly { text: string; lang: string }[] = [
  { text: 'Happy New Year.', lang: 'en' },
  { text: 'Bonne année.', lang: 'fr' },
  { text: 'Ẹ kú ọdún tuntun.', lang: 'yo' },
  { text: 'Afọ ọhụrụ ọma.', lang: 'ig' },
  { text: 'Barka da sabuwar shekara.', lang: 'ha' },
  { text: 'Happy New Year o!', lang: 'pcm' }
];

@Component({
  selector: 'app-season-caption',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.waiting]': 'season.lagoon() && !season.sceneReady()' },
  template: `
    @if (copy(); as copy) {
      <div class="words told">
        <div aria-live="polite">
          <p class="title" [attr.lang]="greeting()?.lang">{{ greeting()?.text ?? copy.title }}</p>
          <p class="note">{{ copy.note }}</p>
        </div>
        @if (usual(); as usual) {
          <div class="room" aria-hidden="true"><p class="title">{{ usual.title }}</p><p class="note">{{ usual.note }}</p></div>
        }
      </div>
      <div class="controls" [class.live]="season.sceneReady()">
        <button type="button" class="act" (click)="act()">{{ copy.action }}</button>
        <button type="button" (click)="tune()">{{ season.tunePlaying() ? 'Stop the bells' : 'Play the bells' }}</button>
        <button type="button" class="day" (click)="day()" [attr.aria-label]="season.dayRunning() ? 'Stop the day' : null">{{ season.dayLabel() }}</button>
      </div>
    } @else if (season.lagoon()) {
      <div class="words">
        <p class="title">The Lagos lagoon, on your time</p>
        <p class="note">Morning, noon or night, it follows your own clock. Tap the water, the birds or a canoe.</p>
      </div>
      <div class="pair">
        <button type="button" class="act day" (click)="day()" [attr.aria-label]="season.dayRunning() ? 'Stop the day' : null">{{ season.dayLabel() }}</button>
      </div>
    }
  `,
  styles: `
    :host { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px 20px; padding: 14px 16px 14px 20px;
      border-radius: 18px; background: color-mix(in srgb, var(--bg) 72%, transparent); border: 1px solid var(--gbrd);
      -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px); }
    :host(.waiting) { visibility: hidden; } /* it speaks of water, so it waits for the water */
    p { margin: 0; }
    .title { font: 700 20px/1.2 Outfit, sans-serif; color: var(--tx); text-wrap: balance; }
    .note { margin-top: 3px; font: 400 13.5px/1.45 Sora, sans-serif; color: var(--tx2); text-wrap: balance; }
    .words { flex: 1 1 150px; }
    .told { display: grid; }
    .told > * { grid-area: 1 / 1; }
    .room { visibility: hidden; }
    .pair { display: flex; gap: 8px; width: 100%; }
    /* Without a scene (no WebGL, Data Saver) there is nothing to play with. The space stays reserved. */
    .controls { display: flex; gap: 6px; width: 100%; }
    .controls { visibility: hidden; }
    .controls.live { visibility: visible; }
    button { min-height: 44px; padding: 0 8px; border-radius: 12px; border: 1px solid var(--gbrd2, var(--gbrd)); background: transparent; color: var(--tx);
      font: 600 12.5px/1.2 Sora, sans-serif; cursor: pointer; transition: transform .2s; }
    button:hover { transform: translateY(-2px); }
    button:active { transform: translateY(0) scale(.97); }
    button:focus-visible { outline: 2px solid var(--ac); outline-offset: 2px; }
    .act { border-color: transparent; background: #ffc94d; color: #241600; }
    .controls button { flex: 1 1 auto; }
    /* The hour runs through it, so its width must not follow the digits. */
    .day, .controls .day { flex: none; width: 92px; padding: 0; white-space: nowrap; font-variant-numeric: tabular-nums; }
    @media (max-width: 420px) { :host { padding: 14px; } }
    @media (max-width: 359px), (min-width: 600px) and (max-width: 799px) { :host { padding: 14px; } .controls button, .controls .day { flex: 1 1 0; width: auto; padding: 0 3px; font-size: 12px; white-space: normal; } }
  `
})
export class SeasonCaptionComponent {
  protected readonly season = inject(SeasonService);
  private readonly analytics = inject(AnalyticsService);
  private readonly today = computed(() => seasonCopy(this.season.day()));
  /** The words of the day while a joke stands in for them. They keep their room, so nothing below moves. */
  protected readonly usual = computed(() => this.season.tooSoon() && this.season.festive()?.chapter === 'eve' ? this.today() : null);
  protected readonly copy = computed(() => {
    const usual = this.usual();
    return usual ? { ...usual, ...TOO_SOON } : this.today();
  });
  private readonly turn = signal(0);
  protected readonly greeting = computed(() => this.season.festive()?.chapter === 'newYear' ? GREETINGS[this.turn() % GREETINGS.length] : null);

  protected act(): void {
    if (this.season.festive()?.chapter === 'newYear') this.turn.update(n => n + 1);
    this.season.plays.update(n => n + 1);
    this.analytics.trackOnce('lagoon_touch', 'play');
  }

  protected day(): void {
    this.season.days.update(n => n + 1);
    this.analytics.trackOnce('lagoon_touch', 'run the day');
  }

  protected tune(): void {
    this.season.tunes.update(n => n + 1);
    this.analytics.trackOnce('lagoon_touch', 'bell tune');
  }
}

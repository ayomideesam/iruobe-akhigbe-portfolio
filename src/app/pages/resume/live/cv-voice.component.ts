import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, input, signal } from '@angular/core';
import { SeasonService } from 'src/app/core/services/season.service';
import { trimsFor } from 'src/app/season/trims';
import { helloFor } from './cv';

/** Stops whichever greeting is being said, so two never talk over each other. */
let hush: (() => void) | null = null;

/** Says hello in one of the languages on the CV. The recording is fetched only when somebody asks to hear it. */
@Component({
  selector: 'app-cv-voice',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (hello()) {
      <button type="button" [class.playing]="playing()" [attr.aria-label]="'Hear a greeting in ' + language()" (click)="toggle()">
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
          <path class="horn" d="M4 9.5v5h3.2L12 18.6V5.4L7.2 9.5z" />
          <path class="wave" d="M15 9.2a4 4 0 0 1 0 5.6" /><path class="wave" d="M17.6 6.8a7.4 7.4 0 0 1 0 10.4" />
        </svg>
      </button>
      @if (say() && playing()) { <q [attr.lang]="hello()!.lang">{{ hello()!.text }}</q> }
    }
  `,
  styles: `
    :host { position: relative; display: inline-block; vertical-align: middle; margin: -5px 0 -5px 8px; }
    button { position: relative; display: grid; place-items: center; width: 26px; height: 26px; padding: 0; border: 0; border-radius: 50%; background: color-mix(in srgb, var(--link-color, #2563eb) 16%, transparent); color: var(--text-primary); cursor: pointer; transition: transform .3s cubic-bezier(.3, 1.8, .5, 1); }
    button::after { content: ''; position: absolute; inset: -7px; border-radius: 50%; }
    button::before { content: ''; position: absolute; inset: 0; border-radius: 50%; border: 2px solid currentColor; opacity: 0; pointer-events: none; }
    button:hover { transform: scale(1.18) rotate(-6deg); }
    button:active { transform: scale(.9); }
    button:focus-visible { outline: 2px solid currentColor; outline-offset: 3px; }
    svg { width: 17px; height: 17px; }
    .horn { fill: currentColor; }
    .wave { fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; }
    .playing { transform: scale(1.12); }
    .playing::before { animation: said 1s ease-out infinite; }
    .playing .wave { animation: speak .5s ease-in-out infinite alternate; }
    .playing .wave:last-child { animation-delay: .16s; }
    q { position: absolute; left: calc(100% + 12px); top: 50%; z-index: 3; translate: 0 -50%; padding: 9px 14px; border-radius: 16px 16px 16px 3px; background: #fff; color: #10131f; font: 700 15px/1.2 Arial, sans-serif; letter-spacing: 0; text-transform: none; white-space: nowrap; quotes: none; box-shadow: 0 8px 22px rgba(0, 0, 0, .34); }
    @keyframes said { from { transform: scale(1); opacity: .8; } to { transform: scale(2.1); opacity: 0; } }
    @keyframes speak { from { opacity: .15; } to { opacity: 1; } }
    @media (prefers-reduced-motion: reduce) { button { transition: none; } .playing::before, .playing .wave { animation: none; } .playing::before { opacity: 1; } }
  `
})
export class CvVoiceComponent {
  readonly language = input.required<string>();
  /** Shows the words beside the button while they are said, where nothing else on the page does. */
  readonly say = input(false);
  private readonly season = inject(SeasonService);
  protected readonly playing = signal(false);
  protected readonly hello = computed(() => helloFor(this.language(), trimsFor(this.season.day())?.sparks));
  private stop: (() => void) | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stop?.());
  }

  /** Pressing it is the request for sound, so it plays even when the season's own sounds are switched off. */
  protected toggle(): void {
    const hello = this.hello();
    if (this.stop) return this.stop();
    if (!hello) return;
    hush?.();
    const audio = new Audio(hello.voice);
    const stop = () => {
      audio.pause();
      this.playing.set(false);
      this.stop = null;
      if (hush === stop) hush = null;
    };
    this.stop = hush = stop;
    audio.onended = audio.onerror = stop;
    this.playing.set(true);
    audio.play().catch(stop);
  }
}

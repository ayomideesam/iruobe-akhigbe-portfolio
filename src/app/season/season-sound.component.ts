import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { SeasonService } from '../core/services/season.service';

/** How long the button says what it is for, the first time anything is heard. */
const SAYS_MS = 5000;

/**
 * The one switch for every sound on the site: bells, water, birds, the train. It floats above the WhatsApp button, on the
 * first screen of every device, and is there wherever something can sound. The choice is remembered.
 */
@Component({
  selector: 'app-season-sound',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.on]': 'useful()', '[class.telling]': 'telling()', '[class.off]': 'season.muted()' },
  template: `
    <button type="button" (click)="toggle()" [attr.aria-pressed]="season.muted()" aria-label="Mute the sounds">
      <span class="says" aria-hidden="true">{{ season.muted() ? 'Sounds are off' : 'Mute the sounds' }}</span>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M11 5 6 9H3v6h3l5 4z" />
        <path class="wave" d="M15.5 9a4 4 0 0 1 0 6" /><path class="wave far" d="M18.5 6.5a8 8 0 0 1 0 11" />
        <path class="cross" d="m16 9 6 6M22 9l-6 6" />
      </svg>
    </button>
  `,
  styles: `
    :host { position: fixed; right: 26px; bottom: 98px; z-index: 64; visibility: hidden; opacity: 0; transform: translateY(8px) scale(.8); transition: opacity .25s, transform .35s cubic-bezier(.3, 1.5, .5, 1), visibility 0s .3s; }
    :host(.on) { visibility: visible; opacity: 1; transform: none; transition-delay: 0s; }
    button { position: relative; display: grid; place-items: center; width: 44px; height: 44px; padding: 0; border: 1px solid var(--gbrd2); border-radius: 50%; background: color-mix(in srgb, var(--bg) 78%, transparent); color: var(--tx); cursor: pointer; box-shadow: 0 10px 26px -10px rgba(0, 0, 0, .55); -webkit-backdrop-filter: blur(14px); backdrop-filter: blur(14px); transition: transform .25s cubic-bezier(.3, 1.8, .5, 1); }
    button:active { transform: scale(.92); }
    button:focus-visible { outline: 2px solid var(--ac); outline-offset: 3px; }
    .wave, .cross { transform-origin: 14px 12px; transition: opacity .2s, transform .3s cubic-bezier(.3, 1.8, .5, 1); }
    .cross { opacity: 0; transform: scale(.4); }
    :host(.off) .wave { opacity: 0; transform: scale(.4); }
    :host(.off) .cross { opacity: 1; transform: none; }
    /* What it does, in words: the first time something sounds, and for a mouse or the keyboard. */
    .says { position: absolute; right: 52px; top: 50%; padding: 8px 13px; border-radius: 10px; background: var(--tx); color: var(--bg); font: 600 12.5px/1.2 Sora, sans-serif; white-space: nowrap; pointer-events: none; opacity: 0; transform: translate(8px, -50%); transition: opacity .2s, transform .3s cubic-bezier(.3, 1.5, .5, 1); }
    :host(.telling) .says, button:focus-visible .says { opacity: 1; transform: translate(0, -50%); }
    @media (hover: hover) {
      button:hover { transform: scale(1.08); }
      button:hover .says { opacity: 1; transform: translate(0, -50%); }
      button:hover .wave { animation: sound 1s ease-in-out infinite; } button:hover .far { animation-delay: .16s; }
    }
    @keyframes sound { 0%, 100% { opacity: 1; } 50% { opacity: .25; } }
    @media (max-width: 600px) { :host { right: 18px; bottom: 86px; } }
    @media (prefers-reduced-motion: reduce) { :host, button, .says, .wave, .cross { transition: none; animation: none !important; } }
    @media print { :host { display: none; } }
  `
})
export class SeasonSoundComponent {
  protected readonly season = inject(SeasonService);
  private readonly told = signal(false);
  /** In the season something can sound anywhere on the page. The rest of the year only the lagoon does. */
  protected readonly useful = computed(() => this.season.sceneReady() && (this.season.active() || this.season.sceneInView()) || this.season.active() && this.season.heard());
  protected readonly telling = computed(() => this.season.heard() && !this.told());

  constructor() {
    effect(onCleanup => {
      if (!this.telling()) return;
      const id = setTimeout(() => this.told.set(true), SAYS_MS);
      onCleanup(() => clearTimeout(id));
    });
  }

  protected toggle(): void { this.season.toggleMute(); }
}

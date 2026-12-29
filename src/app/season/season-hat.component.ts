import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { SeasonService } from '../core/services/season.service';
import { trimsFor } from './trims';

/** A hat for the logo: Santa's until 30 December, a party hat from New Year's Eve to 3 January. */
@Component({
  selector: 'app-season-hat',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (hat(); as kind) {
      <span class="tilt" [class]="kind">
        <img [src]="'assets/season/hat-' + kind + '.webp'" alt="" [attr.width]="kind === 'santa' ? 132 : 90" [attr.height]="kind === 'santa' ? 93 : 116"
          [class.on]="loaded()" (load)="loaded.set(true)">
      </span>
    }
  `,
  styles: `
    :host { position: absolute; inset: 0; pointer-events: none; }
    .tilt { position: absolute; transform-origin: 70% 90%; transition: transform .35s cubic-bezier(.34, 1.7, .5, 1); }
    .santa { left: -14px; top: -17px; width: 46px; }
    .party { left: -8px; top: -20px; width: 27px; }
    img { display: block; width: 100%; height: auto; opacity: 0; filter: drop-shadow(0 2px 2px rgba(0, 0, 0, .35)); }
    img.on { opacity: 1; animation: land .9s cubic-bezier(.3, 0, .4, 1) both; }
    :host-context(.brand:hover) .tilt { transform: translateY(-3px) rotate(-9deg); }
    @keyframes land {
      0% { opacity: 0; transform: translateY(-46px) rotate(-26deg); }
      55% { opacity: 1; transform: translateY(0) rotate(5deg); }
      74% { transform: translateY(-6px) rotate(-3deg); }
      100% { opacity: 1; transform: none; }
    }
  `
})
export class SeasonHatComponent {
  private readonly season = inject(SeasonService);
  protected readonly hat = computed(() => trimsFor(this.season.day())?.hat ?? null);
  protected readonly loaded = signal(false);
}

import { ChangeDetectionStrategy, Component, ElementRef, afterNextRender, computed, effect, inject, input } from '@angular/core';
import { SeasonService } from '../core/services/season.service';
import { SHOWS } from './name-lights';
import { prefersStill, trimsFor } from './trims';

/**
 * The form as a letter: an airmail edge around it, a lamp on every field that lights once the field is filled
 * in properly, and a wax seal that drops on the send button when the whole letter is ready to go.
 */
@Component({
  selector: 'app-season-post',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', '[class]': 'kind()', '[class.on]': 'on()', '[style.--a]': 'edge()?.[0]', '[style.--b]': 'edge()?.[1]', '[style.--tint]': 'tint()' },
  template: `
    @switch (kind()) {
      @case ('lamp') { <span class="wire"></span><span class="glass"></span> }
      @case ('seal') { <img src="assets/season/seal.webp" alt="" width="170" height="166" loading="lazy"> }
    }
  `,
  styles: `
    :host { pointer-events: none; }
    :host(.edge) { position: absolute; inset: 0; z-index: 1; padding: 9px; border-radius: inherit;
      background: repeating-linear-gradient(-52deg, var(--a) 0 22px, #fbf6e9 22px 40px, var(--b) 40px 62px, #fbf6e9 62px 80px);
      -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor;
      mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0); }

    @media (max-width: 520px) { :host(.edge) { padding: 6px; } }

    :host(.lamp) { position: relative; display: block; width: 14px; height: 14px; margin-right: 10px; }
    .wire { position: absolute; left: 6px; bottom: 12px; width: 2px; height: 13px; border-radius: 1px; background: linear-gradient(#b98a2c 0 0) 0 100% / 100% 5px no-repeat, #5b657f; }
    .glass { position: absolute; left: 1px; bottom: -2px; width: 12px; height: 15px; border-radius: 45% 45% 50% 50%; background: radial-gradient(circle at 34% 30%, rgba(255, 255, 255, .75), transparent 36%), color-mix(in srgb, var(--tint) 26%, #6c7488); transform-origin: 50% -10px; }
    .glass::after { content: ''; position: absolute; inset: -11px; border-radius: 50%; background: radial-gradient(var(--tint), transparent 68%); opacity: 0; transition: opacity .5s; pointer-events: none; }
    :host(.on) .glass { background: radial-gradient(circle at 40% 36%, #fff, transparent 46%), var(--tint); }
    :host(.on) .glass::after { opacity: .75; }

    :host(.seal) { position: absolute; right: clamp(10px, 3vw, 26px); top: 50%; width: 52px; height: 50px; margin-top: -25px; }
    img { display: block; width: 100%; height: auto; opacity: 0; filter: drop-shadow(0 3px 4px rgba(0, 0, 0, .45)); }
    :host(.on) img { opacity: 1; }
    @media print { :host { display: none; } }
  `
})
export class SeasonPostComponent {
  readonly kind = input.required<'edge' | 'lamp' | 'seal'>();
  readonly on = input(false);
  readonly at = input(0);
  private readonly season = inject(SeasonService);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly trims = computed(() => trimsFor(this.season.day()));
  protected readonly edge = computed(() => { const t = this.trims(); return t ? SHOWS[t.sparks].edge : null; });
  protected readonly tint = computed(() => { const b = this.trims()?.bulbs; return b ? b[this.at() % b.length] : null; });

  constructor() {
    let ready = false;
    afterNextRender(() => { ready = true; });
    effect(() => {
      const on = this.on();
      // Something lit from the start was not lit by the visitor, so it does not celebrate.
      if (!on || !ready || prefersStill()) return;
      this.host.querySelector('.glass')?.animate([{ transform: 'rotate(0) scale(1)' }, { transform: 'rotate(26deg) scale(1.35)', offset: .2 }, { transform: 'rotate(-17deg) scale(1.1)', offset: .5 }, { transform: 'rotate(7deg) scale(1)', offset: .78 }, { transform: 'none' }], { duration: 900, easing: 'ease-out' });
      this.host.querySelector('img')?.animate([{ transform: 'translateY(-60px) rotate(-40deg) scale(2.1)', opacity: 0 }, { transform: 'scale(.9)', opacity: 1, offset: .6, easing: 'ease-out' }, { transform: 'none', opacity: 1 }], { duration: 460, easing: 'cubic-bezier(.6, 0, .9, .4)' });
    });
  }
}

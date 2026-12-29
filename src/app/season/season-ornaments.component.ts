import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { SeasonService } from '../core/services/season.service';
import { trimsFor } from './trims';

/** Small things hung on parts of a page. Each sits on an element that is already positioned. */
@Component({
  selector: 'app-season-ornament',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', '[class]': 'kind()', '[class.resting]': 'at() % 3 === 0', '[style.--tint]': 'tint()', '[style.--at]': 'at()' },
  template: `
    @switch (kind()) {
      @case ('perch') { <img class="perch" [src]="src()" alt="" [attr.width]="bit()?.width" [attr.height]="bit()?.height" loading="lazy"> }
      @case ('dangle') { <span class="string"><img [src]="src()" alt="" [attr.width]="bit()?.width" [attr.height]="bit()?.height" loading="lazy"></span> }
      @case ('tucked') { <img [src]="src()" alt="" [attr.width]="bit()?.width" [attr.height]="bit()?.height" loading="lazy"> }
      @case ('peek') { <img class="peek" [src]="src()" alt="" [attr.width]="bit()?.width" [attr.height]="bit()?.height" loading="lazy"> }
      @case ('snow') {
        @if (hat() === 'santa') {
          <svg viewBox="0 0 600 20" preserveAspectRatio="none"><path class="drift" d="M4 9C40 1 90 5 140 3S250 0 310 3 430 1 480 3 575 1 596 9c3 5-6 7-12 3-5-3-9 5-16 4s-8-6-18-5-10 8-20 7-10-8-26-8-22 5-40 4-20-5-34-4-10 9-20 8-8-8-22-8-30 4-52 3-24-4-38-3-9 10-18 9-9-9-22-9-26 5-46 4-22-5-34-4-8 7-18 6-8-6-20-6-20 5-32 5-14-5-24-4-8 5-16 4C10 16-2 16 4 9Z"></path></svg>
        }
      }
      @case ('bow') { <img [src]="'assets/season/hamper-bow' + ['', '-green', '-blue'][at() % 3] + '.webp'" alt="" width="420" height="410" loading="lazy"> }
      @case ('cap') {
        @if (hat() === 'santa') { <img src="assets/season/hat-santa.webp" alt="" width="132" height="92" loading="lazy"> }
        @if (hat() === 'party') { <img src="assets/season/hat-party.webp" alt="" width="90" height="116" loading="lazy" class="party"> }
      }
      @case ('bauble') {
        <span class="hang"><span class="ball"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#10131f" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"></path></svg></span></span>
      }
      @case ('topper') { <svg width="22" height="22" viewBox="0 0 24 24" fill="#ffc94d"><path d="M12 1l3 7.4 8 .6-6.1 5.2L18.8 22 12 17.7 5.2 22l1.9-7.8L1 9l8-.6z"></path></svg> }
    }
  `,
  styles: `
    :host { pointer-events: none; }
    :host(.bow), :host(.cap), :host(.bauble), :host(.bulb), :host(.perch), :host(.tucked), :host(.peek), :host(.snow) { position: absolute; }
    img { display: block; width: 100%; height: auto; }

    :host(.bow) { top: -20px; right: -12px; z-index: 2; width: 82px; rotate: 14deg; }
    :host(.bow) img { transform-origin: 50% 30%; filter: drop-shadow(0 6px 8px rgba(0, 0, 0, .35)); transition: transform .5s cubic-bezier(.34, 1.9, .5, 1); }
    :host-context(article:hover) img { transform: rotate(-9deg) scale(1.08); }

    :host(.cap) { left: -7px; top: -17px; width: 40px; rotate: -14deg; }
    :host(.cap) .party { width: 24px; margin: -4px 0 0 9px; }
    /* On a project number the first digit is the head: the brim is as wide as the 0 and sits down on its crown. */
    :host(.cap):host-context(.fp-index) { left: -.32em; top: -.4em; width: 1.02em; rotate: 11deg; transform-origin: 65% 80%; }
    :host(.cap):host-context(.fp-index) .party { width: .6em; margin: -.16em 0 0 .27em; }

    :host(.perch) img, :host(.tucked) img, :host(.peek) img { width: auto; height: 100%; filter: drop-shadow(0 4px 5px rgba(0, 0, 0, .35)); }
    :host(.perch) { top: -26px; right: var(--perch-right, 20px); z-index: 2; height: 58px; rotate: 9deg; }
    img.perch { transform-origin: 50% 100%; transition: transform .45s cubic-bezier(.34, 1.9, .5, 1); }
    :host-context(article:hover) img.perch { transform: translateY(-7px) rotate(-14deg); }
    :host(.tucked) { right: -13px; bottom: -11px; height: 32px; rotate: 8deg; }
    /* Looks over the top edge of its card while the card has the pointer or the focus. */
    :host(.peek) { bottom: 100%; right: 26px; height: 50px; padding: 0 4px; overflow: hidden; }
    img.peek { transform: translateY(104%); transition: transform .5s cubic-bezier(.3, 1.4, .5, 1); }
    :host-context(article:hover) img.peek, :host-context(article:focus) img.peek { transform: translateY(14%); }
    @media (hover: none) { :host(.peek.resting) img { transform: translateY(14%); } }
    /* Hangs at the end of a line the page already draws, and takes no room of its own. */
    :host(.dangle) { position: relative; display: block; height: 0; }
    .string { position: absolute; left: 0; top: -2px; width: 0; animation: swing 3.6s ease-in-out infinite; transform-origin: 0 -120px; }
    :host(.dangle) img { width: auto; max-width: none; height: 46px; translate: -50% 0; filter: drop-shadow(0 4px 5px rgba(0, 0, 0, .35)); }
    :host(.snow) { top: -6px; left: 8px; right: 8px; height: 17px; }
    :host(.snow) svg { display: block; width: 100%; height: 100%; }
    .drift { fill: #eef4ff; }
    :host-context(.thm-light) .drift { fill: #c9d9f0; }

    :host(.bauble) { left: clamp(16px, 2.2vw, 22px); top: 0; }
    .hang { display: block; width: 28px; margin-left: -1px; padding-top: clamp(16px, 2.2vw, 22px); transform-origin: 50% 0; background: linear-gradient(var(--tx2), var(--tx2)) 50% 0 / 1px clamp(16px, 2.2vw, 22px) no-repeat; animation: swing 4s ease-in-out calc(var(--at) * -.7s) infinite; }
    .ball { position: relative; display: grid; place-items: center; width: 28px; height: 28px; border-radius: 50%; background: radial-gradient(circle at 32% 26%, rgba(255, 255, 255, .85), transparent 34%), var(--tint); box-shadow: 0 4px 12px -3px var(--tint); }
    .ball::before { content: ''; position: absolute; top: -4px; width: 9px; height: 5px; border-radius: 2px 2px 0 0; background: #d9a531; }

    :host(.bulb) { left: 1px; top: 14px; width: 6px; height: 6px; border-radius: 50%; background: var(--tint); box-shadow: 0 0 9px 1px var(--tint); animation: blink 2.2s ease-in-out calc(var(--at) * -.37s) infinite; }
    :host(.topper) { margin-left: auto; flex: none; height: 22px; filter: drop-shadow(0 0 7px rgba(255, 201, 77, .8)); }
    :host(.topper) svg { display: block; animation: blink 3s ease-in-out infinite; }

    @keyframes swing { 0%, 100% { transform: rotate(-3deg); } 50% { transform: rotate(3deg); } }
    @keyframes blink { 0%, 100% { opacity: 1; } 50% { opacity: .35; } }
    :host-context(.gua-card:hover) .hang, :host-context(.ai-node:hover) { animation-play-state: paused; }
    @media print { :host { display: none; } }
  `
})
export class SeasonOrnamentComponent {
  readonly kind = input.required<'perch' | 'dangle' | 'tucked' | 'peek' | 'snow' | 'bow' | 'cap' | 'bauble' | 'bulb' | 'topper'>();
  /** Place in its row, so neighbours differ in colour and never move together. */
  readonly at = input(0);
  private readonly season = inject(SeasonService);
  private readonly trims = computed(() => trimsFor(this.season.day()));
  protected readonly hat = computed(() => this.trims()?.hat ?? null);
  protected readonly bit = computed(() => { const b = this.trims()?.bits; return b ? b[this.at() % b.length] : null; });
  protected readonly src = computed(() => `assets/season/bit-${this.bit()?.name}.webp`);
  protected readonly tint = computed(() => { const b = this.trims()?.bulbs; return b ? b[this.at() % b.length] : null; });
}

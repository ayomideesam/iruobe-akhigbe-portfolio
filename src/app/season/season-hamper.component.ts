import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { SeasonService } from '../core/services/season.service';
import { ServicesDataService } from '../core/services/services-data.service';
import { HAMPER, hamperCopy } from './hamper';
import { prefersStill } from './trims';

/**
 * Companies here thank their clients with a hamper, and this page is written for clients. Untie the
 * bow and each provision turns out to be a service, with a way through to its full description.
 */
@Component({
  selector: 'app-season-hamper',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section aria-labelledby="hamper-title">
      <h2 id="hamper-title">{{ copy().title }}</h2>
      <div class="detail" aria-live="polite">
        @if (service(); as s) {
          <p class="line">{{ item()?.line }}</p>
          <h3>{{ s.title }}</h3>
          <p>{{ s.promise }}</p>
        } @else {
          <p>{{ copy().note }}</p>
        }
      </div>
      <div class="acts">
        @if (opened()) {
          <button type="button" class="act" (click)="visit()">See this service</button>
          <button type="button" (click)="next()">Take out another</button>
          <button type="button" (click)="jara()">And the jara</button>
        } @else {
          <button type="button" class="act" (click)="open()">Open the hamper</button>
        }
      </div>

      <div class="stage" [class.opened]="opened()">
        <span class="glow"></span><span class="shade"></span>
        <ul [attr.inert]="opened() ? null : ''">
          @for (i of items; track i.key) {
            <li [class.front]="i.front" [class.out]="picked() === i.key" [style.--x]="i.x" [style.--y]="i.y" [style.--h]="i.h" [style.--tilt]="i.tilt + 'deg'" [style.--i]="$index">
              <button type="button" (click)="picked.set(i.key)" [attr.aria-pressed]="picked() === i.key" [attr.aria-label]="i.goods + ': ' + titles[i.key]">
                <img [src]="'assets/season/hamper-' + i.key + '.webp'" alt="" [attr.width]="i.width" height="360" loading="lazy">
              </button>
            </li>
          }
        </ul>
        <img class="basket" src="assets/season/hamper-basket.webp" alt="" width="800" height="384" loading="lazy">
        <span class="film left" [style.background-image]="film"></span><span class="film right" [style.background-image]="film"></span>
        <img class="bow" src="assets/season/hamper-bow.webp" alt="" width="420" height="410" loading="lazy">
        @if (!opened()) { <span class="untie" (click)="open()"></span> }
      </div>
    </section>
  `,
  styles: `
    :host { display: block; position: relative; z-index: 1; }
    section { max-width: 1240px; margin: 0 auto; padding: clamp(48px, 7vw, 96px) 24px 0; display: grid; align-items: center; column-gap: clamp(24px, 5vw, 72px);
      grid-template: '. stage' 1fr 'title stage' auto 'detail stage' auto 'acts stage' auto '. stage' 1.2fr / minmax(0, 1fr) minmax(0, 1fr); }
    h2 { grid-area: title; margin: 0 0 14px; max-width: 13em; font: 700 clamp(1.7rem, 3.6vw, 2.7rem)/1.1 Outfit, sans-serif; letter-spacing: -.02em; text-align: start; text-wrap: balance; color: var(--tx); }
    .detail { grid-area: detail; min-height: 200px; max-width: 480px; }
    .detail p { margin: 0; font: 300 clamp(.92rem, 1.3vw, 1.05rem)/1.7 Sora, sans-serif; color: var(--tx2); }
    .detail .line { display: inline-block; margin-bottom: 14px; padding: 6px 14px; border-radius: 13px 13px 13px 3px; font: 600 14px/1.4 Sora, sans-serif; color: #1b1300; background: #ffd23f; }
    h3 { margin: 0 0 8px; font: 700 clamp(1.15rem, 2vw, 1.5rem)/1.2 Outfit, sans-serif; color: var(--tx); }
    .acts { grid-area: acts; display: flex; flex-wrap: wrap; gap: 10px; }
    .acts button { min-height: 46px; padding: 0 20px; border-radius: 13px; border: 1px solid var(--gbrd2, var(--gbrd)); background: var(--glass); color: var(--tx); font: 600 14px Sora, sans-serif; cursor: pointer; transition: transform .2s; }
    .acts .act { border-color: transparent; background: #ffc94d; color: #241600; }
    .acts button:hover { transform: translateY(-2px); }
    .acts button:focus-visible, li button:focus-visible { outline: 2px solid var(--ac); outline-offset: 3px; }

    .stage { grid-area: stage; justify-self: end; position: relative; width: 100%; max-width: 540px; aspect-ratio: 1; container-type: inline-size; }
    .stage > * { position: absolute; }
    .glow { inset: 8% 0 0; border-radius: 50%; background: radial-gradient(closest-side, rgba(255, 190, 90, .3), transparent); }
    .shade { left: 12%; right: 12%; bottom: 1%; height: 9%; border-radius: 50%; background: radial-gradient(closest-side, rgba(0, 0, 0, .5), transparent); }
    ul { inset: 0; margin: 0; padding: 0; list-style: none; }
    li { --up: 0; position: absolute; left: calc(var(--x) * 1%); bottom: calc(var(--y) * 1%); height: calc(var(--h) * 1%); z-index: 1; transform-origin: 50% 100%;
      transform: translate(-50%, calc(var(--up) * -1cqw)) rotate(var(--tilt)); transition: transform .65s cubic-bezier(.3, 1.45, .5, 1), z-index 0s .16s; }
    li.front { z-index: 2; }
    li button { display: block; height: 100%; padding: 0; border: 0; border-radius: 8px; background: none; cursor: pointer; transition: transform .25s; }
    li button:hover { transform: translateY(-5%); }
    li img { display: block; width: auto; height: 100%; max-width: none; filter: drop-shadow(0 2px 5px rgba(0, 0, 0, .35)); }
    .opened li { --up: 15; transition-delay: calc(var(--i) * 45ms + .3s), calc(var(--i) * 45ms + .46s); }
    .opened li.front { --up: 5; }
    .settled li { transition-delay: 0s, .16s; }
    .opened li.out { z-index: 5; transform: translate(calc(-50% + (50 - var(--x)) * 1cqw), calc((var(--y) - 57) * 1cqw)) scale(calc(40 / var(--h))); }

    .basket { left: 7%; bottom: 4%; width: 86%; height: auto; z-index: 3; pointer-events: none; }
    .film { inset: 0; z-index: 6; background-size: 100% 100%; opacity: .85; pointer-events: none; transition: transform .8s cubic-bezier(.5, 0, .7, .6), opacity .7s; }
    .film.left { clip-path: inset(0 50% 0 0); transform-origin: 20% 100%; }
    .film.right { clip-path: inset(0 0 0 50%); transform-origin: 80% 100%; }
    .opened .film { opacity: 0; transition-delay: .18s; }
    .opened .film.left { transform: translate(-22cqw, 6cqw) rotate(-32deg); }
    .opened .film.right { transform: translate(22cqw, 6cqw) rotate(32deg); }
    .bow { left: 29%; top: 17%; width: 42%; height: auto; z-index: 7; pointer-events: none; transform-origin: 50% 30%; filter: drop-shadow(0 8px 12px rgba(0, 0, 0, .4)); animation: sway 4.5s ease-in-out infinite; }
    .stage:hover .bow { animation-play-state: paused; }
    .opened .bow { animation: untie .75s cubic-bezier(.4, 0, .6, 1) both; }
    .untie { inset: 0; z-index: 8; cursor: pointer; }
    @keyframes sway { 0%, 100% { transform: rotate(-1.6deg); } 50% { transform: rotate(1.6deg); } }
    @keyframes untie { 0% { transform: none; } 28% { transform: scale(1.14, .92); opacity: 1; } 60% { opacity: 1; } 100% { transform: translate(8cqw, -34cqw) rotate(34deg) scale(.7); opacity: 0; } }

    @media (max-width: 767px) {
      section { grid-template: 'title' auto 'stage' auto 'detail' auto 'acts' auto / minmax(0, 1fr); justify-items: center; }
      h2 { display: grid; place-items: center; min-height: 2.2em; margin-bottom: 4px; text-align: center; }
      .stage { justify-self: center; max-width: 430px; }
      .detail { min-height: 200px; margin-top: 12px; text-align: center; }
      .acts { justify-content: center; }
    }
    @media (max-width: 379px) { .detail { font-size: 14px; } .acts { width: 100%; } .acts button { flex: 1; padding: 0 8px; font-size: 13px; } }
    @media print { :host { display: none; } }
  `
})
export class SeasonHamperComponent {
  private readonly season = inject(SeasonService);
  private readonly services = inject(ServicesDataService).getServices();

  protected readonly film = 'url(assets/season/hamper-film.webp)';
  protected readonly items = HAMPER;
  protected readonly titles: Record<string, string> = Object.fromEntries(this.services.map(s => [s.key, s.title]));
  protected readonly copy = computed(() => hamperCopy(this.season.day()));
  protected readonly picked = signal<string | null>(null);
  protected readonly opened = computed(() => this.picked() !== null);
  protected readonly item = computed(() => HAMPER.find(i => i.key === this.picked()) ?? null);
  protected readonly service = computed(() => this.services.find(s => s.key === this.picked()) ?? null);

  /** The first one out is the service marked as most in demand. */
  protected open(): void {
    this.picked.set((this.services.find(s => s.featured) ?? this.services[0]).key);
    this.season.plays.update(n => n + 1); // the bells answer
  }

  protected next(): void {
    const at = this.services.findIndex(s => s.key === this.picked());
    this.picked.set(this.services[(at + 1) % this.services.length].key);
  }

  protected visit(): void { this.show(`service-${this.picked()}`, 'center'); }
  /** What comes on top of the ten services has its own section further down. */
  protected jara(): void { this.show('jara', 'start'); }

  private show(id: string, block: ScrollLogicalPosition): void {
    const card = document.getElementById(id);
    if (!card) return;
    card.scrollIntoView({ behavior: prefersStill() ? 'auto' : 'smooth', block });
    card.focus({ preventScroll: true });
  }
}

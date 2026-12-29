import { ChangeDetectionStrategy, Component, ElementRef, inject, input, signal } from '@angular/core';
import { SeasonService } from '../core/services/season.service';
import { play } from './home-night';

/** The toy train that pulls the logos: an engine, a wagon under each logo, and the cord that blows the whistle. */
@Component({
  selector: 'app-season-train',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'kind()' },
  template: `
    @switch (kind()) {
      @case ('engine') {
        <span class="puffs" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
        <img class="loco" src="assets/season/engine.webp" alt="" width="344" height="219" (click)="whistle()">
      }
      @case ('wagon') {
        <img src="assets/season/wagon.webp" alt="" width="372" height="112">
        <img class="wheel" src="assets/season/wheel.webp" alt="" width="96" height="96"><img class="wheel two" src="assets/season/wheel.webp" alt="" width="96" height="96">
      }
      @case ('whistle') { <button type="button" [class.blown]="blown()" (click)="whistle()"><img src="assets/season/bit-bell.webp" alt="" width="100" height="130">Blow the whistle</button> }
    }
  `,
  styles: `
    :host { position: absolute; pointer-events: none; }
    img { display: block; width: 100%; height: auto; }
    :host(.wagon) { left: -32px; right: -32px; bottom: -48px; z-index: 0; filter: drop-shadow(0 7px 5px rgba(0, 0, 0, .35)); }
    .wheel { position: absolute; left: 20.97%; top: 48.4%; width: 12.9%; animation: turn 1.9s linear infinite reverse; }
    .wheel.two { left: 66.1%; }
    :host(.engine) { position: relative; flex: 0 0 auto; align-self: flex-end; width: 188px; margin: 0 -33px -48px 0; }
    .loco { transform: scaleX(-1); pointer-events: auto; cursor: pointer; filter: drop-shadow(0 7px 5px rgba(0, 0, 0, .35)); animation: chug .42s ease-in-out infinite alternate; }
    .puffs { position: absolute; left: 21%; top: 2px; }
    .puffs i { position: absolute; width: 20px; height: 20px; margin: -10px; border-radius: 50%; background: radial-gradient(circle, rgba(240, 244, 252, .85), rgba(220, 228, 242, .25) 60%, transparent 72%); opacity: 0; animation: puff 2.4s ease-out infinite; }
    .puffs i:nth-child(2) { animation-delay: .6s; } .puffs i:nth-child(3) { animation-delay: 1.2s; } .puffs i:nth-child(4) { animation-delay: 1.8s; }
    :host-context(.logos-container:hover) .wheel, :host-context(.logos-container:hover) .loco, :host-context(.logos-container:hover) i { animation-play-state: paused; }
    :host(.whistle) { position: relative; display: block; margin-top: 14px; text-align: center; }
    button { display: inline-flex; align-items: center; gap: 8px; min-height: 40px; padding: 0 16px 0 12px; border: 1px solid var(--gbrd2); border-radius: 99px; background: var(--glass); color: var(--tx); font: 600 13px/1 Sora, sans-serif; cursor: pointer; pointer-events: auto; transition: border-color .2s, transform .3s cubic-bezier(.3, 1.8, .5, 1); }
    button:hover { border-color: #ffc94d; transform: translateY(-2px); }
    button:focus-visible { outline: 2px solid var(--pr); outline-offset: 3px; }
    button img { width: 19px; transform-origin: 50% 0; }
    button:hover img, .blown img { animation: ding .5s ease-in-out 2; }
    @keyframes turn { to { transform: rotate(360deg); } }
    @keyframes chug { from { transform: scaleX(-1) translateY(0); } to { transform: scaleX(-1) translateY(-1.5px); } }
    @keyframes puff { 0% { opacity: 0; transform: scale(.4); } 14% { opacity: 1; } 100% { opacity: 0; transform: translate(54px, -40px) scale(2.8); } }
    @keyframes ding { 0%, 100% { transform: none; } 25% { transform: rotate(-22deg); } 75% { transform: rotate(22deg); } }
    @media (prefers-reduced-motion: reduce) { * { animation: none !important; } }
    @media print { :host { display: none; } }
  `
})
export class SeasonTrainComponent {
  readonly kind = input.required<'engine' | 'wagon' | 'whistle'>();
  private readonly season = inject(SeasonService);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  protected readonly blown = signal(false);

  protected whistle(): void {
    if (this.blown()) return;
    this.blown.set(true);
    setTimeout(() => this.blown.set(false), 2600);
    play('train', this.season.muted(), .5);
    // Every engine on the track lets off steam with it.
    this.host.closest('.companies-section')?.querySelectorAll('.puffs i').forEach((puff, i) => puff.animate?.([{ opacity: 1, transform: 'scale(.7)' }, { opacity: 0, transform: `translate(${18 + (i % 4) * 26}px, ${-62 - (i % 3) * 22}px) scale(5)` }], { duration: 1500, delay: (i % 4) * 90, easing: 'ease-out' }));
  }
}

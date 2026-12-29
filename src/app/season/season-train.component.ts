import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, effect, inject, input, signal } from '@angular/core';
import { SeasonService } from '../core/services/season.service';
import { play } from './home-night';
import { SteamLoop } from './engine/steam-loop';

/**
 * The toy train that pulls the logos: an engine, a wagon under each logo, a brake van at the end, and the cord that blows
 * the whistle. After the whistle the train can be heard running until it is quietened or scrolled out of sight.
 */
@Component({
  selector: 'app-season-train',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'kind()' },
  template: `
    @switch (kind()) {
      @case ('engine') {
        <span class="puffs" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
        <img class="loco" src="assets/season/engine.webp" alt="" width="344" height="219" (click)="pullCord()">
      }
      @case ('wagon') {
        <img src="assets/season/wagon.webp" alt="" width="640" height="173">
        <img class="wheel" src="assets/season/wheel.webp" alt="" width="120" height="120"><img class="wheel two" src="assets/season/wheel.webp" alt="" width="120" height="120">
      }
      @case ('van') {
        <img src="assets/season/brake-van.webp" alt="" width="522" height="293">
        <img class="wheel" src="assets/season/wheel.webp" alt="" width="120" height="120"><img class="wheel two" src="assets/season/wheel.webp" alt="" width="120" height="120">
        <i class="lamp" aria-hidden="true"></i>
      }
      @case ('whistle') { <button type="button" [class.blown]="blown()" [attr.aria-pressed]="running()" (click)="whistle()"><img src="assets/season/bit-bell.webp" alt="" width="100" height="130">{{ running() ? 'Quiet the train' : 'Blow the whistle' }}</button> }
    }
  `,
  styles: `
    :host { position: absolute; pointer-events: none; }
    img { display: block; width: 100%; height: auto; }
    :host(.wagon) { left: -.6%; right: -.6%; bottom: 0; z-index: 0; }
    /* One turn for every length of rim that passes over the rail. */
    .wheel { position: absolute; left: 18.05%; top: 40.6%; width: 16.3%; animation: turn 3.6s linear infinite reverse; }
    .wheel.two { left: 65.25%; }
    :host(.engine) { position: relative; flex: 0 0 auto; width: calc(var(--wagon) * .86); margin-right: calc(var(--wagon) * -.012); }
    .loco { transform: scaleX(-1); pointer-events: auto; cursor: pointer; animation: chug .42s ease-in-out infinite alternate; }
    :host(.van) { position: relative; flex: 0 0 auto; width: calc(var(--wagon) * .9); margin-left: calc(var(--wagon) * -.006); }
    :host(.van) .wheel { left: 18.7%; top: 66.5%; width: 19.3%; animation-duration: 3.2s; } :host(.van) .wheel.two { left: 61.6%; }
    .lamp { position: absolute; left: 93.6%; top: 35%; width: 46px; height: 46px; margin: -23px; border-radius: 50%; background: radial-gradient(circle, rgba(255, 70, 50, .8), rgba(255, 50, 40, .28) 45%, transparent 70%); animation: glow 1.5s ease-in-out infinite alternate; }
    .puffs { position: absolute; left: 21%; top: 2px; }
    .puffs i { position: absolute; width: 20px; height: 20px; margin: -10px; border-radius: 50%; background: radial-gradient(circle, rgba(240, 244, 252, .85), rgba(220, 228, 242, .25) 60%, transparent 72%); opacity: 0; animation: puff 2.4s ease-out infinite; }
    .puffs i:nth-child(2) { animation-delay: .6s; } .puffs i:nth-child(3) { animation-delay: 1.2s; } .puffs i:nth-child(4) { animation-delay: 1.8s; }
    :host-context(.logos-container:hover) .wheel, :host-context(.logos-container:hover) .loco, :host-context(.logos-container:hover) .puffs i { animation-play-state: paused; }
    :host(.whistle) { position: relative; display: block; margin-top: 14px; text-align: center; }
    button { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 16px 0 12px; border: 1px solid var(--gbrd2); border-radius: 99px; background: var(--glass); color: var(--tx); font: 600 13px/1 Sora, sans-serif; cursor: pointer; pointer-events: auto; transition: border-color .2s, transform .3s cubic-bezier(.3, 1.8, .5, 1); }
    button:hover, button[aria-pressed='true'] { border-color: #ffc94d; } button:hover { transform: translateY(-2px); }
    button:focus-visible { outline: 2px solid var(--pr); outline-offset: 3px; }
    button img { width: 19px; transform-origin: 50% 0; }
    button:hover img, .blown img { animation: ding .5s ease-in-out 2; }
    @keyframes turn { to { transform: rotate(360deg); } }
    @keyframes chug { from { transform: scaleX(-1) translateY(0); } to { transform: scaleX(-1) translateY(-1.5px); } }
    @keyframes glow { from { opacity: .45; transform: scale(.8); } to { opacity: 1; transform: scale(1.1); } }
    @keyframes puff { 0% { opacity: 0; transform: scale(.4); } 14% { opacity: 1; } 100% { opacity: 0; transform: translate(54px, -40px) scale(2.8); } }
    @keyframes ding { 0%, 100% { transform: none; } 25% { transform: rotate(-22deg); } 75% { transform: rotate(22deg); } }
    @media (prefers-reduced-motion: reduce) { * { animation: none !important; } }
    @media print { :host { display: none; } }
  `
})
export class SeasonTrainComponent {
  readonly kind = input.required<'engine' | 'wagon' | 'van' | 'whistle'>();
  private readonly season = inject(SeasonService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly steam = new SteamLoop('assets/season/train-run.m4a');
  private seen?: IntersectionObserver;
  protected readonly blown = signal(false);
  protected readonly running = signal(false);

  constructor() {
    effect(() => { if (this.season.muted()) this.quiet(); });
    this.destroyRef.onDestroy(() => { this.seen?.disconnect(); this.steam.destroy(); });
  }

  /** The engine works the same cord as the button, so there is one sound and one place that says it is on. */
  protected pullCord(): void { this.host.closest('.companies-section')?.querySelector<HTMLElement>('app-season-train.whistle button')?.click(); }

  protected whistle(): void {
    if (this.running()) { this.quiet(); return; }
    if (!this.blown()) {
      this.blown.set(true);
      setTimeout(() => this.blown.set(false), 2600);
      play('train', this.season.muted(), .5);
      // Every engine on the track lets off steam with it.
      this.host.closest('.companies-section')?.querySelectorAll('.puffs i').forEach((puff, i) => puff.animate?.([{ opacity: 1, transform: 'scale(.7)' }, { opacity: 0, transform: `translate(${18 + (i % 4) * 26}px, ${-62 - (i % 3) * 22}px) scale(5)` }], { duration: 1500, delay: (i % 4) * 90, easing: 'ease-out' }));
    }
    if (!this.season.muted()) this.run();
  }

  /** Heard for as long as the train is in sight. */
  private run(): void {
    this.running.set(true);
    void this.steam.start();
    const strip = this.host.closest('.companies-section')?.querySelector('.logos-container');
    if (!strip) return;
    this.seen?.disconnect();
    this.seen = new IntersectionObserver(entries => { if (!entries[entries.length - 1].isIntersecting) this.quiet(); });
    this.seen.observe(strip);
  }

  private quiet(): void {
    this.seen?.disconnect();
    this.steam.stop();
    this.running.set(false);
  }
}

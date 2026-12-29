import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, NgZone, inject, input } from '@angular/core';
import { SeasonService } from '../core/services/season.service';
import { prefersStill } from './trims';

/** Shown only once a message has really been sent: the letter slides in, the flap closes, wax seals it. */
@Component({
  selector: 'app-season-sent',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
  template: `
    <div class="env">
      <img class="lining" src="assets/season/envelope.webp" alt="" width="640" height="617">
      <div class="letter"><b>Dear Akhigbe,</b><s></s><s></s><s></s><em>{{ from() }}</em></div>
      <img class="pocket" src="assets/season/envelope.webp" alt="" width="640" height="617">
      <img class="flap open" src="assets/season/envelope.webp" alt="" width="640" height="617">
      <div class="flap shut"><i></i></div>
      <img class="wax" src="assets/season/seal.webp" alt="" width="170" height="166">
    </div>
  `,
  styles: `
    :host { display: block; width: min(300px, 76vw); margin: 0 auto 18px; perspective: 900px; pointer-events: none; }
    /* Every layer is cut from the one picture. The pocket starts at 44.4% and dips to 74.7% in the middle. */
    .env { position: relative; aspect-ratio: 640 / 617; margin-top: -6%; filter: drop-shadow(0 18px 24px rgba(0, 0, 0, .4)); animation: post 1s cubic-bezier(.4, 0, .3, 1) 3.1s both; }
    .env > img { position: absolute; inset: 0; width: 100%; height: 100%; }
    .lining { clip-path: polygon(0 44.4%, 100% 44.4%, 100% 100%, 0 100%); }
    .pocket { clip-path: polygon(0 43.9%, 9% 46.4%, 19% 53%, 49.9% 74.7%, 81% 53%, 91% 46.4%, 100% 43.9%, 100% 100%, 0 100%); }
    .letter { position: absolute; left: 9%; right: 9%; top: 47%; height: 47%; padding: 7% 8%; border-radius: 3px; background: linear-gradient(#fff, #f7f3ea); color: #23263a; text-align: left; font: 600 13px/1.2 Sora, sans-serif; animation: slip 1.05s cubic-bezier(.5, 0, .3, 1) .35s both; }
    .letter s { display: block; height: 2px; margin-top: 9px; background: #cfd3e3; }
    .letter s:nth-of-type(3) { width: 58%; }
    .letter em { display: block; margin-top: 11px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .flap { transform-origin: 50% 44.4%; backface-visibility: hidden; }
    .env > .open { clip-path: polygon(0 44.4%, 1.5% 41%, 49.9% 0, 98.5% 41%, 100% 44.4%); animation: lift 0.34s ease-in 1.5s both; }
    .shut { position: absolute; left: 0; right: 0; top: 44.4%; height: 44%; transform-origin: 50% 0; filter: drop-shadow(0 3px 3px rgba(60, 45, 20, .35)); animation: close .4s cubic-bezier(.2, .8, .4, 1) 1.84s both; }
    .shut i { position: absolute; inset: 0; clip-path: polygon(0 0, 100% 0, 98.5% 5%, 53% 98%, 50% 100%, 47% 98%, 1.5% 5%); background: linear-gradient(#efe8db, #fbf6ec 60%, #e9e0cf); }
    .env > .wax { left: 50%; top: 71%; width: 23%; height: auto; inset-inline-end: auto; inset-block-end: auto; margin-left: -11.5%; animation: press .42s cubic-bezier(.6, 0, .9, .4) 2.35s both; }
    @keyframes slip { from { transform: translateY(-78%); } to { transform: none; } }
    @keyframes lift { from { transform: rotateX(0); } to { transform: rotateX(90deg); } }
    @keyframes close { from { transform: rotateX(-90deg); } to { transform: none; } }
    @keyframes press { 0% { transform: translateY(-90px) scale(2.2) rotate(-30deg); opacity: 0; } 62% { transform: scale(.88); opacity: 1; } 100% { transform: none; opacity: 1; } }
    @keyframes post { 0% { transform: none; } 35% { transform: translateY(8px) scale(.98); } 70% { transform: translateY(-14px) rotate(-3deg); } 100% { transform: rotate(-2deg); } }
    @media (prefers-reduced-motion: reduce) { .env, .letter, .env > .open, .shut, .env > .wax { animation-duration: .01ms; animation-delay: 0s; } }
    @media print { :host { display: none; } }
  `
})
export class SeasonSentComponent implements AfterViewInit {
  readonly text = input<string | null | undefined>('');
  private readonly season = inject(SeasonService);
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  protected readonly from = () => this.text()?.trim() || 'Your friend';

  ngAfterViewInit(): void {
    if (prefersStill()) return;
    this.zone.runOutsideAngular(() => {
      const wait = setTimeout(() => {
        const wax = this.host.querySelector('.wax')?.getBoundingClientRect();
        if (wax) this.season.bursts.set({ x: wax.left + wax.width / 2, y: wax.top + wax.height / 2 });
      }, 2640);
      this.destroyRef.onDestroy(() => clearTimeout(wait));
    });
  }
}

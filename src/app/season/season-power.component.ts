import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, computed, inject, signal } from '@angular/core';
import { SeasonService } from '../core/services/season.service';
import { play } from './home-night';
import { prefersStill, trimsFor } from './trims';

/** The generator beside the work in progress. Pull the cord: it starts, the lights come on and every bar runs again. */
@Component({
  selector: 'app-season-power',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.running]': 'running()' },
  template: `
    <span class="wire" aria-hidden="true">@for (c of bulbs(); track $index) { <i [style.--c]="c" [style.--i]="$index"></i> }</span>
    <button type="button" [attr.aria-pressed]="running()" aria-label="Generator" (click)="pull()">
      <span class="smoke" aria-hidden="true"><i></i><i></i><i></i></span>
      <span class="set"><img src="assets/season/generator.webp" alt="" width="379" height="311" loading="lazy"><span class="cord"><i></i></span></span>
      <span class="tag">{{ running() ? 'Switch off' : 'Pull to start' }}</span>
    </button>
    <span class="says" role="status">@if (says()) { <q>{{ says() }}</q> }</span>
  `,
  styles: `
    :host { position: absolute; inset: 0; pointer-events: none; border-radius: inherit; }
    :host::before { content: ''; position: absolute; inset: -1px; border-radius: 26px; border: 2px solid #ffc94d; box-shadow: 0 0 44px rgba(255, 201, 77, .34), 0 0 40px rgba(255, 201, 77, .14) inset; opacity: 0; transition: opacity .6s; }
    :host(.running)::before { opacity: 1; }
    .wire { position: absolute; left: 30px; right: 232px; top: -5px; display: flex; justify-content: space-between; }
    .wire i { width: 9px; height: 12px; border-radius: 50% 50% 50% 50% / 42% 42% 58% 58%; background: var(--c); opacity: .32; transition: opacity .2s calc(var(--i) * 45ms), box-shadow .2s calc(var(--i) * 45ms); }
    :host(.running) .wire i { opacity: 1; background: radial-gradient(circle at 40% 35%, #fff, var(--c) 60%); box-shadow: 0 0 14px 3px var(--c); }
    button { position: absolute; right: 34px; top: -46px; width: 172px; padding: 0 0 26px; border: 0; background: none; pointer-events: auto; cursor: pointer; }
    button:focus-visible { outline: 2px solid var(--pr); outline-offset: 5px; border-radius: 16px; }
    .set { position: relative; display: block; transition: transform .35s cubic-bezier(.3, 1.8, .5, 1); }
    button:hover .set { transform: rotate(-2deg) scale(1.03); }
    img { display: block; width: 100%; height: auto; filter: drop-shadow(0 12px 12px rgba(0, 0, 0, .42)); }
    :host(.running) img { animation: hum .14s linear infinite alternate; }
    button:hover img { animation-play-state: paused; }
    .cord { position: absolute; left: 90%; top: 61%; width: 0; height: 0; rotate: -24deg; }
    .cord i { position: absolute; left: 0; top: -1.5px; width: 82px; height: 3px; border-radius: 3px; background: #23262f; box-shadow: 0 0 0 .5px rgba(255, 255, 255, .35); transform: scaleX(0); transform-origin: 0 50%; }
    .tag { position: absolute; left: 50%; bottom: 0; translate: -50% 0; padding: 4px 11px; border-radius: 99px; background: #ffc94d; color: #241800; font: 700 11.5px/1.3 Sora, sans-serif; white-space: nowrap; }
    :host(.running) .tag { background: #2c313d; color: #fff; }
    .smoke { position: absolute; left: 62%; top: 34%; }
    .smoke i { position: absolute; width: 22px; height: 22px; border-radius: 50%; background: radial-gradient(circle, rgba(205, 212, 226, .7), rgba(205, 212, 226, 0) 70%); opacity: 0; }
    :host(.running) .smoke i { animation: puff 2.4s ease-out infinite; }
    .smoke i:nth-child(2) { animation-delay: .8s !important; } .smoke i:nth-child(3) { animation-delay: 1.6s !important; }
    .says { position: absolute; right: 214px; top: 14px; z-index: 2; }
    q { position: absolute; right: 0; top: 0; padding: 9px 14px; border-radius: 15px 15px 3px 15px; background: #fff; color: #10131f; font: 700 14px/1.3 Sora, sans-serif; white-space: nowrap; quotes: none; box-shadow: 0 8px 22px rgba(0, 0, 0, .36); animation: pop .35s cubic-bezier(.3, 1.7, .5, 1); }
    @keyframes hum { from { transform: translate(-.6px, .3px) rotate(-.35deg); } to { transform: translate(.6px, -.5px) rotate(.35deg); } }
    @keyframes puff { 0% { opacity: 0; transform: scale(.4); } 18% { opacity: .9; } 100% { opacity: 0; transform: translate(26px, -84px) scale(3.2); } }
    @keyframes pop { from { opacity: 0; transform: scale(.4) rotate(6deg); } }
    @media (max-width: 767px) { button { width: 104px; right: 14px; top: -52px; } .wire { right: 132px; left: 22px; } .cord i { width: 46px; } .says { right: 116px; top: -46px; } q { font-size: 13px; } }
    @media (prefers-reduced-motion: reduce) { :host(.running) img, :host(.running) .smoke i, q { animation: none; } .set, .wire i { transition: none; } }
    @media print { :host { display: none; } }
  `
})
export class SeasonPowerComponent implements AfterViewInit {
  private readonly season = inject(SeasonService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  protected readonly running = signal(false);
  protected readonly says = signal('');
  protected readonly bulbs = computed(() => { const b = trimsFor(this.season.day())?.bulbs ?? []; return b.length ? Array.from({ length: 18 }, (_, i) => b[i % b.length]) : []; });
  private sound: HTMLAudioElement | null = null;
  private hush: ReturnType<typeof setTimeout> | undefined;

  ngAfterViewInit(): void {
    this.destroyRef.onDestroy(() => { this.sound?.pause(); clearTimeout(this.hush); });
  }

  protected pull(): void {
    const on = !this.running();
    this.sound?.pause();
    this.running.set(on);
    this.says.set(on ? 'Light don come!' : 'Fuel is not free.');
    clearTimeout(this.hush);
    this.hush = setTimeout(() => this.says.set(''), 3400);
    if (!on) return;
    this.sound = play('gen', this.season.muted(), .45);
    if (prefersStill()) return;
    this.host.querySelector('.cord i')?.animate?.([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)', offset: .4, easing: 'ease-in' }, { transform: 'scaleX(0)' }], { duration: 520 });
    this.host.querySelector('.set')?.animate?.([{ transform: 'none' }, { transform: 'rotate(5deg) translateX(5px)', offset: .3 }, { transform: 'rotate(-3deg)', offset: .6 }, { transform: 'none' }], { duration: 620, easing: 'ease-out' });
    const panel = this.host.closest('.cb-panel');
    panel?.querySelectorAll('.cb-progress-fill').forEach((fill, i) => fill.animate?.([{ transform: 'translateX(-100%)' }, {}], { duration: 1500, delay: 350 + i * 160, fill: 'backwards', easing: 'cubic-bezier(.22, 1, .36, 1)' }));
    panel?.querySelectorAll('.odo-strip').forEach(strip => strip.animate?.([{ transform: 'translateY(0)' }, {}], { duration: 1500, delay: 350, fill: 'backwards', easing: 'cubic-bezier(.3, .7, .2, 1)' }));
  }
}

/** Open on work that has shipped, shut on work that is paused. */
@Component({
  selector: 'app-season-lock',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
  template: `
    <img class="shut" src="assets/season/lock.webp" alt="" width="85" height="127" loading="lazy">
    <img class="free" src="assets/season/lock-open.webp" alt="" width="102" height="134" loading="lazy">
  `,
  styles: `
    :host { position: absolute; right: 18px; bottom: -17px; z-index: 2; width: 34px; height: 51px; pointer-events: none; transform-origin: 50% 12%; }
    img { position: absolute; left: 0; bottom: 0; width: 34px; height: auto; filter: drop-shadow(0 5px 5px rgba(0, 0, 0, .4)); }
    .free { width: 41px; opacity: 0; }
    :host-context(.cb-module-active) .free { opacity: 1; } :host-context(.cb-module-active) .shut { opacity: 0; }
    :host-context(.cb-module-paused:hover) { animation: rattle .5s ease-in-out .1s 2; }
    :host-context(.cb-module-active:hover) { animation: spring .7s cubic-bezier(.3, 1.8, .5, 1); }
    @keyframes rattle { 0%, 100% { transform: none; } 25% { transform: rotate(-15deg); } 75% { transform: rotate(15deg); } }
    @keyframes spring { 0% { transform: translateY(0) rotate(0); } 40% { transform: translateY(-13px) rotate(-18deg) scale(1.12); } 100% { transform: none; } }
    @media (prefers-reduced-motion: reduce) { :host { animation: none !important; } }
    @media print { :host { display: none; } }
  `
})
export class SeasonLockComponent {}

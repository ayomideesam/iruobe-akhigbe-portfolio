import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, NgZone, inject, input } from '@angular/core';
import { uiScale } from '../core/utils/ui-scale';
import { prefersStill } from './trims';

/** One sky lantern on every step of the career. Press the step and its lantern flies down to light that role. */
@Component({
  selector: 'app-season-lantern',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
  template: `<span class="rise"><img src="assets/season/lantern.webp" alt="" width="146" height="172" loading="lazy"></span>`,
  styles: `
    :host { --bar: clamp(70px, 9vw, 104px); position: absolute; left: 50%; top: calc(10px + (1 - var(--h)) * var(--bar) - 40px); z-index: 2; width: 42px; height: 50px; margin-left: -21px; pointer-events: none; }
    .rise { display: block; opacity: 0; transform: translateY(calc(var(--h) * var(--bar))); transition: transform .9s cubic-bezier(.22, 1, .36, 1) calc(var(--i) * .12s), opacity .3s calc(var(--i) * .12s); }
    :host-context(.arc.in-view) .rise { opacity: 1; transform: none; }
    img { display: block; width: 100%; height: auto; filter: drop-shadow(0 0 16px rgba(255, 150, 50, .85)); animation: float 4.2s ease-in-out calc(var(--i) * -.9s) infinite; }
    :host-context(.arc-step:hover) .rise, :host-context(.arc-step:focus-visible) .rise { transform: translateY(-13px) scale(1.18); transition: transform .5s cubic-bezier(.3, 1.6, .5, 1); }
    :host-context(.arc-step:hover) img { animation-play-state: paused; }
    @keyframes float { 0%, 100% { transform: translateY(2px) rotate(-3deg); } 50% { transform: translateY(-4px) rotate(3deg); } }
    @media (max-width: 599px) {
      :host { left: auto; right: calc(10px + (1 - var(--h)) * 34%); top: 50%; width: 27px; height: 32px; margin: -22px -13px 0 0; }
      .rise { transform: translateX(-90px); }
    }
    @media (prefers-reduced-motion: reduce) { img { animation: none; } .rise { transition: none; } }
    @media print { :host { display: none; } }
  `
})
export class SeasonLanternComponent implements AfterViewInit {
  /** The role this step belongs to. */
  readonly role = input('');
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;

  ngAfterViewInit(): void {
    const step = this.host.closest('.arc-step'), sent: Element[] = [];
    if (!step) return;
    this.zone.runOutsideAngular(() => {
      const go = () => { const lamp = this.send(); if (lamp) sent.push(lamp); };
      step.addEventListener('click', go);
      this.destroyRef.onDestroy(() => { step.removeEventListener('click', go); sent.forEach(l => l.remove()); });
    });
  }

  private send(): HTMLElement | null {
    const section = this.host.closest<HTMLElement>('section'), badge = section?.querySelector(`#role-${this.role()} .timeline-badge`), own = this.host.querySelector('img');
    if (!section || !badge || !own) return null;
    section.querySelectorAll('.sent-lantern').forEach(l => l.remove());
    const z = uiScale(), home = section.getBoundingClientRect(), from = own.getBoundingClientRect(), to = badge.getBoundingClientRect(), lamp = own.cloneNode() as HTMLElement;
    const x = (to.left + to.width / 2 - home.left) / z - 27, y = (to.top - home.top) / z - 47, dx = (from.left - home.left) / z - x, dy = (from.top - home.top) / z - y;
    lamp.removeAttribute('loading');
    lamp.className = 'sent-lantern';
    lamp.setAttribute('aria-hidden', 'true');
    lamp.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:54px;height:auto;z-index:3;pointer-events:none;filter:drop-shadow(0 6px 22px rgba(255,150,50,.95))`;
    section.append(lamp);
    if (!prefersStill()) lamp.animate?.([
      { transform: `translate(${dx}px, ${dy}px) scale(.8)` },
      { transform: `translate(${dx * .86}px, ${dy - 74}px) scale(1.25) rotate(6deg)`, offset: .3, easing: 'ease-in-out' },
      { transform: `translate(${dx * .24}px, ${dy * .42}px) scale(1.15) rotate(-8deg)`, offset: .68, easing: 'ease-in-out' },
      { transform: 'none' }
    ], { duration: 1900, easing: 'ease-out' });
    return lamp;
  }
}

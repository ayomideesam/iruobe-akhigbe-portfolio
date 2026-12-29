import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, NgZone, computed, inject, input, signal } from '@angular/core';
import { uiScale } from '../core/utils/ui-scale';
import { prefersStill } from './trims';

/** The tool each card is about: the framework, the paint, the tests and the clock that ran for 83 days. */
export const TOOLS: Record<string, { src: string; width: number; height: number }> = {
  angular: { src: 'cv-angular', width: 150, height: 150 },
  ui: { src: 'tool-roller', width: 209, height: 212 },
  quality: { src: 'cv-shield', width: 180, height: 180 },
  delivery: { src: 'cv-stopwatch', width: 180, height: 180 }
};

/** One tool, waiting out of sight until the box is opened. On its card it does what that tool does. */
@Component({
  selector: 'app-season-tool',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
  template: `
    @if (name() === 'ui') { <span class="paint"></span> }
    <span [class]="'run ' + name()">@if (tool(); as t) { <img [src]="'assets/season/' + t.src + '.webp'" alt="" [attr.width]="t.width" [attr.height]="t.height" loading="lazy"> }</span>
  `,
  styles: `
    :host { position: absolute; inset: 0; pointer-events: none; }
    .run { position: absolute; inset: 0; z-index: 2; }
    img { position: absolute; right: 12px; top: -27px; width: 62px; height: 62px; object-fit: contain; opacity: 0; filter: drop-shadow(0 7px 7px rgba(0, 0, 0, .4)); }
    :host-context(.tools-out) img { opacity: 1; }
    .ui img { width: 72px; height: 72px; top: -34px; }
    .paint { position: absolute; inset: 0; border-radius: 20px; background: linear-gradient(100deg, rgba(139, 92, 246, .5), rgba(34, 211, 238, .4)); transform: scaleX(0); transform-origin: 0 50%; opacity: .6; transition: transform .2s; }
    :host-context(.tk-card:hover) .paint { transform: scaleX(1); transition: transform 1s cubic-bezier(.4, 0, .3, 1); }
    :host-context(.tk-card:hover) .run.ui { animation: roll 1s cubic-bezier(.4, 0, .3, 1); }
    :host-context(.tk-card:hover) .angular img { animation: turn .9s cubic-bezier(.4, 0, .2, 1); }
    :host-context(.tk-card:hover) .quality img { animation: guard .8s cubic-bezier(.3, 1.8, .5, 1); }
    :host-context(.tk-card:hover) .delivery img { animation: ring .6s ease-in-out; }
    @keyframes roll { from { transform: translateX(calc(-100% + 86px)); } }
    @keyframes turn { from { transform: perspective(300px) rotateY(0); } to { transform: perspective(300px) rotateY(360deg); } }
    @keyframes guard { 0%, 100% { transform: none; } 45% { transform: scale(1.32) translateY(-4px); } }
    @keyframes ring { 0%, 100% { transform: none; } 20%, 60% { transform: rotate(-16deg); } 40%, 80% { transform: rotate(16deg); } }
    @media (prefers-reduced-motion: reduce) { .run, img { animation: none !important; } .paint { transition: none !important; } }
    @media print { :host { display: none; } }
  `
})
export class SeasonToolComponent {
  readonly name = input.required<string>();
  protected readonly tool = computed(() => TOOLS[this.name()] ?? null);
}

/** A toolbox by the heading. It opens when the section is reached, and every tool jumps to the card it belongs to. */
@Component({
  selector: 'app-season-toolbox',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.open]': 'open()' },
  template: `
    <button type="button" [attr.aria-expanded]="open()" aria-label="Toolbox" (click)="toggle()">
      <span class="beam" aria-hidden="true"></span>
      <img class="spanner" src="assets/season/tool-spanner.webp" alt="" width="208" height="206" loading="lazy">
      <img class="shut" src="assets/season/toolbox.webp" alt="" width="359" height="233" loading="lazy">
      <img class="lid" src="assets/season/toolbox-open.webp" alt="" width="360" height="301" loading="lazy">
    </button>
  `,
  styles: `
    :host { position: absolute; right: 34px; top: clamp(52px, 8vw, 104px); z-index: 2; width: 190px; height: 160px; }
    button { position: absolute; inset: 0; padding: 0; border: 0; background: none; cursor: pointer; transform-origin: 50% 100%; transition: transform .35s cubic-bezier(.3, 1.8, .5, 1); }
    button:hover { transform: rotate(-2deg) scale(1.05); }
    button:focus-visible { outline: 2px solid var(--pr); outline-offset: 6px; border-radius: 14px; }
    img { position: absolute; left: 0; bottom: 0; width: 100%; height: auto; }
    .shut, .lid { filter: drop-shadow(0 14px 12px rgba(0, 0, 0, .42)); }
    .lid, :host(.open) .shut { opacity: 0; } :host(.open) .lid { opacity: 1; }
    .spanner { left: 40%; bottom: 38%; width: 46%; transform: translateY(60%) scale(.5); opacity: 0; transition: transform .5s cubic-bezier(.3, 1.6, .5, 1), opacity .2s; }
    :host(.open) .spanner { transform: translateY(-12%) rotate(-14deg); opacity: 1; z-index: 1; clip-path: polygon(0 0, 100% 0, 100% 74%, 0 74%); }
    .beam { position: absolute; left: 50%; bottom: 46%; width: 240%; height: 210%; translate: -50% 0; background: radial-gradient(50% 62% at 50% 100%, rgba(255, 206, 110, .5), rgba(255, 170, 60, .16) 55%, transparent 75%); clip-path: polygon(36% 100%, 64% 100%, 100% 0, 0 0); opacity: 0; transform: scaleY(.2); transform-origin: 50% 100%; transition: opacity .4s, transform .6s cubic-bezier(.2, 1, .4, 1); pointer-events: none; }
    :host(.open) .beam { opacity: 1; transform: none; }
    @media (max-width: 900px) { :host { width: 112px; height: 96px; right: 24px; top: calc(clamp(52px, 8vw, 104px) - 22px); } }
    @media (max-width: 480px) { :host { width: 92px; height: 80px; } }
    @media (prefers-reduced-motion: reduce) { button, .beam, .spanner { transition: none; } }
    @media print { :host { display: none; } }
  `
})
export class SeasonToolboxComponent implements AfterViewInit {
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  protected readonly open = signal(false);

  ngAfterViewInit(): void {
    this.zone.runOutsideAngular(() => {
      let wait: ReturnType<typeof setTimeout> | undefined;
      const seen = new IntersectionObserver(entries => {
        if (!entries.some(e => e.isIntersecting)) return;
        seen.disconnect();
        wait = setTimeout(() => { if (!this.open()) this.toggle(); }, 700);
      }, { threshold: .9 });
      seen.observe(this.host);
      this.destroyRef.onDestroy(() => { seen.disconnect(); clearTimeout(wait); });
    });
  }

  protected toggle(): void {
    const section = this.host.closest('section'), out = !this.open();
    this.open.set(out);
    if (!section) return;
    const tools = [...section.querySelectorAll<HTMLElement>('app-season-tool img')], box = this.host.getBoundingClientRect(), z = uiScale();
    section.classList.toggle('tools-out', out);
    if (prefersStill()) return;
    tools.forEach((tool, i) => {
      const at = tool.getBoundingClientRect(), dx = (box.left + box.width / 2 - at.left - at.width / 2) / z, dy = (box.top + box.height * .55 - at.top - at.height / 2) / z;
      const inBox = `translate(${dx}px, ${dy}px) scale(.25) rotate(0deg)`, over = `translate(${dx * .55}px, ${Math.min(dy, 0) - 150}px) scale(1.5) rotate(${i % 2 ? 260 : -260}deg)`, home = `none`;
      const way: Keyframe[] = [{ transform: inBox, opacity: 0 }, { transform: over, opacity: 1, offset: .45, easing: 'cubic-bezier(.5, 0, .8, .5)' }, { transform: 'translate(0, 0) scale(1.16, .84) rotate(0deg)', opacity: 1, offset: .86 }, { transform: home, opacity: 1 }];
      tool.animate?.(out ? way : [{ transform: 'none', opacity: 1 }, { transform: inBox, opacity: 0 }], { duration: out ? 1150 : 420, delay: i * (out ? 150 : 50), easing: 'cubic-bezier(.2, .8, .4, 1)', fill: 'backwards' });
    });
  }
}

import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, NgZone, inject, input, signal } from '@angular/core';

/** Ties a card's picture up as a gift. The ribbon comes undone when the card is reached, by any means. */
@Component({
  selector: 'app-season-wrap',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', '[class.open]': 'open()', '[class]': '"tie-" + at() % 3' },
  template: `<span class="up"></span><span class="across"></span><img [src]="'assets/season/hamper-bow' + ['', '-green', '-blue'][at() % 3] + '.webp'" alt="" width="420" height="410" loading="lazy">`,
  styles: `
    :host { --silk: #a90f1c; --shine: #dd3a44; position: absolute; inset: 0; z-index: 3; overflow: hidden; border-radius: 15px; pointer-events: none; }
    :host(.tie-1) { --silk: #0e6e3f; --shine: #26a866; }
    :host(.tie-2) { --silk: #1c3fae; --shine: #4a78ee; }
    span { position: absolute; background: linear-gradient(var(--turn), #e9c46a 0 7%, var(--silk) 7% 30%, var(--shine) 48%, var(--silk) 70% 93%, #e9c46a 93%); box-shadow: 0 2px 8px rgba(0, 0, 0, .35); transition: transform .8s cubic-bezier(.6, 0, .3, 1) .12s; }
    .up { --turn: 90deg; left: 50%; top: 0; bottom: 0; width: 24px; margin-left: -12px; }
    .across { --turn: 180deg; top: 50%; left: 0; right: 0; height: 24px; margin-top: -12px; }
    img { position: absolute; left: 50%; top: 50%; width: 112px; height: auto; margin: -50px 0 0 -56px; filter: drop-shadow(0 6px 8px rgba(0, 0, 0, .4)); transition: transform .6s cubic-bezier(.5, -.5, .6, 1), opacity .3s .28s; }
    :host(.open) .up { transform: translateY(101%); }
    :host(.open) .across { transform: translateX(101%); }
    :host(.open) img { transform: translateY(-46px) scale(1.25) rotate(16deg); opacity: 0; }
    @media print { :host { display: none; } }
  `
})
export class SeasonWrapComponent implements AfterViewInit {
  readonly at = input(0);
  protected readonly open = signal(false);
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;

  ngAfterViewInit(): void {
    const card = this.host.closest('article');
    if (!card) return;
    this.zone.runOutsideAngular(() => {
      let wait: ReturnType<typeof setTimeout> | undefined;
      const reaches = ['pointerenter', 'focusin'], stop = () => reaches.forEach(r => card.removeEventListener(r, untie));
      const untie = () => { stop(); this.open.set(true); };
      reaches.forEach(r => card.addEventListener(r, untie));
      // Without a mouse nothing hovers, so a card opens a moment after it is in full view.
      const seen = new IntersectionObserver(([e]) => { clearTimeout(wait); if (e.isIntersecting) wait = setTimeout(untie, 900); }, { threshold: .95 });
      if (matchMedia('(hover: none)').matches) seen.observe(this.host);
      this.destroyRef.onDestroy(() => { stop(); clearTimeout(wait); seen.disconnect(); });
    });
  }
}

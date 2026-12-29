import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, computed, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SeasonService } from '../core/services/season.service';
import { BusRoute, nextStop, stopAt } from './bus-route';
import { trimsFor } from './trims';

/** The post beside each footer link. It is ticked once the visitor has been to that page. */
@Component({
  selector: 'app-season-halt',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', '[class.reached]': 'reached()' },
  template: `<svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 5.4l2 2L8 3"></path></svg>`,
  styles: `
    :host { position: absolute; left: 11px; top: 50%; width: 16px; height: 16px; margin-top: -8px; display: flex; align-items: center; justify-content: center; border: 2px solid #ffd23f; border-radius: 50%; background: var(--bg); color: #1b1300; transition: background-color .3s; }
    :host-context(.thm-light) { border-color: #b7791f; }
    svg { opacity: 0; transform: scale(.2); transition: opacity .2s, transform .4s cubic-bezier(.3, 1.9, .5, 1); }
    :host(.reached) { background: #ffd23f; }
    :host(.reached) svg { opacity: 1; transform: none; }
    @media (prefers-reduced-motion: reduce) { :host, svg { transition: none; } }
  `
})
export class SeasonHaltComponent {
  readonly path = input.required<string>();
  private readonly route = inject(BusRoute);
  protected readonly reached = computed(() => this.route.reached().includes(this.path()));
}

/** The danfo that drives along the footer links, and what is left of the visitor's trip. */
@Component({
  selector: 'app-season-route',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <img class="van" [src]="'assets/season/danfo-' + (trims()?.bus ?? 'loaded') + '.webp'" alt="" width="480" [attr.height]="trims()?.bus === 'office' ? 279 : 294" [class.off]="row() === null" [style.transform]="'translateY(' + (row() ?? 0) + 'px)'">
    <p>{{ route.reached().length }} of 5 stops.
      @if (next(); as stop) { <a [routerLink]="stop.path">Next stop, {{ stop.name }}</a> } @else { <b>You don reach!</b> }
    </p>
  `,
  styles: `
    :host { display: block; pointer-events: none; }
    .van { position: absolute; left: -3px; top: 0; z-index: 1; width: 44px; height: auto; margin-top: -15px; filter: drop-shadow(0 3px 3px rgba(0, 0, 0, .45)); transition: transform .55s cubic-bezier(.35, 1.35, .5, 1), opacity .2s; }
    .off { opacity: 0; }
    p { margin: 6px 0 0; font: 400 12px/1.6 Sora, sans-serif; color: var(--tx2); pointer-events: auto; }
    a { display: inline-block; padding: 3px 0; color: var(--tx); font-weight: 600; text-decoration: underline; text-decoration-color: #ffc21a; text-decoration-thickness: 2px; text-underline-offset: 4px; }
    a:focus-visible { outline: 2px solid var(--pr); outline-offset: 3px; border-radius: 3px; }
    b { color: var(--tx); font-weight: 600; }
    @media (prefers-reduced-motion: reduce) { .van { transition: none; } }
  `
})
export class SeasonRouteComponent implements AfterViewInit {
  protected readonly route = inject(BusRoute);
  private readonly season = inject(SeasonService);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly destroyRef = inject(DestroyRef);

  protected readonly trims = computed(() => trimsFor(this.season.day()));
  protected readonly next = computed(() => nextStop(this.route.here(), this.route.reached()));
  /** Middle of the link the van stands at, from the top of the list. */
  protected readonly row = signal<number | null>(null);

  constructor() {
    effect(() => { this.route.pointed(); this.route.here(); this.park(); });
  }

  ngAfterViewInit(): void {
    const list = this.host.closest<HTMLElement>('.quick-links');
    if (!list) return;
    const point = (e: Event) => {
      const link = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href]');
      this.route.pointed.set(link ? stopAt(link.pathname) ?? null : null);
    };
    const leave = (e: Event) => { if (!list.contains((e as FocusEvent).relatedTarget as Node | null)) this.route.pointed.set(null); };
    const listen: [string, (e: Event) => void][] = [['pointerover', point], ['focusin', point], ['pointerleave', leave], ['focusout', leave]];
    listen.forEach(([type, act]) => list.addEventListener(type, act));
    const sized = typeof ResizeObserver === 'function' ? new ResizeObserver(() => this.park()) : null;
    sized?.observe(list);
    this.destroyRef.onDestroy(() => { sized?.disconnect(); listen.forEach(([type, act]) => list.removeEventListener(type, act)); this.route.pointed.set(null); });
    this.park();
  }

  private park(): void {
    const path = this.route.pointed()?.path ?? this.route.here(), list = this.host.closest('.quick-links');
    const link = Array.from(list?.querySelectorAll<HTMLAnchorElement>('.quick-link') ?? []).find(a => stopAt(a.pathname)?.path === path);
    this.row.set(link ? link.offsetTop + link.offsetHeight / 2 : null);
  }
}

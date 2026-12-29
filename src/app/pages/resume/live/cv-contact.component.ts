import { AfterViewInit, ChangeDetectionStrategy, Component, ElementRef, computed, inject, input, signal, viewChild } from '@angular/core';
import { ResumeDataService } from 'src/app/core/services/resume-data.service';
import { contactFor, lagosNow } from './cv';

/**
 * Makes a contact line on the CV do what it says. The phone asks before it calls and says what time it is in Lagos,
 * the email opens the visitor's own mail service, and the location opens on the map. Covers the line it sits in, and a plain link
 * that was there for want of it steps back.
 */
@Component({
  selector: 'app-cv-contact',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (contact(); as c) {
      <button #line type="button" class="line" aria-haspopup="dialog" [attr.aria-label]="c.title + ' ' + c.value" (click)="open()"><span>{{ kind() === 'phone' ? 'Call' : 'Write' }}</span></button>
      <div #card class="card" popover role="dialog" [attr.aria-label]="c.title">
        <strong>{{ c.title }}</strong>
        <p class="value">{{ c.value }}</p>
        @if (kind() === 'phone') {
          <p class="clock" [class.asleep]="!lagos().awake"><i aria-hidden="true">{{ lagos().awake ? '☀️' : '🌙' }}</i> It is {{ lagos().time }} in Lagos.{{ lagos().awake ? ' A good time to ring.' : ' A message may be kinder.' }}</p>
        }
        <div class="ways">
          @for (way of ways(); track way.label; let first = $first) {
            <a [class.main]="first" [class.call]="kind() === 'phone'" [href]="way.url" [attr.target]="way.url.startsWith('http') ? '_blank' : null" rel="noopener noreferrer" (click)="shut()">{{ way.label }}</a>
          }
          <button type="button" (click)="copy(c.copy)">{{ copied() ? 'Copied' : 'Copy' }}</button>
        </div>
        <span class="heard" role="status">{{ copied() ? c.copy + ' copied' : '' }}</span>
      </div>
    } @else {
      <a class="line" href="https://www.google.com/maps/search/?api=1&query=Lagos%2C%20Nigeria" target="_blank" rel="noopener noreferrer" aria-label="See Lagos, Nigeria on Google Maps (opens in a new tab)"><span>Open map</span></a>
    }
  `,
  styles: `
    .line { position: absolute; inset: -6px -6px -6px -8px; z-index: 3; padding: 0; border: 0; border-radius: 10px; background: transparent; cursor: pointer; font: inherit; transition: background-color .25s; }
    .line:hover { background-color: color-mix(in srgb, var(--link-color, var(--pr)) 11%, transparent); }
    .line:focus-visible { outline: 3px solid var(--link-color, var(--pr)); outline-offset: 1px; }
    .line span { position: absolute; right: var(--hint-right, 54px); top: 3px; padding: 2px 8px; border-radius: 20px; background: var(--link-color, var(--pr)); color: var(--left-bg, var(--bg)); font: 700 10.5px/1.45 Outfit, Sora, sans-serif; opacity: 0; transform: translateX(10px); transition: opacity .2s, transform .35s cubic-bezier(.3, 1.6, .5, 1); }
    .line:hover span, .line:focus-visible span { opacity: 1; transform: none; }

    .card { position: fixed; inset: auto; margin: 0; width: 268px; max-width: calc(100vw - 24px); padding: 18px; border: 1px solid color-mix(in srgb, var(--link-color, var(--pr)) 45%, transparent); border-radius: 18px; background: var(--left-bg, var(--bg)); color: var(--text-primary); box-shadow: 0 24px 60px rgba(0, 0, 0, .45); opacity: 0; transform: translateY(-8px) scale(.9); transform-origin: 80% 0; transition: opacity .2s, transform .4s cubic-bezier(.3, 1.5, .5, 1), overlay .2s allow-discrete, display .2s allow-discrete; }
    .card:popover-open { opacity: 1; transform: none; }
    @starting-style { .card:popover-open { opacity: 0; transform: translateY(-8px) scale(.9); } }
    strong { display: block; font: 700 19px/1.25 Outfit, Sora, sans-serif; }
    p { margin: 0; }
    .value { margin-top: 3px; font: 500 13.5px/1.5 Sora, sans-serif; color: var(--text-secondary); overflow-wrap: anywhere; }
    .clock { margin-top: 12px; padding: 9px 11px; border-radius: 12px; background: color-mix(in srgb, #fbbf24 15%, transparent); font: 500 12.5px/1.5 Sora, sans-serif; }
    .clock.asleep { background: color-mix(in srgb, #818cf8 20%, transparent); }
    .clock i { font-style: normal; }
    .ways { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; }
    .ways > * { flex: 1 1 calc(50% - 8px); min-height: 44px; display: flex; align-items: center; justify-content: center; padding: 6px 10px; border: 1px solid color-mix(in srgb, currentColor 28%, transparent); border-radius: 12px; background: transparent; color: var(--text-primary); font: 600 13px/1.2 Sora, sans-serif; text-align: center; text-decoration: none; cursor: pointer; transition: background-color .2s, transform .2s; }
    .ways > *:hover { background-color: color-mix(in srgb, var(--link-color, var(--pr)) 16%, transparent); transform: translateY(-2px); }
    .ways > *:focus-visible { outline: 3px solid var(--link-color, var(--pr)); outline-offset: 2px; }
    .ways .main { flex-basis: 100%; border-color: transparent; background: #1d4ed8; color: #fff; font-size: 14.5px; }
    .ways .main:hover { background: #1e40af; }
    .ways .main.call { background: #15803d; }
    .ways .main.call:hover { background: #166534; }
    .heard { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
    @media (prefers-reduced-motion: reduce) { .card, .line, .line span, .ways > * { transition: none; } }
  `
})
export class CvContactComponent implements AfterViewInit {
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  /** `phone`, `email`, or anything else for the place on the map. */
  readonly kind = input('');
  private readonly data = inject(ResumeDataService).getContact();
  private readonly line = viewChild<ElementRef<HTMLElement>>('line');
  private readonly card = viewChild<ElementRef<HTMLElement>>('card');

  protected readonly contact = computed(() => contactFor(this.kind(), this.data));
  protected readonly lagos = signal(lagosNow(Date.now()));
  protected readonly copied = signal(false);
  /** While Lagos sleeps the message comes first. */
  protected readonly ways = computed(() => { const ways = this.contact()?.ways ?? []; return this.kind() === 'phone' && !this.lagos().awake ? [...ways].reverse() : ways; });

  ngAfterViewInit(): void { this.host.closest('.touch-item')?.querySelector('.touch-link')?.setAttribute('inert', ''); }

  protected open(): void {
    const card = this.card()?.nativeElement, line = this.line()?.nativeElement;
    if (!card?.showPopover || !line) return;
    this.lagos.set(lagosNow(Date.now()));
    this.copied.set(false);
    card.showPopover();
    // The page is scaled with CSS zoom, so what is measured on screen differs from what is written to a style.
    const at = line.getBoundingClientRect(), z = at.width / line.offsetWidth || 1, wide = document.documentElement.clientWidth / z, tall = innerHeight / z;
    const below = at.bottom / z + 8, fits = below + card.offsetHeight < tall - 12;
    card.style.left = `${Math.max(12, Math.min(at.left / z, wide - card.offsetWidth - 12))}px`;
    card.style.top = `${Math.max(12, fits ? below : at.top / z - card.offsetHeight - 8)}px`;
    // It belongs to its line, so it goes when the line is scrolled away.
    addEventListener('scroll', () => this.shut(), { once: true, passive: true });
  }

  protected shut(): void { this.card()?.nativeElement.hidePopover?.(); }

  protected async copy(text: string): Promise<void> {
    try { await navigator.clipboard.writeText(text); this.copied.set(true); } catch { this.copied.set(false); }
  }
}

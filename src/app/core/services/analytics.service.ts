import { DestroyRef, Injectable, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { NavigationEnd, ResolveEnd, Router } from '@angular/router';
import { filter, take } from 'rxjs';
import { titleFor } from './seo.service';

const MEASUREMENT_ID = 'G-XLXWY0L9JM';
const LIVE_HOST = 'iruobeakhigbe.netlify.app';
const NOT_COUNTED_KEY = 'iru-not-counted';

/** Everything the site reports besides page views. `detail` says which one. */
export type SiteEvent =
  | 'cv_download' | 'cv_failed' | 'contact_sent' | 'contact_failed' | 'project_view' | 'lagoon_touch'
  | 'book_call' | 'whatsapp_click' | 'email_click' | 'phone_click' | 'youtube_click' | 'coffee_click';

type GtagWindow = Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void };

const LINKS: readonly [RegExp, SiteEvent][] = [
  [/^mailto:|^https:\/\/(mail\.google|compose\.mail\.yahoo|outlook\.live)\.com\//, 'email_click'],
  [/^tel:/, 'phone_click'],
  [/^https:\/\/(wa\.me|api\.whatsapp\.com)\//, 'whatsapp_click'],
  [/^https:\/\/calendly\.com\//, 'book_call'],
  [/^https:\/\/(www\.)?youtube\.com\//, 'youtube_click'],
  [/^https:\/\/paystack\.shop\//, 'coffee_click']
];

/** What following this link means, or null when it is only a link. */
export const eventForLink = (href: string): SiteEvent | null => LINKS.find(([shape]) => shape.test(href))?.[1] ?? null;

/** `?count=off` keeps this browser out of the numbers from then on, and `?count=on` puts it back. */
function leftOut(search: string): boolean {
  const asked = new URLSearchParams(search).get('count');
  try {
    if (asked === 'off') localStorage.setItem(NOT_COUNTED_KEY, 'true');
    if (asked === 'on') localStorage.removeItem(NOT_COUNTED_KEY);
    return localStorage.getItem(NOT_COUNTED_KEY) === 'true';
  } catch {
    return asked === 'off'; // storage unavailable: lasts for this page
  }
}

/**
 * Google Analytics, for people on the live site only: not local copies, deploy previews or browsers driven by a script.
 *
 * Google counts every page by itself, the first one and each change of address after it. Nothing here may send a
 * `page_view`: until January 2027 this service did, and every page was counted twice.
 */
@Injectable({ providedIn: 'root' })
export class AnalyticsService {
  private readonly router = inject(Router);
  private readonly title = inject(Title);
  private readonly destroyRef = inject(DestroyRef);
  private readonly seen = new Set<string>();
  private readonly page = window as GtagWindow;
  private started = false;

  start(host = location.hostname): void {
    const out = leftOut(location.search); // asked first, so the choice is kept wherever the link is opened
    if (this.started || out || host !== LIVE_HOST || navigator.webdriver || /headless/i.test(navigator.userAgent)) return;
    this.started = true;

    const layer = this.page.dataLayer ??= [];
    this.page.gtag = function () { layer.push(arguments); }; // gtag.js reads the arguments object itself, not an array
    this.page.gtag('js', new Date());

    // Google reads the title as the address changes, which is before the new page has set its own.
    this.router.events.pipe(filter((e): e is ResolveEnd => e instanceof ResolveEnd))
      .subscribe(e => this.title.setTitle(titleFor(e.urlAfterRedirects)));
    this.router.events.pipe(filter(e => e instanceof NavigationEnd), take(1)).subscribe(() => {
      this.page.gtag?.('config', MEASUREMENT_ID);
      document.head.appendChild(Object.assign(document.createElement('script'), { async: true, src: `https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}` }));
    });
    const pressed = (e: Event) => {
      const link = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a[href]') : null;
      const event = link && eventForLink(link.href);
      if (event) this.track(event);
    };
    document.addEventListener('click', pressed, { capture: true, passive: true });
    this.destroyRef.onDestroy(() => document.removeEventListener('click', pressed, { capture: true }));
  }

  track(event: SiteEvent, detail?: string): void {
    if (this.started) this.page.gtag?.('event', event, detail === undefined ? {} : { detail });
  }

  /** For things people do again and again: the number is then how many visits did it, not how many presses there were. */
  trackOnce(event: SiteEvent, detail: string): void {
    const key = `${event}:${detail}`;
    if (this.seen.has(key)) return;
    this.seen.add(key);
    this.track(event, detail);
  }
}

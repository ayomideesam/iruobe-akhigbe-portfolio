import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

export interface Stop { path: string; name: string; call: string }

/** The pages as stops on one danfo route, with what the conductor shouts for each. */
export const STOPS: readonly Stop[] = [
  { path: '/', name: 'Home', call: 'Home straight! No stopping!' },
  { path: '/services', name: 'Services', call: 'Services! Services! Two more!' },
  { path: '/projects', name: 'Projects', call: 'Projects! Enter with your change!' },
  { path: '/contact', name: 'Contact', call: 'Contact! Contact! Front seat!' },
  { path: '/resume', name: 'Resume', call: 'Resume! Last seat remaining!' }
];

/** The stop an address belongs to, whatever follows it. */
export function stopAt(url: string): Stop | undefined {
  const path = url.split(/[?#]/)[0].replace(/\/+$/, '') || '/';
  return STOPS.find(stop => stop.path === path);
}

/** The first stop after this one that has not been reached, going round the route once. */
export function nextStop(from: string, reached: readonly string[]): Stop | null {
  const start = Math.max(0, STOPS.findIndex(stop => stop.path === from));
  for (let i = 1; i <= STOPS.length; i++) {
    const stop = STOPS[(start + i) % STOPS.length];
    if (!reached.includes(stop.path)) return stop;
  }
  return null;
}

const HOUR = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Lagos', hour: '2-digit', minute: '2-digit', hour12: false });
/** Whether the street lamps are on in Lagos. In this week the sun is up from about 06:55 to 18:40. */
export function lampsOn(now: number): boolean {
  const [hour, minute] = HOUR.format(now).split(':').map(Number), at = hour % 24 + minute / 60;
  return at < 6.8 || at >= 18.6;
}

const KEY = 'iru-stops';

/** The visitor's own trip: the pages reached in this tab, and the one they are pointing at in the footer. */
@Injectable({ providedIn: 'root' })
export class BusRoute {
  private readonly router = inject(Router);
  readonly here = signal(stopAt(this.router.url)?.path ?? '');
  readonly reached = signal<readonly string[]>(this.recall());
  readonly pointed = signal<Stop | null>(null);

  constructor() {
    this.arrive(this.router.url);
    this.router.events.pipe(filter(event => event instanceof NavigationEnd), takeUntilDestroyed(inject(DestroyRef))).subscribe(event => this.arrive(event.urlAfterRedirects));
  }

  private arrive(url: string): void {
    const stop = stopAt(url);
    this.pointed.set(null);
    this.here.set(stop?.path ?? '');
    if (!stop || this.reached().includes(stop.path)) return;
    this.reached.update(paths => [...paths, stop.path]);
    try { sessionStorage.setItem(KEY, JSON.stringify(this.reached())); } catch { /* storage unavailable: the trip lasts until a reload */ }
  }

  private recall(): string[] {
    try {
      const kept: unknown = JSON.parse(sessionStorage.getItem(KEY) ?? '[]');
      return Array.isArray(kept) ? STOPS.map(stop => stop.path).filter(path => kept.includes(path)) : [];
    } catch { return []; }
  }
}

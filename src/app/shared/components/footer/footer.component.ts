// footer.component.ts — Home v2 redesign: glass panel footer
import { Component, DestroyRef, OnInit, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';
import { interval } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

const clock = (now: Date, timeZone?: string) => now.toLocaleTimeString('en', { timeZone, weekday: 'short', hour: 'numeric', minute: '2-digit', hour12: true });

/** What the visitor's own clock says, with the day when it is not the same day as in Lagos. */
export function besideLagos(now: Date, timeZone?: string): string {
  const theirs = clock(now, timeZone), lagos = clock(now, 'Africa/Lagos');
  if (theirs === lagos) return 'Same time as yours';
  const [day, ...time] = theirs.split(' ');
  return `${lagos.startsWith(day) ? '' : day + ' '}${time.join(' ')} where you are`;
}

@Component({
  selector: 'app-footer',
  templateUrl: './footer.component.html',
  styleUrls: ['./footer.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class FooterComponent implements OnInit {
  private destroyRef = inject(DestroyRef);
  private router = inject(Router);

  navLinks = [
    { path: '/', label: 'Home', exact: true },
    { path: '/services', label: 'Services', exact: false },
    { path: '/projects', label: 'Projects', exact: false },
    { path: '/contact', label: 'Contact', exact: false },
    { path: '/resume', label: 'Resume', exact: false }
  ];

  socialLinks = [
    {
      name: 'GitHub', url: 'https://github.com/ayomideesam', hoverClass: 'soc-gh',
      icon: `<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0 1 12 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z"></path></svg>`
    },
    {
      name: 'LinkedIn', url: 'https://www.linkedin.com/in/akhigbe-iruobe/', hoverClass: 'soc-li',
      icon: `<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"></path></svg>`
    },
    {
      name: 'YouTube', url: 'https://www.youtube.com/@AyomideIruobe', hoverClass: 'soc-yt',
      icon: `<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M23.5 6.2c-.3-1.1-1.1-1.9-2.2-2.2C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.3.5c-1.1.3-1.9 1.1-2.2 2.2C0 8 0 12 0 12s0 4 .5 5.8c.3 1.1 1.1 1.9 2.2 2.2 1.8.5 9.3.5 9.3.5s7.5 0 9.3-.5c1.1-.3 1.9-1.1 2.2-2.2.5-1.8.5-5.8.5-5.8s0-4-.5-5.8zM9.5 15.5v-7l6.2 3.5-6.2 3.5z"></path></svg>`
    },
    {
      name: 'WhatsApp', url: 'https://api.whatsapp.com/send/?phone=2347038772342&text&type=phone_number&app_absent=0', hoverClass: 'soc-wa',
      icon: `<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"></path></svg>`
    },
    {
      name: 'X (Twitter)', url: 'https://twitter.com/akhigbe_dev', hoverClass: 'soc-tw',
      icon: `<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"></path></svg>`
    }
  ];

  portfolioStats = [
    { value: '9+', label: 'Years Experience' },
    { value: '12+', label: 'Enterprise Projects' },
    { value: '30K+', label: 'Daily Users Served' },
    { value: '0', label: 'Post-Launch Bugs' }
  ];

  readonly lagosTime = signal('');
  /** The visitor's own time beside it, so nobody has to work out when to call. */
  readonly visitorTime = signal('');
  readonly isBusinessHours = signal(false);

  ngOnInit(): void {
    this.updateLagosClock();
    interval(1000).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.updateLagosClock());
  }

  private updateLagosClock(): void {
    const now = new Date();
    this.lagosTime.set(now.toLocaleTimeString('en', {
      timeZone: 'Africa/Lagos', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true
    }));
    this.visitorTime.set(besideLagos(now));
    const lagosHour = parseInt(new Intl.DateTimeFormat('en', {
      timeZone: 'Africa/Lagos', hour: 'numeric', hour12: false
    }).format(now), 10);
    const isSunday = new Intl.DateTimeFormat('en', { timeZone: 'Africa/Lagos', weekday: 'short' }).format(now) === 'Sun';
    this.isBusinessHours.set(lagosHour >= 8 && lagosHour < 19 && !isSunday);
  }

  // Clicking the "Open for outreach" / "After hours" status jumps straight to
  // the Calendly booking card — on the contact page already, just scroll; from
  // anywhere else, navigate and let ContactComponent's history.state check
  // (scrollToSchedule) finish the scroll once the page has rendered.
  goToSchedule(event: Event): void {
    event.preventDefault();
    const currentPath = this.router.url.split('?')[0].split('#')[0];
    if (currentPath === '/contact') {
      document.querySelector('.contact-schedule')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
      this.router.navigate(['/contact'], { state: { scrollToSchedule: true } });
    }
  }

  scrollToTop(): void {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  getYear(): number {
    return new Date().getFullYear();
  }
}

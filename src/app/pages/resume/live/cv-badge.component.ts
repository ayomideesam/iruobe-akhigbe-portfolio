import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, NgZone, computed, inject, signal } from '@angular/core';
import { SeasonService } from 'src/app/core/services/season.service';
import { prefersStill } from 'src/app/season/trims';
import { artFor, employerLogo, span, yearAt } from './cv';

interface Role { box: HTMLElement; company: string; years: [number, number] }

/**
 * A staff ID card on a lanyard in the margin of the employment history. It travels with the reader and always
 * belongs to the job being read, with that employer's own logo: it turns over at each new employer and counts the years back as they scroll.
 * Company and dates are read from the page, so the card can never disagree with the CV.
 */
@Component({
  selector: 'app-cv-badge',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', '[class.on]': 'on()', '[class.roomy]': 'roomy()' },
  template: `
    <div class="hook"><div class="card">
      <img [src]="blank().src" alt="" [attr.width]="blank().width" [attr.height]="blank().height" loading="lazy">
      <div class="face">
        @if (logo(); as mark) { <span class="mark" [class.samsky]="mark.includes('samsky')"><img [src]="mark" alt="" width="34" height="26"></span> }
        <strong>{{ company() }}</strong>
        <time>{{ year() }}</time>
      </div>
    </div></div>
  `,
  styles: `
    :host { position: absolute; left: -76px; top: 46px; bottom: 20px; width: 60px; z-index: 3; pointer-events: none; }
    .hook { position: sticky; top: 30vh; transform-origin: 50% 0; opacity: 0; transition: opacity .3s, transform .8s cubic-bezier(.3, 1.35, .5, 1); }
    :host(.on) .hook { opacity: 1; }
    /* The left column has run out of text, so the card takes the empty space. */
    :host(.roomy) .hook { transform: translate(-150px, -40px) scale(2.75); }
    .card { transform-origin: 50% 0; }
    .card > img { display: block; width: 100%; height: auto; filter: drop-shadow(0 6px 6px rgba(0, 0, 0, .42)); }
    .face { position: absolute; inset: 36% 7% 4%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; color: #0f172a; text-align: center; }
    /* Multiply drops the white tile some of the logos come on into the white of the card. */
    .mark { width: 34px; height: 26px; mix-blend-mode: multiply; }
    .mark img { display: block; width: 100%; height: 100%; object-fit: contain; }
    /* White on their own blue, as on samskypay. The file is white on black, and screen keeps only the white. */
    .mark.samsky { width: 28px; height: 28px; border-radius: 6px; overflow: hidden; isolation: isolate; mix-blend-mode: normal; background: linear-gradient(#0a97ff, #004f8f); }
    .mark.samsky img { object-fit: cover; mix-blend-mode: screen; }
    strong { font: 700 7.2px/1.15 Outfit, Sora, sans-serif; }
    time { font: 800 13px/1 Outfit, Sora, sans-serif; color: #c4162a; font-variant-numeric: tabular-nums; }
    @media (max-width: 1024px) { :host(.roomy) .hook { transform: translate(-126px, -40px) scale(2.3); } }
    @media (max-width: 768px) { :host { left: -8px; } .hook, :host(.roomy) .hook { top: 24vh; transform: none; } }
    @media (prefers-reduced-motion: reduce) { .hook { transition: none; } }
    @media print { :host { display: none; } }
  `
})
export class CvBadgeComponent implements AfterViewInit {
  private readonly season = inject(SeasonService);
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  protected readonly blank = computed(() => artFor('idcard', this.season.active()));
  protected readonly on = signal(false);
  protected readonly roomy = signal(false);
  protected readonly company = signal('');
  protected readonly logo = computed(() => employerLogo(this.company()));
  protected readonly year = signal('');

  ngAfterViewInit(): void {
    const list = this.host.closest('.employment-section'), card = this.host.querySelector<HTMLElement>('.card')!, beside = document.querySelector('.resume-left > :last-child');
    if (!list) return;
    const roles: Role[] = [...list.querySelectorAll<HTMLElement>('.job-item')].map(box => ({
      box,
      company: box.querySelector('h5')?.textContent?.replace(/^\W+/u, '').trim() ?? '',
      years: span(box.querySelector('.job-period')?.textContent ?? '', this.season.nowMs())
    }));
    if (!roles.length) return;
    // Fetched ahead, so the card never turns over to an empty face.
    new Set(roles.map(role => employerLogo(role.company))).forEach(src => { if (src) new Image().src = src; });
    this.zone.runOutsideAngular(() => {
      let timer: ReturnType<typeof setTimeout> | undefined, shown: Role | undefined, from = scrollY;
      const read = () => {
        timer = undefined;
        const line = innerHeight * .42, moved = scrollY - from;
        from = scrollY;
        const role = [...roles].reverse().find(r => r.box.getBoundingClientRect().top <= line) ?? roles[0], { top, height } = role.box.getBoundingClientRect();
        const near = list.getBoundingClientRect();
        this.on.set(near.top < innerHeight * .8 && near.bottom > innerHeight * .5);
        this.roomy.set((beside?.getBoundingClientRect().bottom ?? innerHeight) < innerHeight * .16);
        const year = yearAt(role.years, (line - top) / height);
        if (!Number.isNaN(year)) this.year.set(String(year));
        const turned = shown && shown.company !== role.company;
        this.company.set(role.company);
        shown = role;
        if (prefersStill() || !card.animate || !this.on()) return;
        if (turned) card.animate([{ transform: 'perspective(400px) rotateY(-180deg)' }, { transform: 'perspective(400px) rotateY(0)' }], { duration: 620, easing: 'cubic-bezier(.3, 1.4, .5, 1)' });
        else if (moved && !card.getAnimations().some(a => a.playState === 'running' && a.effect?.getTiming().duration !== 300)) {
          const a = Math.max(-9, Math.min(9, moved * .06));
          card.animate([{ transform: 'none' }, { transform: `rotate(${a}deg)`, offset: .25 }, { transform: `rotate(${-a * .5}deg)`, offset: .6 }, { transform: 'none' }], { duration: 1100, easing: 'ease-in-out' });
        }
      };
      const scrolled = () => { timer ??= setTimeout(read, 100); };
      read();
      addEventListener('scroll', scrolled, { passive: true });
      this.destroyRef.onDestroy(() => { clearTimeout(timer); removeEventListener('scroll', scrolled); });
    });
  }
}

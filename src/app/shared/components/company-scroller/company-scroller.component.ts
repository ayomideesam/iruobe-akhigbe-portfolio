// components/company-scroller/company-scroller.component.ts
import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject, viewChild } from '@angular/core';

interface Company {
  name: string;
  logo: string;
  /** The logo file brings its own black background, so its plate is black too. */
  dark?: true;
}

@Component({
    selector: 'app-company-scroller',
    template: `
    <section class="companies-section">
      <h2 class="section-title">Trusted across fintech &amp; enterprise</h2>
      <app-season part="whistle" />
      <div class="logos-container" #container [attr.tabindex]="still ? 0 : null" [attr.role]="still ? 'group' : null" [attr.aria-label]="still ? 'Companies' : null">
        <div class="logos-track">
          <!-- Two copies of the same train, so the loop has no seam. The second is for the eye only. -->
          @for (copy of [0, 1]; track copy) {
          <div class="logos-slide" [attr.aria-hidden]="copy ? 'true' : null">
            <app-season part="engine" />
            @for (company of companies; track company.name) {
            <div class="logo-wrapper">
              <app-season part="wagon" />
              <!-- No loading="lazy": this is a horizontally-translating marquee, so
                   logos 7-10 sit outside the viewport on the X axis and lazy loading
                   leaves visible gaps until the animation drags them into view.
                   fetchpriority="low" keeps them from competing with critical assets. -->
              <span class="plate" [class.dark]="company.dark"><img [src]="company.logo | media:'logo'" alt="" width="48" height="48" fetchpriority="low" decoding="async"></span>
              <span class="company-name">{{company.name}}</span>
            </div>
            }
            <app-season part="van" />
          </div>
          }
        </div>
      </div>
    </section>
  `,
    styleUrls: ['./company-scroller.component.css'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: false
})
export class CompanyScrollerComponent implements AfterViewInit {
  private container = viewChild.required<ElementRef<HTMLElement>>('container');
  private destroyRef = inject(DestroyRef);

  /** With reduced motion nothing drives the strip, so it becomes something to scroll, and a keyboard has to reach it. */
  protected readonly still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Logos are static assets, not inline SVG strings. They previously lived in
  // IconService as ~21,000 lines of template literals that webpack shipped and the
  // browser parsed as JavaScript on every visit. As files they are cached, fetched
  // in parallel, lazy-loaded below the fold, and gzipped by the CDN.
  companies: Company[] = [
    { name: 'HiedBerg LTD', logo: 'assets/logos/hiedberg.svg' },
    { name: 'Globus Bank Ltd', logo: 'assets/logos/globus.svg' },
    { name: 'Zenith Bank Ltd', logo: 'assets/logos/zenith.svg' },
    { name: 'Conclase Int', logo: 'assets/logos/conclase.svg' },
    { name: 'NIBSS', logo: 'assets/logos/nibss.svg', dark: true },
    { name: 'Guaranty Trust Bank Ltd', logo: 'assets/logos/gtbank.svg' },
    { name: 'Jumbo Sports', logo: 'assets/logos/jumbo.svg' },
    { name: 'Samsky Pay', logo: 'assets/logos/samsky.svg', dark: true },
    { name: 'Upperlink Ltd', logo: 'assets/logos/upperlink.svg' },
    { name: 'Golden Scepter Ltd', logo: 'assets/logos/golden-scepter.svg' }
  ];

  /** The loop itself is CSS. It only runs while the strip is on screen. */
  ngAfterViewInit(): void {
    const el = this.container().nativeElement;
    const seen = new IntersectionObserver(entries => el.classList.toggle('moving', entries[entries.length - 1].isIntersecting), { threshold: 0.1 });
    seen.observe(el);
    this.destroyRef.onDestroy(() => seen.disconnect());
  }
}

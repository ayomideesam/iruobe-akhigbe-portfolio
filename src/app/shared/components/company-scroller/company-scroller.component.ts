// components/company-scroller/company-scroller.component.ts
import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject, viewChild } from '@angular/core';

interface Company {
  name: string;
  logo: string;
}

@Component({
    selector: 'app-company-scroller',
    template: `
    <section class="companies-section">
      <h2 class="section-title">Trusted across fintech &amp; enterprise</h2>
      <app-season part="whistle" />
      <div class="logos-container" #container>
        <div class="logos-track">
          <div class="logos-slide">
            <app-season part="engine" />
            @for (company of companies; track company.name) {
            <div class="logo-wrapper">
              <app-season part="wagon" />
              <div class="company-logo" [attr.aria-label]="company.name">
              <div class="logo-content">
                <!-- No loading="lazy": this is a horizontally-translating marquee, so
                     logos 7-10 sit outside the viewport on the X axis and lazy loading
                     leaves visible gaps until the animation drags them into view.
                     fetchpriority="low" keeps them from competing with critical assets. -->
                <div class="svg-container">
                  <img [src]="company.logo | media:'logo'" [alt]="company.name + ' logo'" width="48" height="48" fetchpriority="low" decoding="async">
                </div>
                <span class="company-name">{{company.name}}</span>
              </div>
              </div>
            </div>
            }
          </div>
          <div class="logos-slide">
            <app-season part="engine" />
            @for (company of companies; track company.name) {
            <div class="logo-wrapper">
              <app-season part="wagon" />
              <div class="company-logo" [attr.aria-label]="company.name">
              <div class="logo-content">
                <div class="svg-container">
                  <img [src]="company.logo | media:'logo'" [alt]="company.name + ' logo'" width="48" height="48" fetchpriority="low" decoding="async">
                </div>
                <span class="company-name">{{company.name}}</span>
              </div>
              </div>
            </div>
            }
          </div>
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

  // Logos are static assets, not inline SVG strings. They previously lived in
  // IconService as ~21,000 lines of template literals that webpack shipped and the
  // browser parsed as JavaScript on every visit. As files they are cached, fetched
  // in parallel, lazy-loaded below the fold, and gzipped by the CDN.
  companies: Company[] = [
    { name: 'HiedBerg LTD', logo: 'assets/logos/hiedberg.svg' },
    { name: 'Globus Bank Ltd', logo: 'assets/logos/globus.svg' },
    { name: 'Zenith Bank Ltd', logo: 'assets/logos/zenith.svg' },
    { name: 'Conclase Int', logo: 'assets/logos/conclase.svg' },
    { name: 'NIBSS', logo: 'assets/logos/nibss.svg' },
    { name: 'Guaranty Trust Bank Ltd', logo: 'assets/logos/gtbank.svg' },
    { name: 'Jumbo Sports', logo: 'assets/logos/jumbo.svg' },
    { name: 'Samsky Pay', logo: 'assets/logos/samsky.svg' },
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

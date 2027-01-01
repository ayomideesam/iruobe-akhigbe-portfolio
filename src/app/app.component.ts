// app.component.ts — Home v2: ambient canvas background + theme host
import { AfterViewInit, Component, DestroyRef, ElementRef, NgZone, ViewChild, effect, inject, ChangeDetectionStrategy } from '@angular/core';
import { NavigationEnd, NavigationError, Router } from '@angular/router';
import { filter, map, skip } from 'rxjs';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ThemeService } from './core/services/theme.service';
import { LoadingService } from './core/services/loading.service';
import { AnalyticsService } from './core/services/analytics.service';
import { LetterField } from './core/ambient/letter-field';
import { lettersShown } from './core/ambient/presence';
import { openFresh } from './core/utils/new-release';
import { uiScale } from './core/utils/ui-scale';
import { SeasonService } from './core/services/season.service';



const isHomeUrl = (url: string) => /^\/(home)?($|[?#])/.test(url);

@Component({
  selector: 'app-root',
  template: `
    <div class="app-shell" [class.festive-season]="season.active()" [class.on-lagoon]="season.active() || season.lagoon()" [class.after-season]="season.lagoon()" [class.over-scene]="season.sceneReady() || season.sceneComing() && isHome()">
      <app-spinner [isLoading]="isSpinner" [text]="loadingText"></app-spinner>

      <!-- Ambient background: aurora blobs + canvas letter-field + cursor spotlight -->
      <div class="ambient" aria-hidden="true">
        <div class="aurora aurora-1"></div>
        <div class="aurora aurora-2"></div>
        <div class="aurora aurora-3"></div>
        <div #spotlight class="spotlight"></div>
      </div>

      <app-season part="stage" />

      <!-- After the scene, so festive dust and confetti drift in front of it. -->
      <canvas #bgCanvas class="letter-canvas" aria-hidden="true"></canvas>

      <!-- First focusable element in the document — WCAG 2.4.1 bypass block. -->
      <a class="skip-link" href="#main-content">Skip to main content</a>

      <app-header></app-header>

      <!-- tabindex="-1" makes <main> a valid programmatic focus target for both
           the skip link and the post-navigation focus reset. -->
      <main id="main-content" tabindex="-1" [class.under-bells]="season.active() && !isHome()">
        <router-outlet></router-outlet>
      </main>

      <app-footer></app-footer>

      <app-season part="sparks" />
      <app-season part="tricks" />

      <app-season part="sound" />
      <a href="https://wa.me/2347038772342" target="_blank" rel="noopener noreferrer"
         class="whatsapp-float" aria-label="Chat on WhatsApp">
        <svg width="26" height="26" viewBox="0 0 24 24">
          <path fill="currentColor" d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.77-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.299.045-.677.063-1.092-.069-.252-.08-.575-.187-.988-.365-1.739-.751-2.874-2.502-2.961-2.617-.087-.116-.708-.94-.708-1.793s.448-1.273.607-1.446c.159-.173.346-.217.462-.217l.332.006c.106.005.249-.04.39.298.144.347.491 1.2.534 1.287.043.087.072.188.014.304-.058.116-.087.188-.173.289l-.26.304c-.087.086-.177.18-.076.354.101.174.449.741.964 1.201.662.591 1.221.774 1.394.86s.274.072.376-.043c.101-.116.433-.506.549-.68.116-.173.231-.145.39-.087s1.011.477 1.184.564.289.13.332.202c.045.072.045.419-.1.824zm-3.423-14.416c-6.627 0-12 5.373-12 12s5.373 12 12 12 12-5.373 12-12-5.373-12-12-12zm.029 18.88c-1.161 0-2.305-.292-3.318-.844l-3.677.964.984-3.595c-.607-1.052-.927-2.246-.926-3.468.001-3.825 3.113-6.937 6.937-6.937 1.856.001 3.598.723 4.907 2.034 1.31 1.311 2.031 3.054 2.03 4.908-.001 3.825-3.113 6.938-6.937 6.938z"/>
        </svg>
        <app-season part="cap" />
      </a>
    </div>
  `,
  styles: [`
    :host { font-family: "Sora", sans-serif; }

    .app-shell {
      position: relative;
      zoom: var(--z, 1); /* large-display scaling, see styles.css */
      min-height: calc(100vh / var(--z, 1));
      background: var(--bg);
      color: var(--tx);
      transition: background 0.45s ease, color 0.45s ease;
      overflow-x: clip;
    }

    /* ── Ambient background layer (behind everything, non-interactive) ── */
    .ambient {
      position: fixed;
      inset: 0;
      z-index: 0;
      pointer-events: none;
      overflow: hidden;
    }

    .aurora {
      position: absolute;
      border-radius: 50%;
      filter: blur(44px);
    }
    .aurora-1 {
      width: 58vw; height: 58vw; left: -16vw; top: -22vw;
      background: radial-gradient(circle, rgba(var(--prr), 0.16), transparent 65%);
    }
    .aurora-2 {
      width: 46vw; height: 46vw; right: -14vw; top: 28vh;
      background: radial-gradient(circle, rgba(var(--acr), 0.10), transparent 65%);
    }
    .aurora-3 {
      width: 52vw; height: 52vw; left: 18vw; bottom: -26vw;
      background: radial-gradient(circle, rgba(var(--prr), 0.12), transparent 65%);
    }

    .letter-canvas {
      position: fixed;
      inset: 0;
      z-index: 0;
      pointer-events: none;
      width: 100%;
      height: 100%;
    }

    .spotlight {
      position: absolute;
      left: 0;
      top: 0;
      width: 540px;
      height: 540px;
      border-radius: 50%;
      background: radial-gradient(circle, rgba(var(--prr), 0.11), transparent 62%);
      transform: translate(calc(50vw / var(--z, 1) - 270px), calc(38vh / var(--z, 1) - 270px));
    }

    main {
      position: relative;
      z-index: 1;
      width: 100%;
    }
    /* <main> is only focusable programmatically; never show a ring on it. */
    main:focus { outline: none; }
    /* Festive days: the bells hang from the nav, so inner pages start a little lower. */
    main.under-bells { padding-top: 76px; box-sizing: border-box; }
    main.under-bells:has(app-resume) { padding-top: 142px; } /* its download buttons sit at the very top */
    @media (max-width: 640px) { /* Two rows of bells, which grow with the screen: see bellPlaces in stage.ts. */
      main.under-bells { padding-top: calc(122px + clamp(0px, 35vw - 144px, 52px)); }
      main.under-bells:has(app-resume) { padding-top: calc(142px + clamp(0px, 35vw - 136px, 60px)); }
    }

    /* Skip link — off-screen until focused, then pinned above the header. */
    .skip-link {
      position: fixed;
      top: 10px;
      left: 50%;
      z-index: 2000;
      display: inline-flex;
      align-items: center;
      padding: 12px 22px;
      border-radius: 12px;
      font: 600 14px Sora, sans-serif;
      text-decoration: none;
      color: var(--btntx);
      background: linear-gradient(135deg, var(--pr), var(--ac));
      box-shadow: 0 14px 34px -10px rgba(var(--prr), 0.7);
      transform: translate(-50%, -220%);
      transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1);
    }
    /* :focus, not just :focus-visible — a skip link is only ever reached by
       keyboard, and the focus-visible heuristic can decline to match depending on
       how focus arrived. Missing it means the link takes focus while staying
       invisible, which is worse than having no skip link at all. */
    .skip-link:focus {
      transform: translate(-50%, 0);
      outline: 2px solid var(--ac);
      outline-offset: 3px;
    }

    /* ── WhatsApp float ── */
    .whatsapp-float {
      position: fixed;
      bottom: 22px;
      right: 22px;
      z-index: 65;
      display: flex;
      align-items: center;
      justify-content: center;
      width: 52px;
      height: 52px;
      border-radius: 50%;
      background: var(--glass2);
      -webkit-backdrop-filter: blur(14px);
      backdrop-filter: blur(14px);
      border: 1px solid rgba(37, 211, 102, 0.45);
      color: #25D366;
      box-shadow: 0 10px 26px -8px rgba(37, 211, 102, 0.45);
      transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .whatsapp-float:hover { transform: scale(1.12); }

    @media (max-width: 600px) {
      .whatsapp-float { bottom: 16px; right: 16px; width: 48px; height: 48px; }
    }
  `],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class AppComponent implements AfterViewInit {
  private themeService = inject(ThemeService);
  private loadingService = inject(LoadingService);
  private ngZone = inject(NgZone);
  private destroyRef = inject(DestroyRef);

  @ViewChild('bgCanvas') canvasRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('spotlight') spotRef!: ElementRef<HTMLDivElement>;

  get isSpinner(): boolean { return this.loadingService.loading(); }
  get loadingText(): string { return this.loadingService.loadingText(); }

  protected readonly season = inject(SeasonService);
  protected readonly isHome = toSignal(
    inject(Router).events.pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd), map(e => isHomeUrl(e.urlAfterRedirects))),
    { initialValue: isHomeUrl(window.location.pathname) }
  );

  private field: LetterField | null = null;

  constructor() {
    inject(AnalyticsService).start();
    inject(Router).events.pipe(filter((e): e is NavigationError => e instanceof NavigationError), takeUntilDestroyed())
      .subscribe(e => openFresh(e.error, e.url));

    // WCAG 2.4.3: after a route change, focus moves to <main> so keyboard and
    // screen-reader users start at the new page's content, not on the old
    // nav link. Skips the first navigation (page load) and never scrolls.
    inject(Router).events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      skip(1),
      takeUntilDestroyed()
    ).subscribe(() => {
      setTimeout(() => document.getElementById('main-content')?.focus({ preventScroll: true }));
    });

    this.destroyRef.onDestroy(() => this.field?.destroy());
    // Only matters for the still picture shown under reduced motion.
    effect(() => { this.themeService.isDarkTheme(); this.season.fieldMood(); this.letterPresence(); this.dotsFrom(); this.field?.redraw(); });
  }

  ngAfterViewInit(): void {
    this.field = new LetterField(this.canvasRef.nativeElement, this.spotRef.nativeElement, {
      dark: () => this.themeService.isDarkTheme(),
      mood: () => this.season.fieldMood(),
      presence: () => this.letterPresence(),
      clearTo: () => this.dotsFrom(),
      scale: uiScale,
      still: window.matchMedia('(prefers-reduced-motion: reduce)').matches
    });
    this.ngZone.runOutsideAngular(() => this.field?.start());
  }

  /** The dots begin where the hero ends. Until Home has drawn its hero, that is the whole window. */
  private dotsFrom(): number {
    if (!this.isHome()) return 0;
    return this.season.hero()?.section.getBoundingClientRect().bottom ?? window.innerHeight;
  }

  private letterPresence(): number {
    return lettersShown({ home: this.isHome(), scene: this.season.sceneReady() || this.season.sceneComing(), scrolled: window.scrollY / window.innerHeight });
  }
}

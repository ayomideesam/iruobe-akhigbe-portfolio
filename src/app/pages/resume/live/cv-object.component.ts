import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, NgZone, computed, inject, input, signal } from '@angular/core';
import { SeasonService } from 'src/app/core/services/season.service';
import { prefersStill, trimsFor } from 'src/app/season/trims';
import { OBJECTS, artFor, awardFor, helloFor, logosFor } from './cv';

const SHAKE = [0, -14, 13, -12, 11, -8, 6, -3, 0].map(a => ({ transform: `rotate(${a}deg)` }));
const HOP = [{ transform: 'none' }, { transform: 'scale(.92, .86)', offset: .18 }, { transform: 'translateY(-15px) rotate(-9deg) scale(1.12)', offset: .5 }, { transform: 'none', offset: .8 }, { transform: 'translateY(-3px)', offset: .9 }, { transform: 'none' }];
/** How each object moves is how the real thing moves. */
const MOVES: Record<string, { frames: Keyframe[]; ms: number }> = {
  phone: { frames: [...SHAKE, ...SHAKE], ms: 1000 },
  pin: { frames: [{ transform: 'none' }, { transform: 'translateY(-26px)', offset: .3, easing: 'ease-in' }, { transform: 'translateY(0) scale(1.14, .82)', offset: .55 }, { transform: 'translateY(-7px)', offset: .75 }, { transform: 'none' }], ms: 700 },
  pdf: { frames: [{ transform: 'translateY(0)' }, { transform: 'translateY(-47%)', offset: .4 }, { transform: 'translateY(-47%) rotate(-3deg)', offset: .7 }, { transform: 'translateY(0)' }], ms: 1300 },
  plane: { frames: [{ transform: 'none' }, { transform: 'translate(24px, -22px) rotate(-7deg)', offset: .22, opacity: 1 }, { transform: 'translate(190px, -120px) rotate(-12deg) scale(.55)', offset: .5, opacity: 0 }, { transform: 'translate(-560px, 40px) rotate(4deg) scale(.6)', offset: .501, opacity: 0 }, { transform: 'translate(-430px, 26px) rotate(3deg) scale(.7)', offset: .6, opacity: 1 }, { transform: 'translate(-60px, -8px) rotate(-3deg)', offset: .92 }, { transform: 'none' }], ms: 3400 },
  gown: { frames: [{ transform: 'none' }, { transform: 'translateY(5px) scale(1.05, .9)', offset: .1 }, { transform: 'translateY(-96px) rotate(200deg)', offset: .48, easing: 'ease-in' }, { transform: 'translateY(0) rotate(360deg) scale(1.08, .88)', offset: .86 }, { transform: 'rotate(360deg)' }], ms: 1250 },
  letter: { frames: [{ transform: 'none' }, { transform: 'translateY(-12px) rotate(-10deg) scale(1.14)', offset: .4 }, { transform: 'translateY(-12px) rotate(6deg) scale(1.14)', offset: .65 }, { transform: 'none' }], ms: 760 },
  rocket: { frames: [{ transform: 'none' }, { transform: 'translate(-5px, 6px)', offset: .16 }, { transform: 'translate(120px, -170px) scale(.7)', offset: .5, opacity: 1, easing: 'step-end' }, { transform: 'translate(-90px, 130px)', offset: .51, opacity: 0 }, { transform: 'translate(-80px, 110px)', offset: .56, opacity: 1, easing: 'ease-out' }, { transform: 'none' }], ms: 1700 },
  naira: { frames: [0, -9, 0, -12, 0, -7, 0].map((y, i) => ({ transform: `translateY(${y}px) scaleX(${i % 2 ? .9 : 1}) rotate(${i % 2 ? -5 : 3}deg)` })), ms: 900 },
  stopwatch: { frames: SHAKE, ms: 700 },
  logo: { frames: [{ transform: 'rotateY(0)' }, { transform: 'rotateY(360deg)' }], ms: 900 }
};

/** One object on one line of the CV, always the thing that line is about, moving the way that thing moves. */
@Component({
  selector: 'app-cv-object',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', '[class]': 'kind() + " " + name()', '[class.on]': 'on()', '[class.festive]': 'season.active()' },
  template: `
    @switch (kind()) {
      @case ('object') {
        @for (art of art(); track art.src) { <img [src]="art.src" alt="" [attr.width]="art.width" [attr.height]="art.height" loading="lazy"> }
      }
      @case ('award') {
        @if (award(); as a) {
          <div class="hang">@for (art of art(); track art.src) { <img [src]="art.src" alt="" [attr.width]="art.width" [attr.height]="art.height" loading="lazy"> }</div>
          @if (a.total && a.label) { <em>{{ a.label(said()) }}</em> }
        }
      }
      @case ('logos') { @for (art of art(); track art.src) { <img [src]="art.src" alt="" [attr.width]="art.width" [attr.height]="art.height" loading="lazy"> } }
      @case ('hello') { @if (hello(); as h) { <q [lang]="h.lang">{{ h.text }}</q> } }
    }
  `,
  styles: `
    :host { position: absolute; z-index: 2; pointer-events: none; }
    img { display: block; width: 100%; height: auto; filter: drop-shadow(0 4px 4px rgba(0, 0, 0, .34)); }

    /* contact details, on the end of their label's line */
    :host(.phone), :host(.pin), :host(.email) { right: 0; top: -17px; width: 40px; }
    :host(.phone) { width: 27px; right: 6px; } :host(.email) { width: 46px; top: -21px; right: -5px; }
    :host(.phone) img, :host(.gown) img { filter: drop-shadow(0 0 1px rgba(255, 255, 255, .9)) drop-shadow(0 4px 4px rgba(0, 0, 0, .34)); }
    /* links, in the margin beside them */
    :host(.linkedin), :host(.browser), :host(.github) { left: -28px; top: 0; width: 25px; }
    @media (max-width: 1100px) { :host(.linkedin), :host(.browser), :host(.github) { left: auto; right: 0; } }
    /* on the heading's rule */
    :host(.scope), :host(.gown) { right: 0; top: -36px; width: 62px; }
    :host(.gown) { width: 72px; top: -28px; }
    :host(.scope) img { transform: rotate(var(--aim, 0deg)); transform-origin: 72% 52%; transition: transform .5s cubic-bezier(.3, 1.5, .5, 1); }
    /* the certificate goes to the course being read */
    :host(.scroll) { left: -45px; top: 44px; width: 38px; transform: translateY(var(--row, 0px)); transition: transform .5s cubic-bezier(.3, 1.4, .5, 1); }
    @media (max-width: 768px) { :host(.scroll) { left: auto; right: 0; top: -26px; transform: none; } }
    :host(.plane) { right: 4px; bottom: calc(100% + 1px); width: 76px; }
    :host(.letter) { right: 14px; bottom: 14px; width: 58px; }
    :host(.pdf) { left: 14px; bottom: 100%; width: 34px; height: 46px; overflow: hidden; }
    :host(.pdf) img { margin-top: 21px; filter: none; }
    :host(.hobby) { position: relative; display: inline-block; width: 20px; height: 15px; margin: 0 7px 0 1px; vertical-align: -2px; z-index: 3; }
    :host(.hobby) img { position: absolute; left: 50%; bottom: -3px; width: 25px; height: 23px; margin-left: -12.5px; object-fit: contain; object-position: 50% 100%; transform-origin: 50% 100%; transition: transform .4s cubic-bezier(.3, 1.9, .5, 1); }
    :host-context(.skill-chip:hover) img, :host(.hobby.on) img { transform: scale(2) rotate(-5deg); }

    :host(.award) { top: -3px; right: 9px; width: 56px; }
    .hang { transform-origin: 50% 0; animation: sway 4.6s ease-in-out infinite; }
    :host-context(.achievement-item:nth-child(even)) .hang { animation-delay: -2s; }
    :host-context(.achievement-item:hover) .hang { animation-play-state: paused; }
    :host(.award.naira) { width: 74px; right: 4px; }
    /* Hung on the object itself, so it never covers the title or the text. */
    em { position: absolute; left: 50%; bottom: -5px; padding: 3px 8px; border-radius: 20px; background: linear-gradient(#ffe7a3, #e9b13c); color: #2b1c00; font: 800 11.5px/1.2 Outfit, Sora, sans-serif; font-variant-numeric: tabular-nums; white-space: nowrap; box-shadow: 0 3px 8px rgba(0, 0, 0, .3); opacity: 0; transform: translateX(-50%) translateY(-12px) scale(.5); transition: opacity .2s, transform .35s cubic-bezier(.3, 1.6, .5, 1); }
    :host(.award.on) em { opacity: 1; transform: translateX(-50%); }

    :host(.logos) { right: 0; top: -21px; display: flex; gap: 5px; perspective: 300px; }
    :host(.logos) img { width: 27px; }
    :host(.logos.festive) img { width: 31px; }

    :host(.hello) { right: 0; bottom: calc(100% - 3px); }
    /* Arial before the system font: Apple's sets the accents on ẹ́ and ọ̀ beside the letter. */
    q { display: block; padding: 7px 12px; border-radius: 14px 14px 3px 14px; background: #fff; color: #0f172a; font: 700 13px/1.3 'Noto Sans', 'Segoe UI', Arial, sans-serif; white-space: nowrap; quotes: none; box-shadow: 0 5px 16px rgba(0, 0, 0, .34); opacity: 0; transform: scale(.3) rotate(8deg); transform-origin: 96% 100%; transition: opacity .15s, transform .4s cubic-bezier(.3, 1.7, .5, 1); }
    :host(.hello.on) q { opacity: 1; transform: none; }
    :host-context(.language-item:has(.playing)) q { opacity: 1; transform: none; } /* the words stay up while they are said */

    @keyframes sway { 0%, 100% { transform: rotate(-4deg); } 50% { transform: rotate(4deg); } }
    @media (prefers-reduced-motion: reduce) { .hang { animation: none; } img, q, em { transition: none !important; } }
    @media print { :host { display: none; } }
  `
})
export class CvObjectComponent implements AfterViewInit {
  readonly kind = input.required<'object' | 'award' | 'logos' | 'hello'>();
  /** The object's name, or the words on the CV that decide what is shown. */
  readonly text = input<string>('');
  protected readonly season = inject(SeasonService);
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;

  protected readonly on = signal(false);
  protected readonly said = signal('0');
  private readonly trims = computed(() => trimsFor(this.season.day()));
  protected readonly object = computed(() => this.kind() === 'object' ? OBJECTS[this.text()] ?? null : null);
  protected readonly award = computed(() => this.kind() === 'award' ? awardFor(this.text()) : null);
  protected readonly art = computed(() => {
    const object = this.object(), award = this.award();
    return (object ? [object.art] : award ? [award.name] : this.kind() === 'logos' ? logosFor(this.text()) : []).map(name => artFor(name, this.season.active()));
  });
  protected readonly hello = computed(() => this.kind() === 'hello' ? helloFor(this.text(), this.trims()?.sparks) : null);
  protected readonly name = computed(() => this.object()?.as ?? this.award()?.name ?? '');

  ngAfterViewInit(): void {
    const object = this.object();
    // app-cv-live has no box of its own, so the element it was placed in is the next one up.
    const place = this.host.closest('app-cv-live')?.parentElement ?? this.host.parentElement;
    const line = (object ? place?.closest<HTMLElement>(object.reach) : place) ?? place;
    if (!line) return;
    this.zone.runOutsideAngular(() => {
      const touch = matchMedia('(hover: none)').matches, stops: (() => void)[] = [];
      const listen = (type: string, run: (e: Event) => void) => { line.addEventListener(type, run); stops.push(() => line.removeEventListener(type, run)); };
      const seen = (run: () => void, threshold: number) => {
        let wait: ReturnType<typeof setTimeout> | undefined;
        const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); wait = setTimeout(run, 350); } }, { threshold, rootMargin: '0px 0px -12% 0px' });
        io.observe(line);
        stops.push(() => { io.disconnect(); clearTimeout(wait); });
      };
      listen('pointerenter', () => this.react(line));
      listen('focusin', () => this.react(line));
      if (!touch) listen('pointerleave', () => this.on.set(false));
      // A finger has no hover, so there each one plays once as it arrives. The aeroplane does so for everyone.
      if (touch || object?.as === 'plane') seen(() => this.react(line), .8);
      if (object?.items) listen('pointerover', e => this.follow(line, e.target as Element, object.items!));
      this.destroyRef.onDestroy(() => stops.forEach(stop => stop()));
    });
  }

  private react(line: HTMLElement): void {
    this.on.set(true);
    const award = this.award(), name = this.name(), still = prefersStill();
    if (award?.total) this.countUp(award.total, still);
    if (still) return;
    const imgs = [...this.host.querySelectorAll('img')], move = MOVES[this.kind() === 'logos' ? 'logo' : name];
    if (name !== 'scope' && name !== 'hobby') imgs.forEach((img, i) => {
      if (img.getAnimations?.().some(a => a.playState === 'running' && !(a instanceof CSSTransition))) return;
      img.animate(move?.frames ?? HOP, { duration: move?.ms ?? 620, delay: i * 90, easing: 'ease-in-out' });
    });
    if (this.kind() === 'hello') this.dots(line);
    if (award?.flies.length) this.throwBits(award.flies);
    if (name === 'shield') this.shine();
  }

  private countUp(total: number, still: boolean): void {
    if (still) { this.said.set(String(total)); return; }
    const start = performance.now(), tick = (now: number) => {
      if (!this.on()) return;
      const t = Math.min(1, (now - start) / 900);
      this.said.set(String(Math.round(total * (1 - (1 - t) ** 3))));
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /** The proficiency dots light up one after another, as many as the CV already fills. */
  private dots(line: HTMLElement): void {
    const colours = this.trims()?.bulbs ?? ['#60a5fa', '#a78bfa', '#34d399', '#fbbf24', '#f472b6'];
    line.querySelectorAll<HTMLElement>('.proficiency-dot.filled, .proficiency-dot.half').forEach((dot, i) => {
      const c = colours[i % colours.length];
      dot.animate([{}, { transform: 'scale(2.1)', backgroundColor: c, boxShadow: `0 0 14px 4px ${c}`, offset: .3 }, { transform: 'scale(1.35)', backgroundColor: c, boxShadow: `0 0 10px 2px ${c}`, offset: .8 }, {}], { duration: 1700, delay: i * 110, easing: 'ease-out' });
    });
  }

  private follow(line: HTMLElement, target: Element, items: string): void {
    const item = target.closest<HTMLElement>(items);
    if (!item) return;
    if (this.name() === 'scope') {
      const rows = [...line.querySelectorAll(items)];
      this.host.style.setProperty('--aim', `${-34 - rows.indexOf(item) * 9}deg`);
    } else {
      const first = line.querySelector<HTMLElement>(items);
      this.host.style.setProperty('--row', `${item.offsetTop - (first?.offsetTop ?? 0)}px`);
    }
  }

  private shine(): void {
    const ring = document.createElement('b');
    ring.style.cssText = 'position:absolute;left:50%;top:50%;width:70px;height:70px;margin:-35px;border-radius:50%;border:3px solid #7db4ff;opacity:0';
    this.host.append(ring);
    ring.animate([{ transform: 'scale(.4)', opacity: .9 }, { transform: 'scale(3.4)', opacity: 0 }], { duration: 900, iterations: 2, easing: 'ease-out' }).onfinish = () => ring.remove();
  }

  private throwBits(flies: readonly string[]): void {
    if (this.host.querySelectorAll('b').length > 8) return;
    for (let i = 0; i < 9; i++) {
      const bit = document.createElement('b'), away = 26 + Math.random() * 150, down = 30 + Math.random() * 90;
      bit.textContent = flies[i % flies.length];
      bit.style.cssText = `position:absolute;left:40%;top:34px;font:800 ${12 + Math.random() * 7}px/1 Sora,sans-serif;color:${i % 2 ? '#e0a21b' : '#2fae66'};opacity:0`;
      this.host.append(bit);
      bit.animate([{ transform: 'scale(.3)', opacity: 0 }, { transform: `translate(${-away * .55}px, ${-16 - Math.random() * 18}px) rotate(${Math.random() * 90 - 45}deg)`, opacity: 1, offset: .35 }, { transform: `translate(${-away}px, ${down}px) rotate(${Math.random() * 260 - 130}deg)`, opacity: 0 }], { duration: 1200 + Math.random() * 600, delay: i * 40, easing: 'cubic-bezier(.2, .7, .5, 1)' }).onfinish = () => bit.remove();
    }
  }
}

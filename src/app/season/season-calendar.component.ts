import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, NgZone, computed, inject, signal } from '@angular/core';
import { SeasonService } from '../core/services/season.service';
import { prefersStill } from './trims';

export const LEAVES: readonly { day: string; month: string; date: number; note: string }[] = [
  { day: '2026-12-29', month: 'DEC', date: 29, note: 'Change freeze' },
  { day: '2026-12-30', month: 'DEC', date: 30, note: 'Detty December' },
  { day: '2026-12-31', month: 'DEC', date: 31, note: 'Crossover night' },
  { day: '2027-01-01', month: 'JAN', date: 1, note: 'Happy New Year' },
  { day: '2027-01-02', month: 'JAN', date: 2, note: 'Leftover rice' },
  { day: '2027-01-03', month: 'JAN', date: 3, note: 'Iron the shirt' },
  { day: '2027-01-04', month: 'JAN', date: 4, note: 'Work resumes' },
  { day: '2027-01-05', month: 'JAN', date: 5, note: 'Let’s talk' }
];

/** A tear-off calendar in place of the calendar icon. It opens on today; every visit tears a day away. */
@Component({
  selector: 'app-season-calendar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
  template: `
    <div class="leaf under"><b>{{ next().month }}</b><strong>{{ next().date }}</strong><em>{{ next().note }}</em></div>
    <div class="leaf top"><b>{{ leaf().month }}</b><strong>{{ leaf().date }}</strong><em>{{ leaf().note }}</em></div>
    <span></span><span></span>
  `,
  styles: `
    :host { position: absolute; inset: 0; display: block; }
    .leaf { position: absolute; inset: 0; display: grid; grid-template-rows: 21px 1fr 20px; justify-items: center; align-items: center; border-radius: 9px; overflow: hidden; background: linear-gradient(#fffdf6, #f3ead6); color: #1b1f33; box-shadow: 0 7px 16px -6px rgba(0, 0, 0, .55), 0 2px 0 #d8ccb0, 0 4px 0 #efe6d0; transform-origin: 0 0; }
    b { width: 100%; padding-top: 3px; background: #c81e2c; color: #fff; font: 800 11px/18px Outfit, sans-serif; letter-spacing: .16em; text-align: center; }
    strong { font: 800 40px/1 Outfit, sans-serif; letter-spacing: -.03em; }
    em { padding-bottom: 3px; font: 600 9.5px/1 Sora, sans-serif; white-space: nowrap; }
    span { position: absolute; top: -5px; left: 24%; width: 5px; height: 13px; border-radius: 3px; background: linear-gradient(90deg, #f7f7fb, #7f869c); box-shadow: 0 1px 2px rgba(0, 0, 0, .5); }
    span + span { left: auto; right: 24%; }
    @media print { :host { display: none; } }
  `
})
export class SeasonCalendarComponent implements AfterViewInit {
  private readonly season = inject(SeasonService);
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly torn = signal(0);
  /** From today to 5 January, then round again. */
  private readonly days = computed(() => { const from = LEAVES.findIndex(l => l.day === this.season.day()); return LEAVES.slice(Math.max(0, from)); });
  protected readonly leaf = computed(() => this.days()[this.torn() % this.days().length]);
  protected readonly next = computed(() => this.days()[(this.torn() + 1) % this.days().length]);

  ngAfterViewInit(): void {
    const card = this.host.closest('.schedule-card');
    if (!card || prefersStill()) return;
    this.zone.runOutsideAngular(() => {
      const tear = () => this.tear();
      card.addEventListener('pointerenter', tear);
      this.host.addEventListener('click', tear);
      const seen = new IntersectionObserver(([e]) => { if (e.isIntersecting) { seen.disconnect(); setTimeout(tear, 700); } }, { threshold: .8 });
      if (matchMedia('(hover: none)').matches) seen.observe(this.host);
      this.destroyRef.onDestroy(() => { card.removeEventListener('pointerenter', tear); this.host.removeEventListener('click', tear); seen.disconnect(); });
    });
  }

  /** A copy of the top leaf is torn off, so the calendar itself is ready for the next one at once. */
  private tear(): void {
    const top = this.host.querySelector<HTMLElement>('.top'), gone = top?.cloneNode(true) as HTMLElement | undefined;
    if (!top || !gone || this.host.querySelectorAll('.gone').length > 3) return;
    gone.classList.add('gone');
    this.host.append(gone);
    this.torn.update(n => n + 1);
    const side = 90 + Math.random() * 90;
    gone.animate([
      { transform: 'none', opacity: 1 },
      { transform: 'rotate(-13deg) translate(4px, 5px)', opacity: 1, offset: .2, easing: 'ease-in' },
      { transform: `translate(${side * .5}px, 34px) rotate(24deg)`, opacity: 1, offset: .55 },
      { transform: `translate(${side}px, 150px) rotate(${50 + Math.random() * 50}deg)`, opacity: 0 }
    ], { duration: 1150, easing: 'ease-out' }).onfinish = () => gone.remove();
  }
}

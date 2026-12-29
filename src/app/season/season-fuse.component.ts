import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, NgZone, inject, viewChild } from '@angular/core';
import { SeasonService } from '../core/services/season.service';
import { uiScale } from '../core/utils/ui-scale';
import { prefersStill } from './trims';

/** How far the fuse has burnt: from its top reaching the reading line to its end reaching it. */
export function burnt(top: number, length: number, line: number): number {
  return length > 0 ? Math.max(0, Math.min(1, (line - top) / length)) : 0;
}

/** The process timeline is a fuse. Reading down burns it, and the last step, launch, is a rocket. */
@Component({
  selector: 'app-season-fuse',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
  template: `<span class="cord"></span><span class="burnt" #trail></span><span class="flame" #flame></span><span class="rocket" #rocket></span>`,
  styles: `
    :host { position: absolute; left: 23px; top: 23px; width: 0; pointer-events: none; }
    span { position: absolute; }
    .cord, .burnt { left: -2px; top: 0; width: 4px; height: 100%; border-radius: 2px; }
    .cord { background: repeating-linear-gradient(160deg, #b98a4a 0 4px, #7d5526 4px 8px); }
    .burnt { background: linear-gradient(#ffc94d, #ff7a2f); box-shadow: 0 0 14px rgba(255, 140, 50, .7); transform: scaleY(0); transform-origin: 50% 0; transition: transform .2s linear; }
    .flame { left: -17px; top: -17px; width: 34px; height: 34px; opacity: 0; transition: transform .2s linear, opacity .2s; }
    .flame::before { content: ''; position: absolute; inset: 0; background: conic-gradient(from 0deg, transparent 0 4%, #fff3c4 5% 7%, transparent 8% 17%, #ffc94d 18% 20%, transparent 21% 33%, #fff 34% 36%, transparent 37% 48%, #ff9f43 49% 51%, transparent 52% 66%, #fff3c4 67% 69%, transparent 70% 82%, #ffc94d 83% 85%, transparent 86%); -webkit-mask: radial-gradient(closest-side, #000 25%, transparent); mask: radial-gradient(closest-side, #000 25%, transparent); animation: fizz .5s steps(5) infinite; }
    .flame::after { content: ''; position: absolute; inset: 11px; border-radius: 50%; background: #fff; box-shadow: 0 0 14px 5px #ffb03a; }
    .rocket { left: -5px; bottom: -16px; z-index: 3; width: 10px; height: 32px; border-radius: 6px 6px 2px 2px; opacity: 0; background: repeating-linear-gradient(45deg, #e2293b 0 5px, #fff 5px 10px); }
    .rocket::after { content: ''; position: absolute; left: 1px; right: 1px; top: 100%; height: 70px; background: linear-gradient(#fff3c4, #ff9f43 30%, transparent); border-radius: 0 0 50% 50%; }
    @keyframes fizz { to { transform: rotate(150deg); } }
    @media print { :host { display: none; } }
  `
})
export class SeasonFuseComponent implements AfterViewInit {
  private readonly season = inject(SeasonService);
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly trail = viewChild.required<ElementRef<HTMLElement>>('trail');
  private readonly flame = viewChild.required<ElementRef<HTMLElement>>('flame');
  private readonly rocket = viewChild.required<ElementRef<HTMLElement>>('rocket');

  private launched = false;
  private wait: ReturnType<typeof setTimeout> | undefined;
  private readonly still = prefersStill();

  ngAfterViewInit(): void {
    this.zone.runOutsideAngular(() => {
      const scrolled = () => { this.wait ??= setTimeout(() => { this.wait = undefined; this.burn(); }, 100); };
      addEventListener('scroll', scrolled, { passive: true });
      addEventListener('resize', scrolled, { passive: true });
      this.destroyRef.onDestroy(() => { removeEventListener('scroll', scrolled); removeEventListener('resize', scrolled); clearTimeout(this.wait); });
      this.burn(true);
    });
  }

  private burn(first = false): void {
    const badges = this.host.closest('.proc-wrap')?.querySelectorAll('.proc-badge'), last = badges?.[badges.length - 1];
    if (!last) return;
    const top = this.host.getBoundingClientRect().top, end = last.getBoundingClientRect(), length = end.top + end.height / 2 - top, own = Math.round(length / uiScale());
    this.host.style.height = `${own}px`;
    const at = this.still ? 1 : burnt(top, length, innerHeight * .62);
    this.trail().nativeElement.style.transform = `scaleY(${at})`;
    this.flame().nativeElement.style.transform = `translateY(${at * own}px)`;
    this.flame().nativeElement.style.opacity = at > 0 && at < 1 ? '1' : '0';
    if (at < .9) this.launched = false;
    else if (at === 1 && !this.launched) {
      this.launched = true;
      if (!first && !this.still && end.top > 0) this.launch(end);
    }
  }

  private launch(from: DOMRect): void {
    const rise = Math.min(from.top - 110, 380), drift = 34, z = uiScale();
    if (rise < 80) return;
    this.rocket().nativeElement.animate([
      { transform: 'translate(0, 0)', opacity: 1 },
      { transform: `translate(${drift * .2 / z}px, ${-rise * .3 / z}px) rotate(3deg)`, opacity: 1, offset: .45 },
      { transform: `translate(${drift / z}px, ${-rise / z}px) rotate(8deg)`, opacity: 1 }
    ], { duration: 850, easing: 'cubic-bezier(.5, 0, .8, .6)' }).onfinish = () => {
      const end = this.host.getBoundingClientRect();
      this.season.bursts.set({ x: end.left + drift, y: end.bottom - rise });
    };
  }
}

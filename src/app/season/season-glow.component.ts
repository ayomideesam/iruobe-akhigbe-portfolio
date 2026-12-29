import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, NgZone, inject } from '@angular/core';
import { SeasonService } from '../core/services/season.service';
import { trimsFor } from './trims';

/** Sweeping over a skill switches it on and it stays on. A whole tier alight sets off a burst. Draws nothing itself. */
@Component({ selector: 'app-season-glow', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush, template: '', host: { 'aria-hidden': 'true' } })
export class SeasonGlowComponent implements AfterViewInit {
  private readonly season = inject(SeasonService);
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;

  ngAfterViewInit(): void {
    const list = this.host.closest('.skills-list'), colours = trimsFor(this.season.day())?.bulbs ?? [];
    if (!list || !colours.length) return;
    let n = 0;
    const light = (e: Event) => {
      const chip = (e.target as Element).closest<HTMLElement>('.skill-chip');
      if (!chip || chip.classList.contains('lit')) return;
      chip.style.setProperty('--lit', colours[n++ % colours.length]);
      chip.classList.add('lit');
      const tier = chip.closest('.skill-tier');
      if (!tier || tier.querySelector('.skill-chip:not(.lit)')) return;
      const { left, width, top } = tier.getBoundingClientRect();
      this.season.bursts.set({ x: left + width / 2, y: top + 10 });
    };
    this.zone.runOutsideAngular(() => { list.addEventListener('pointerover', light); list.addEventListener('click', light); });
    this.destroyRef.onDestroy(() => { list.removeEventListener('pointerover', light); list.removeEventListener('click', light); });
  }
}

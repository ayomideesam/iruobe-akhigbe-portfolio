import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, NgZone, inject, signal, viewChild } from '@angular/core';
import { prefersStill } from 'src/app/season/trims';

/** The figure that says there are no bugs: the one that reads exactly 0. */
export function zeroIn(strip: Element | null): HTMLElement | null {
  return Array.from(strip?.querySelectorAll<HTMLElement>('.stat-value') ?? []).find(value => value.textContent?.trim() === '0') ?? null;
}

/** A ladybird tries to settle beside "0 post-launch bugs". The zero hops and knocks it off the line, every time. */
@Component({
  selector: 'app-chased-bug',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <img #bug src="assets/icons/ladybird.webp" alt="" width="133" height="72">
    <span #word class="word" aria-hidden="true">Not here!</span>
    @if (ready()) { <button type="button" [style.left.px]="box().left" [style.top.px]="box().top" [style.width.px]="box().width" [style.height.px]="box().height" aria-label="Send a bug to the zero" title="Send a bug" (click)="send()"></button> }
  `,
  styles: `
    :host { position: absolute; inset: 0; pointer-events: none; }
    img { position: absolute; left: 0; top: 0; width: 34px; height: auto; opacity: 0; }
    .word { position: absolute; left: 0; top: 0; padding: 4px 9px; border-radius: 10px 10px 10px 2px; background: #e11d48; color: #fff; font: 700 11.5px/1.2 Sora, sans-serif; white-space: nowrap; opacity: 0; }
    button { position: absolute; padding: 0; border: 0; border-radius: 12px; background: transparent; cursor: pointer; pointer-events: auto; }
    button:focus-visible { outline: 2px solid var(--pr); outline-offset: 2px; }
  `
})
export class ChasedBugComponent implements AfterViewInit {
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);
  private readonly bug = viewChild.required<ElementRef<HTMLElement>>('bug');
  private readonly word = viewChild.required<ElementRef<HTMLElement>>('word');

  protected readonly ready = signal(false);
  protected readonly box = signal({ left: 0, top: 0, width: 0, height: 0 });
  private zero: HTMLElement | null = null;
  private busy = false;
  private moves: Animation[] = [];

  ngAfterViewInit(): void {
    const strip = this.host.closest<HTMLElement>('.stats-strip');
    this.zero = zeroIn(strip);
    if (!strip || !this.zero || prefersStill() || typeof strip.animate !== 'function' || typeof IntersectionObserver !== 'function') return;
    this.zone.runOutsideAngular(() => {
      const sized = new ResizeObserver(() => this.measure());
      sized.observe(strip);
      const seen = new IntersectionObserver(entries => {
        if (!entries.at(-1)!.isIntersecting) return;
        seen.disconnect();
        void this.send();
      }, { threshold: .9 });
      seen.observe(strip);
      this.destroyRef.onDestroy(() => { sized.disconnect(); seen.disconnect(); this.moves.forEach(move => move.cancel()); });
    });
  }

  private measure(): void {
    const stat = this.zero?.parentElement;
    if (!stat) return;
    this.box.set({ left: stat.offsetLeft, top: stat.offsetTop, width: stat.offsetWidth, height: stat.offsetHeight });
    this.ready.set(true);
  }

  protected async send(): Promise<void> {
    if (this.busy || !this.zero) return;
    this.busy = true;
    this.measure();
    const { left, top, width } = this.box(), bug = this.bug().nativeElement, word = this.word().nativeElement;
    // It walks in from the left on the level of the figure's feet, and never crosses the figures beside it on the same row.
    const floor = this.zero.offsetTop + this.zero.offsetHeight - bug.offsetHeight - 5, from = left - 30, to = left + width / 2 - bug.offsetWidth - 12;
    const steps = Array.from({ length: 13 }, (_, i) => ({ transform: `translate(${from + (to - from) * i / 12}px, ${floor}px) rotate(${i % 2 ? 2.5 : -2.5}deg)`, opacity: i ? 1 : 0 }));
    await this.run(bug, steps, { duration: 2300, easing: 'linear' });
    await this.run(bug, [{ transform: `translate(${to}px, ${floor}px)`, opacity: 1 }, { transform: `translate(${to}px, ${floor}px)`, opacity: 1 }], { duration: 420 });
    void this.run(this.zero, [{ transform: 'none' }, { transform: 'translate(6px, 0) scale(1.05, .92)', offset: .2 }, { transform: 'translate(-24px, -15px) rotate(-22deg)', offset: .48 }, { transform: 'translate(-4px, 0) scale(1.08, .9)', offset: .72 }, { transform: 'none' }], { duration: 760, easing: 'ease-in-out' });
    void this.run(word, [{ opacity: 0, transform: `translate(${left + width / 2 + 14}px, ${floor - 4}px) scale(.5)` }, { opacity: 1, transform: `translate(${left + width / 2 + 14}px, ${floor - 18}px)`, offset: .16 }, { opacity: 1, transform: `translate(${left + width / 2 + 14}px, ${floor - 18}px)`, offset: .82 }, { opacity: 0, transform: `translate(${left + width / 2 + 14}px, ${floor - 24}px)` }], { duration: 1900, delay: 280, easing: 'ease-out' });
    await this.run(bug, [{ transform: `translate(${to}px, ${floor}px)`, opacity: 1 }, { transform: `translate(${to - 46}px, ${floor - 44}px) rotate(-200deg)`, opacity: 1, offset: .45 }, { transform: `translate(${to - 84}px, ${floor + 26}px) rotate(-430deg)`, opacity: 0 }], { duration: 950, delay: 300, easing: 'ease-out' });
    setTimeout(() => this.busy = false, 900);
  }

  private async run(on: HTMLElement, frames: Keyframe[], timing: KeyframeAnimationOptions): Promise<void> {
    const move = on.animate(frames, timing);
    this.moves = [...this.moves.filter(m => m.playState === 'running'), move];
    await move.finished.catch(() => undefined);
  }
}

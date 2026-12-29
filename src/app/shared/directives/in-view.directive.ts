import { Directive, ElementRef, NgZone, OnDestroy, OnInit, inject, output } from '@angular/core';

/** Adds `in-view` once, the first time enough of the element is on screen to be worth animating. The stylesheet does the rest. */
@Directive({ selector: '[appInView]', standalone: true })
export class InViewDirective implements OnInit, OnDestroy {
  /** The same moment, for a component that has something to start. */
  readonly seen = output<void>();
  private readonly el: HTMLElement = inject(ElementRef).nativeElement;
  private readonly zone = inject(NgZone);
  private watcher?: IntersectionObserver;

  ngOnInit(): void {
    // Without an observer the finished state is the safe one: nothing may stay hidden.
    if (typeof IntersectionObserver === 'undefined') return this.show();
    this.zone.runOutsideAngular(() => {
      this.watcher = new IntersectionObserver(entries => {
        if (!entries.some(e => e.isIntersecting)) return;
        this.show();
        this.watcher?.disconnect();
      }, { threshold: .35 });
      this.watcher.observe(this.el);
    });
  }

  private show(): void {
    this.el.classList.add('in-view');
    this.seen.emit();
  }

  ngOnDestroy(): void { this.watcher?.disconnect(); }
}

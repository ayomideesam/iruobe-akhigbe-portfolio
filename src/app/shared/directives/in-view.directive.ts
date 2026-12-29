import { Directive, ElementRef, NgZone, OnDestroy, OnInit, inject } from '@angular/core';

/** Adds `in-view` once, the first time enough of the element is on screen to be worth animating. The stylesheet does the rest. */
@Directive({ selector: '[appInView]', standalone: true })
export class InViewDirective implements OnInit, OnDestroy {
  private readonly el: HTMLElement = inject(ElementRef).nativeElement;
  private readonly zone = inject(NgZone);
  private seen?: IntersectionObserver;

  ngOnInit(): void {
    // Without an observer the finished state is the safe one: nothing may stay hidden.
    if (typeof IntersectionObserver === 'undefined') { this.el.classList.add('in-view'); return; }
    this.zone.runOutsideAngular(() => {
      this.seen = new IntersectionObserver(entries => {
        if (!entries.some(e => e.isIntersecting)) return;
        this.el.classList.add('in-view');
        this.seen?.disconnect();
      }, { threshold: .35 });
      this.seen.observe(this.el);
    });
  }

  ngOnDestroy(): void { this.seen?.disconnect(); }
}

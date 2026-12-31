import { uiScale } from 'src/app/core/utils/ui-scale';

/** Where a pinned section stands below the nav, and how much of its own top padding it may tuck behind it on a short screen. */
const NAV = 96, CLEAR = 50;
/** Part of the way at each end where the cards rest, so that a visitor sees the first and the last one stand still. */
const REST_IN = .05, REST_OUT = .08;
/** Milliseconds for the cards to close about two thirds of the distance to where the page has gone. */
const TRAIL = 120;

/** How far along the cards are, 0 to 1, once the page has gone `gone` of the `runway` it has while the section is held. */
export const pinProgress = (gone: number, runway: number): number =>
  runway > 0 ? Math.min(1, Math.max(0, (gone / runway - REST_IN) / (1 - REST_IN - REST_OUT))) : 0;

/** The other way round: how far the page has to go for the cards to be this far along. */
export const pinDistance = (progress: number, runway: number): number => runway * (REST_IN + Math.min(1, Math.max(0, progress)) * (1 - REST_IN - REST_OUT));

/** One frame closer to `to`. By time and not by frame, so that it feels the same at 60 and at 120 Hz. */
export const follow = (at: number, to: number, ms: number): number => at + (to - at) * (1 - Math.exp(-ms / TRAIL));

export const pinTop = (view: number, tall: number, padding: number): number => Math.max(NAV - Math.max(0, padding - CLEAR), Math.min(NAV, view - tall - 12));

export interface PinScroll {
  /** Moves by whole cards, and says whether it did: only while the page drives them. */
  step(cards: number): boolean;
  destroy(): void;
}

/**
 * The page's own scroll drives a row of cards sideways while their section is held in place (position: sticky).
 * Nothing is prevented, so trackpads, PageDown and the scrollbar all work. Large screens with a mouse only: a finger
 * swipes the row itself. The row must not snap while it is driven, because the browser then moves every written
 * position to the nearest whole card (`.t-pin-active .t-track`).
 */
export function pinScroll(wrap: HTMLElement, inner: HTMLElement, track: HTMLElement, on: { active(yes: boolean): void; passed(dir: 'prev' | 'next'): void }): PinScroll {
  const abort = new AbortController(), listen = { signal: abort.signal, passive: true };
  const wide = matchMedia('(min-width: 1025px) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  const travel = () => track.scrollWidth - track.clientWidth;
  const card = () => { const c = track.querySelectorAll<HTMLElement>('.t-card'); return c.length > 1 ? c[1].offsetLeft - c[0].offsetLeft : track.clientWidth; };
  let active = false, top = NAV, raf = 0, last = 0, at = 0, seen = 0;

  const measure = () => {
    active = wide.matches && travel() > 0;
    on.active(active);
    if (!active) { wrap.style.height = inner.style.top = ''; return; }
    const view = innerHeight / uiScale();
    top = pinTop(view, inner.offsetHeight, parseFloat(getComputedStyle(inner).paddingTop) || 0);
    inner.style.top = `${top}px`;
    wrap.style.height = `${inner.offsetHeight + Math.min(Math.max(travel(), 300), view * 1.3)}px`;
    wake();
  };

  // The box is in visual px, offsets are in layout px: both go to layout px.
  const goal = () => pinProgress(top - wrap.getBoundingClientRect().top / uiScale(), wrap.offsetHeight - inner.offsetHeight) * travel();

  const glide = (now: number) => {
    raf = 0;
    if (!active) return;
    const to = goal(), ms = last ? Math.min(50, now - last) : 16;
    last = now;
    at = Math.abs(to - at) < .4 ? to : follow(at, to, ms);
    track.scrollLeft = at;
    const index = Math.round(at / card());
    if (index !== seen) { on.passed(index > seen ? 'next' : 'prev'); seen = index; }
    if (at !== to) raf = requestAnimationFrame(glide);
  };
  const wake = () => {
    if (raf || !active) return;
    last = 0;
    at = Math.abs(track.scrollLeft - at) > 2 ? track.scrollLeft : at; // it was swiped by hand since
    raf = requestAnimationFrame(glide);
  };

  const sizes = new ResizeObserver(() => measure());
  sizes.observe(inner);
  addEventListener('scroll', wake, listen);
  addEventListener('resize', measure, listen);
  wide.addEventListener('change', measure, listen);

  return {
    step(cards) {
      if (!active) return false;
      const runway = wrap.offsetHeight - inner.offsetHeight, gone = top - wrap.getBoundingClientRect().top / uiScale(), whole = Math.round(goal() / card()) + cards;
      scrollBy({ top: (pinDistance(whole * card() / travel(), runway) - gone) * uiScale(), behavior: 'smooth' });
      return true;
    },
    destroy() { abort.abort(); sizes.disconnect(); cancelAnimationFrame(raf); }
  };
}

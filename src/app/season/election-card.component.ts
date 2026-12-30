import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject, input, output, signal, viewChild } from '@angular/core';
import { uiScale } from '../core/utils/ui-scale';

/** Nigerians elect a president on this day. */
export const ELECTION_DAY = '2027-01-16';
const WIDTH = 312, TALL = 380;

/** Whole days from a `YYYY-MM-DD` day to the election. */
export function daysToVote(day: string): number {
  return Math.max(0, Math.round((Date.parse(ELECTION_DAY) - Date.parse(day)) / 864e5));
}

/** A box in the window, in CSS pixels as the pointer sees them. */
export type Anchor = Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>;

/**
 * What a campaign buoy or flag has to say. The things themselves are painted on a canvas, so the scene
 * tells the card when a mouse rests on one. A tap opens the same card as a sheet, a key press opens it in place.
 */
@Component({
  selector: 'app-election-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'dismiss()' },
  template: `
    <div #card class="card" popover="manual" role="group" aria-label="Nigeria votes on Saturday 16 January 2027" [class.sheet]="sheet()" [class.inked]="inked()"
      (toggle)="toggled($event)" (pointerenter)="hold()" (pointerleave)="over(null)" (focusout)="blurred($event)">
      @if (open()) {
        <img class="hand" src="assets/season/voter-hand.webp" alt="" width="330" height="611">
        <p class="cry">Naija, this is our country. Let’s take it back.</p>
        <p class="date"><b>16</b><span>January 2027<br>Saturday</span></p>
        <p class="left">{{ left() }}</p>
        <button type="button" class="slip" (click)="ink()" [attr.aria-pressed]="inked()">
          <span class="box" aria-hidden="true"><img src="assets/season/thumbprint.webp" alt="" width="128" height="164"></span>
          <span aria-live="polite">{{ inked() ? 'Sharp! Now do it for real on the 16th.' : 'Press your thumb here to practise.' }}</span>
          @if (inked()) { @for (c of confetti; track $index) { <i aria-hidden="true" [style.--x]="c.x + 'px'" [style.--y]="c.y + 'px'" [style.--r]="c.r + 'deg'" [class.white]="c.white"></i> } }
        </button>
        <p class="acts">
          <a href="https://cvr.inecnigeria.org/pu" target="_blank" rel="noopener noreferrer">Find your polling unit</a>
          @if (sheet()) { <button type="button" (click)="close()">Close</button> }
        </p>
      }
    </div>
  `,
  styles: `
    :host { display: contents; }
    .card { box-sizing: border-box; width: ${WIDTH}px; margin: 0; padding: 20px 18px 8px; overflow: hidden; pointer-events: auto; text-align: left; color: #fff; border: 1px solid rgba(255, 255, 255, .2); border-radius: 22px;
      background: radial-gradient(90% 62% at 82% 26%, #0a8a50, transparent 70%), linear-gradient(#056b3f, #02381f); box-shadow: 0 30px 70px -18px rgba(0, 0, 0, .7), 0 0 60px -22px #12c074; }
    .card:popover-open { position: fixed; right: auto; animation: rise .42s cubic-bezier(.2, 1.3, .4, 1); }
    p { margin: 0; }
    .hand { position: absolute; right: 25px; top: 14px; width: 128px; height: auto; transform-origin: 50% 100%; animation: up .7s cubic-bezier(.2, 1.35, .4, 1) .06s backwards, cheer 2.8s ease-in-out .8s infinite; }
    .cry { position: relative; width: 158px; font: 700 21px/1.18 Outfit, sans-serif; text-wrap: balance; }
    .date { position: relative; display: flex; align-items: center; gap: 8px; margin-top: 16px; font: 500 12.5px/1.45 Sora, sans-serif; }
    .date b { font: 800 57px/.88 Outfit, sans-serif; letter-spacing: -.04em; }
    .left { position: relative; width: 150px; margin-top: 10px; font: 600 13px/1.4 Sora, sans-serif; color: #e2ffef; text-wrap: balance; }
    /* The slip covers the end of the sleeve, so the arm comes up from behind it. */
    .slip { position: relative; display: flex; align-items: center; gap: 14px; box-sizing: border-box; width: 100%; min-height: 92px; margin-top: 18px; padding: 10px 14px 10px 10px; border: 0; border-radius: 10px; background: #fff; color: #12251b; font: 600 14px/1.4 Sora, sans-serif; text-align: left; cursor: pointer; box-shadow: 0 -10px 24px -10px rgba(0, 30, 16, .6); transition: transform .3s cubic-bezier(.3, 1.8, .5, 1); }
    .slip:hover { transform: translateY(-2px); } .slip:active { transform: scale(.98); }
    .box { flex: none; display: grid; place-items: center; width: 62px; height: 72px; box-sizing: border-box; border: 2px solid #12251b; border-radius: 4px; }
    .box img { width: 46px; height: auto; opacity: .13; transform: rotate(-9deg); }
    .slip:hover .box img { opacity: .3; }
    .inked .box img, .inked .slip:hover .box img { opacity: 1; animation: stamp .36s cubic-bezier(.3, 1.5, .5, 1); }
    .slip i { position: absolute; left: 41px; top: 46px; width: 7px; height: 11px; border-radius: 1px; background: #008751; opacity: 0; pointer-events: none; animation: burst 1.1s cubic-bezier(.1, .7, .3, 1) .12s; }
    .slip i.white { background: #fff; box-shadow: 0 0 0 1px #0a7a4a; }
    .acts { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: 4px; }
    .acts a { display: inline-flex; align-items: center; min-height: 44px; color: #fff; font: 600 13px/1.3 Sora, sans-serif; text-decoration: underline; text-decoration-color: rgba(255, 255, 255, .5); text-underline-offset: 4px; }
    .acts a:hover { text-decoration-color: #fff; }
    .acts button { min-height: 44px; padding: 0 20px; border: 1px solid rgba(255, 255, 255, .45); border-radius: 99px; background: none; color: #fff; font: 600 13.5px/1 Sora, sans-serif; cursor: pointer; }
    a:focus-visible, button:focus-visible { outline: 3px solid #ffd23f; outline-offset: 2px; }
    .sheet:popover-open { inset: auto 0 0; width: 100%; max-width: 480px; max-height: 92dvh; margin: 0 auto; padding: 26px 22px calc(10px + env(safe-area-inset-bottom)); overflow-y: auto; border-radius: 26px 26px 0 0; border-bottom: 0; animation-name: sheet; }
    .sheet::backdrop { background: rgba(2, 12, 8, .58); }
    .sheet .hand { right: 30px; top: 20px; width: 142px; } .sheet .cry { width: calc(100% - 128px); max-width: 240px; font-size: clamp(20px, 6.4vw, 26px); }
    .sheet .slip { font-size: 15px; }
    @media (max-height: 430px) { .sheet:popover-open { padding-top: 16px; padding-bottom: 4px; } .sheet .hand { top: 10px; width: 118px; } .sheet .cry { font-size: 21px; } .sheet .date { margin-top: 10px; } .sheet .left { width: auto; margin-top: 6px; } .sheet .slip { min-height: 78px; margin-top: 10px; padding-block: 6px; } .sheet .box { height: 64px; } .sheet .box img { width: 42px; } .sheet .acts { margin-top: 2px; } }
    @keyframes rise { from { opacity: 0; transform: translateY(14px) scale(.95); } }
    @keyframes sheet { from { transform: translateY(100%); } }
    @keyframes up { from { transform: translateY(190px) rotate(14deg); } }
    @keyframes cheer { 0%, 100% { transform: none; } 30% { transform: translateY(-4px) rotate(-3deg); } 65% { transform: translateY(1px) rotate(2.4deg); } }
    @keyframes stamp { from { opacity: 0; transform: rotate(-24deg) scale(2.1); } }
    @keyframes burst { 0% { opacity: 1; transform: scale(.4); } 70% { opacity: 1; } 100% { opacity: 0; transform: translate(var(--x), var(--y)) rotate(var(--r)); } }
    @media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important; } .card:popover-open { animation: none; } }
  `
})
export class ElectionCardComponent {
  readonly day = input.required<string>();
  /** The visitor pressed a thumb on the slip. */
  readonly voted = output<void>();

  protected readonly open = signal(false);
  protected readonly sheet = signal(false);
  protected readonly inked = signal(false);
  protected readonly confetti = Array.from({ length: 18 }, (_, i) => ({ x: Math.round(Math.cos(i * 2.4) * (50 + i * 9)) + 60, y: Math.round(Math.sin(i * 2.4) * (30 + i * 4)) - 34, r: i * 97 % 540, white: i % 3 === 1 }));
  private readonly card = viewChild.required<ElementRef<HTMLElement>>('card');
  private wait?: ReturnType<typeof setTimeout>;
  /** The visitor closed it by hand. It stays closed until the mouse has left. */
  private refused = false;
  private resting = false;

  constructor() {
    const away = () => { if (this.open() && !this.sheet()) this.close(); };
    addEventListener('scroll', away, { passive: true });
    inject(DestroyRef).onDestroy(() => { clearTimeout(this.wait); removeEventListener('scroll', away); });
  }

  protected left(): string {
    const n = daysToVote(this.day());
    return n > 1 ? `Election day is in ${n} days.` : n === 1 ? 'Election day is tomorrow.' : 'It’s election day. Go and vote!';
  }

  /** The mouse rests on something with a message, or on nothing. Called on every move. */
  over(anchor: (() => Anchor | null) | null): void {
    if (this.sheet() && this.open()) return;
    if (!anchor) this.refused = false;
    const rest = !!anchor;
    if (rest === this.resting) return;
    this.resting = rest;
    clearTimeout(this.wait);
    if (anchor && !this.refused) this.wait = setTimeout(() => this.show(anchor()), 140);
    else if (!anchor) this.wait = setTimeout(() => this.close(), 260);
  }

  /** The mouse went on to the card itself. */
  hold(): void { clearTimeout(this.wait); this.resting = true; }

  contains(target: EventTarget | null): boolean { return target instanceof Node && this.card().nativeElement.contains(target); }

  /** With a place it opens there. Without one it comes up from the bottom of the screen. */
  show(anchor: Anchor | null, sheet = false): void {
    clearTimeout(this.wait);
    const card = this.card().nativeElement;
    if (this.open() || !card.showPopover || !anchor && !sheet) return;
    this.sheet.set(sheet);
    this.inked.set(false);
    this.open.set(true);
    // Only the sheet closes on a press outside. A press on a buoy must still roll the buoy, with the card open.
    card.setAttribute('popover', sheet ? 'auto' : 'manual');
    if (sheet) card.removeAttribute('style');
    else if (anchor) place(card, anchor);
    card.showPopover();
  }

  close(): void {
    clearTimeout(this.wait);
    this.resting = false;
    if (!this.open()) return;
    this.open.set(false);
    this.card().nativeElement.hidePopover?.();
  }

  protected dismiss(): void {
    if (!this.open()) return;
    this.close();
    this.refused = true;
    this.resting = true;
  }

  /** Tabbing past the last link closes it, as leaving with the mouse does. */
  protected blurred(e: FocusEvent): void {
    if (this.open() && !this.sheet() && e.relatedTarget && !this.contains(e.relatedTarget)) this.close();
  }

  protected ink(): void {
    if (this.inked()) return;
    this.inked.set(true);
    this.voted.emit();
  }

  protected toggled(e: Event): void { if ((e as ToggleEvent).newState === 'closed') { this.open.set(false); this.resting = false; } }
}

/** Above the thing if there is room, else beside it, always whole inside the window. */
function place(card: HTMLElement, a: Anchor): void {
  const z = uiScale(), w = innerWidth / z, h = innerHeight / z, x = a.left / z, y = a.top / z, wide = a.width / z, high = a.height / z;
  const fit = (v: number, room: number) => Math.max(12, Math.min(room - 12, v));
  const above = y > TALL + 22, right = x + wide + 12 + WIDTH < w;
  card.style.left = `${above ? fit(x + wide / 2 - WIDTH / 2, w - WIDTH) : fit(right ? x + wide + 12 : x - WIDTH - 12, w - WIDTH)}px`;
  card.style.top = above ? 'auto' : `${fit(y + high / 2 - TALL / 2, h - TALL)}px`;
  card.style.bottom = above ? `${h - y + 10}px` : 'auto';
}

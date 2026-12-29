import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { uiScale } from 'src/app/core/utils/ui-scale';

const CHANNEL = 'https://www.youtube.com/@AyomideIruobe';

/**
 * Wraps any link to the YouTube channel. Resting on the link, or reaching it by keyboard, shows the channel in a card beside it.
 * On a touch screen the first tap opens the same card as a sheet, because there is nothing to rest with.
 */
@Component({
  selector: 'app-channel-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(pointerenter)': 'enter($event)', '(pointerleave)': 'leave($event)',
    '(focusin)': 'focused($event)', '(focusout)': 'blurred($event)',
    '(pointerdown)': 'pressed = $event.pointerType', '(click)': 'click($event)', '(keydown.escape)': 'close()'
  },
  template: `
    <ng-content />
    <div #card class="card" popover="auto" role="group" aria-label="Akhigbe on YouTube" [class.sheet]="sheet()" (toggle)="toggled($event)">
      @if (open()) {
        <div class="banner">
          <img class="ayo" src="assets/channel/ayo.webp" alt="" width="320" height="339">
          <p class="name">Ayomide Iruobe</p>
          <p class="line">How software actually works, explained with Lagos.</p>
        </div>
        <ul>
          @for (v of videos; track v.id; let i = $index) {
            <li [class.long]="v.long" [style.--i]="i">
              <a [href]="'https://www.youtube.com/watch?v=' + v.id" target="_blank" rel="noopener noreferrer">
                <span class="shot"><img [src]="'assets/channel/' + v.image + '.webp'" alt="" [attr.width]="v.long ? 640 : 216" [attr.height]="v.long ? 360 : 384"><i aria-hidden="true"></i></span>
                {{ v.title }}
              </a>
            </li>
          }
        </ul>
        <p class="when">New Shorts on Tuesday, Thursday and Saturday. Deep dives on Sunday.</p>
        <div class="acts">
          <a class="sub" [href]="channel + '?sub_confirmation=1'" target="_blank" rel="noopener noreferrer"><img src="assets/icons/gold-bell.webp" alt="" width="70" height="80">Subscribe</a>
          <a class="visit" [href]="channel" target="_blank" rel="noopener noreferrer">Visit channel</a>
          @if (sheet()) { <button type="button" (click)="close()">Close</button> }
        </div>
      }
    </div>
  `,
  styles: `
    :host { display: contents; }
    .card { box-sizing: border-box; width: 348px; margin: 0; padding: 0; overflow: hidden; border: 1px solid var(--gbrd2); border-radius: 20px; background: var(--bg); color: var(--tx); text-align: left; box-shadow: 0 30px 70px -18px rgba(0, 0, 0, .75), 0 0 60px -22px rgba(244, 63, 94, .7); }
    .card:popover-open { position: fixed; right: auto; animation: rise .38s cubic-bezier(.2, 1.3, .4, 1); }
    p { margin: 0; }
    .banner { position: relative; height: 142px; padding: 24px 150px 0 20px; box-sizing: border-box; overflow: hidden; background: linear-gradient(#361c5b, #25143f); color: #fff; }
    .ayo { position: absolute; right: 2px; top: 0; width: 150px; height: auto; animation: hello 3.4s ease-in-out infinite; transform-origin: 50% 100%; }
    .name { font: 700 20px/1.15 Outfit, sans-serif; } .line { margin-top: 8px; font: 500 13px/1.45 Sora, sans-serif; color: #e9dcff; }
    ul { display: grid; grid-template-columns: 1fr 1fr 2.12fr; gap: 10px; margin: 0; padding: 14px 16px 0; list-style: none; }
    li a { display: block; color: var(--tx); font: 500 11.5px/1.35 Sora, sans-serif; text-decoration: none; }
    li { animation: rise .45s cubic-bezier(.2, 1.3, .4, 1) calc(var(--i) * 70ms + 90ms) backwards; }
    .shot { position: relative; display: block; margin-bottom: 7px; overflow: hidden; border-radius: 9px; background: #1c1030; }
    li:not(.long) .shot { aspect-ratio: 9 / 16; } .long .shot { aspect-ratio: 16 / 9; }
    .shot img { display: block; width: 100%; height: 100%; object-fit: cover; transition: transform .5s cubic-bezier(.2, .9, .3, 1); }
    .shot i { position: absolute; left: 50%; top: 50%; width: 30px; height: 30px; margin: -15px; border-radius: 50%; background: #ff0033; opacity: 0; transform: scale(.4); transition: transform .3s cubic-bezier(.3, 1.8, .5, 1), opacity .2s; }
    .shot i::after { content: ''; position: absolute; left: 12px; top: 9px; border: solid transparent; border-width: 6px 0 6px 9px; border-left-color: #fff; pointer-events: none; }
    li a:hover img { transform: scale(1.09); } li a:hover i, li a:focus-visible i { opacity: 1; transform: none; }
    li a:hover { text-decoration: underline; text-underline-offset: 2px; }
    .when { padding: 12px 16px 0; font: 400 12px/1.5 Sora, sans-serif; color: var(--tx2); }
    .acts { display: flex; gap: 10px; padding: 14px 16px 16px; }
    .acts a, .acts button { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 44px; box-sizing: border-box; padding: 0 16px; border: 1px solid var(--gbrd2); border-radius: 99px; background: none; color: var(--tx); font: 600 13.5px/1 Sora, sans-serif; text-decoration: none; cursor: pointer; transition: transform .25s cubic-bezier(.3, 1.8, .5, 1), background .2s; }
    .acts .sub { flex: 1; border-color: transparent; background: #cc0029; color: #fff; }
    .acts a:hover, .acts button:hover { transform: translateY(-2px); } .acts .sub:hover { background: #b30024; }
    .sub img { width: 17px; height: auto; transform-origin: 50% 6%; animation: ring 2.6s ease-in-out .7s infinite; }
    a:focus-visible, button:focus-visible { outline: 2px solid var(--pr); outline-offset: 2px; }
    .sheet:popover-open { inset: auto 0 0; width: 100%; max-width: 560px; max-height: 92dvh; margin: 0 auto; overflow-y: auto; border-radius: 26px 26px 0 0; border-bottom: 0; padding-bottom: env(safe-area-inset-bottom); animation-name: sheet; }
    .sheet::backdrop { background: rgba(4, 6, 14, .62); }
    .sheet .banner { height: auto; min-height: 158px; padding: 24px 164px 16px 20px; } .sheet .ayo { top: auto; bottom: 0; right: 6px; } .sheet .name { font-size: clamp(19px, 5.8vw, 23px); } .sheet .line { font-size: 14px; }
    .sheet ul { padding: 18px 20px 0; } .sheet li a { font-size: 12.5px; }
    .sheet .when { padding: 14px 20px 0; font-size: 13px; } .sheet .acts { flex-wrap: wrap; padding: 18px 20px 20px; } .sheet .acts > * { flex: 1; min-height: 48px; } .sheet .acts .sub { flex-basis: 100%; }
    @keyframes rise { from { opacity: 0; transform: translateY(14px) scale(.96); } }
    @keyframes sheet { from { transform: translateY(100%); } }
    @keyframes hello { 0%, 100% { transform: rotate(0); } 50% { transform: rotate(-1.6deg) translateY(1px); } }
    @keyframes ring { 0%, 22%, 100% { transform: none; } 4% { transform: rotate(20deg); } 8% { transform: rotate(-17deg); } 12% { transform: rotate(11deg); } 17% { transform: rotate(-6deg); } }
    @media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important; } .card:popover-open { animation: none; } }
  `
})
export class ChannelCardComponent {
  protected readonly channel = CHANNEL;
  protected readonly videos = [
    { id: 'ygSjBRqRHRA', image: 'danfo', title: 'A danfo park is literally a load balancer', long: false },
    { id: 'vNI_p2fjfmw', image: 'nepa', title: 'NEPA taught me high availability', long: false },
    { id: 'P_NAS5Xi6Js', image: 'four-days', title: 'I got 4 days’ notice for the engineering exam. The real prep took a year.', long: true }
  ];
  protected readonly open = signal(false);
  protected readonly sheet = signal(false);
  /** What the last press was made with. A keyboard press has none and simply follows the link. */
  protected pressed = '';
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly card = viewChild.required<ElementRef<HTMLElement>>('card');
  private wait?: ReturnType<typeof setTimeout>;

  constructor() { inject(DestroyRef).onDestroy(() => clearTimeout(this.wait)); }

  protected enter(e: PointerEvent): void { if (e.pointerType === 'mouse') this.soon(() => this.show(false), 140); }
  protected leave(e: PointerEvent): void { if (e.pointerType === 'mouse' && !this.sheet()) this.soon(() => this.close(), 240); }

  protected focused(e: FocusEvent): void {
    const target = e.target as HTMLElement;
    if (!this.open() && target.matches(':focus-visible') && !this.card().nativeElement.contains(target)) this.show(false);
  }

  protected blurred(e: FocusEvent): void {
    if (this.open() && !this.sheet() && e.relatedTarget && !this.host.contains(e.relatedTarget as Node)) this.close();
  }

  protected click(e: Event): void {
    const by = this.pressed;
    this.pressed = '';
    if (this.card().nativeElement.contains(e.target as Node)) return;
    if (by === 'touch' || by === 'pen') { e.preventDefault(); this.show(true); } else this.soon(() => this.close(), 0);
  }

  /** The browser closes it too: on Escape, or on a press outside. */
  protected toggled(e: Event): void { if ((e as ToggleEvent).newState === 'closed') this.open.set(false); }

  protected close(): void {
    clearTimeout(this.wait);
    if (!this.open()) return;
    this.open.set(false);
    this.card().nativeElement.hidePopover?.();
  }

  private show(sheet: boolean): void {
    clearTimeout(this.wait);
    const card = this.card().nativeElement;
    if (this.open() || !card.showPopover) return;
    this.sheet.set(sheet);
    this.open.set(true);
    if (sheet) card.removeAttribute('style');
    else this.place(card);
    card.showPopover();
  }

  /** Beside the link, on whichever side has room. */
  private place(card: HTMLElement): void {
    const link = this.host.querySelector(':scope > :not(.card)')?.getBoundingClientRect();
    if (!link) return;
    const z = uiScale(), width = 348, tall = 470, left = link.left / z + link.width / z / 2 - width / 2;
    card.style.left = `${Math.max(12, Math.min(innerWidth / z - width - 12, left))}px`;
    const above = link.top / z > tall;
    card.style.top = above ? 'auto' : `${Math.max(12, Math.min(link.bottom / z + 10, innerHeight / z - tall - 12))}px`;
    card.style.bottom = above ? `${(innerHeight - link.top) / z + 10}px` : 'auto';
  }

  private soon(run: () => void, ms: number): void {
    clearTimeout(this.wait);
    this.wait = setTimeout(run, ms);
  }
}

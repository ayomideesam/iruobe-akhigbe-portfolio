import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, NgZone, computed, inject, input, signal } from '@angular/core';
import { SeasonService } from '../core/services/season.service';
import { prefersStill, trimsFor } from './trims';

/** In the order of the cards on the Contact page. `flies` is what each one throws when it is reached. */
export const CHANNELS = [
  { name: 'email', flies: ['✉', '✦', '✉', '✦'], colours: ['#ffffff', '#ffd76a'] },
  { name: 'linkedin', flies: ['👍', '👏', '❤️', '💡', '🎉'], colours: [] },
  { name: 'github', flies: ['■'], colours: ['#39d353', '#2ea043', '#56d364', '#aff5b4'] },
  { name: 'whatsapp', flies: [], colours: [] },
  { name: 'x', flies: ['♥', '♥', '↻'], colours: ['#f91880', '#ff5fa8', '#00ba7c'] }
] as const;

const TEXTS = { stars: 'Compliments of the season!', fireworks: 'Happy New Year!', notes: 'Good morning! We’re back.' } as const;

/**
 * Each way to reach Akhigbe as a tree ornament of the app itself, hung from the top of its card. It reacts the
 * way that app does: the envelope opens, LinkedIn sends reactions, GitHub fills contribution squares, WhatsApp
 * rings and shows a message being read, X collects likes.
 */
@Component({
  selector: 'app-season-channel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', '[class.on]': 'on()' },
  template: `
    <div class="hang">
      <i class="cord"></i>
      <div class="thing">
        <img [src]="'assets/season/channel-' + channel().name + '.webp'" alt="" width="220" height="220" loading="lazy">
        @if (at() === 0) { <img class="open" src="assets/season/channel-email-open.webp" alt="" width="220" height="220" loading="lazy"> }
      </div>
    </div>
    @if (at() === 3) {
      <div class="chat"><span>{{ text() }}</span><svg width="17" height="10" viewBox="0 0 17 10" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M1 5.5l3 3L10.5 1.5M7 7l1.5 1.5L15.5 1.5"></path></svg></div>
    }
  `,
  styles: `
    :host { position: absolute; top: 0; right: 16px; z-index: 2; width: 104px; pointer-events: none; }
    .hang { transform-origin: 50% 0; animation: sway 5.2s ease-in-out infinite; }
    :host-context(a:nth-of-type(even)) .hang { animation-delay: -2.4s; }
    :host-context(a:hover) .hang { animation-play-state: paused; }
    .cord { display: block; width: 2px; height: 14px; margin: 0 auto -4px; background: linear-gradient(#f3d27a, #a97a1f); }
    .thing { position: relative; }
    img { display: block; width: 100%; height: auto; filter: drop-shadow(0 9px 9px rgba(0, 0, 0, .42)); }
    .open { position: absolute; inset: 0; opacity: 0; }
    img, .open { transition: opacity .16s; }
    :host(.on) .open { opacity: 1; }
    :host(.on) .open { animation: pop .5s cubic-bezier(.3, 1.6, .5, 1); }
    .chat { position: absolute; right: 100%; top: 26px; display: flex; align-items: flex-end; gap: 6px; margin-right: 4px; padding: 7px 9px 6px 11px; border-radius: 12px 12px 2px 12px; background: #d9fdd3; color: #111b21; font: 600 11.5px/1.25 Sora, sans-serif; white-space: nowrap; box-shadow: 0 4px 10px rgba(0, 0, 0, .3); opacity: 0; transform: scale(.4); transform-origin: 100% 100%; transition: opacity .2s, transform .35s cubic-bezier(.3, 1.6, .5, 1); }
    .chat svg { flex: none; color: #7b8a90; transition: color .2s 1s; }
    :host(.on) .chat { opacity: 1; transform: none; transition-delay: .45s; }
    :host(.on) .chat svg { color: #1d8fe0; transition-delay: 1.5s; }
    @keyframes sway { 0%, 100% { transform: rotate(-3deg); } 50% { transform: rotate(3deg); } }
    @keyframes pop { 0% { transform: scale(.9); } 100% { transform: none; } }
    @media (max-width: 380px) { :host { width: 92px; right: 10px; } .chat { max-width: 142px; white-space: normal; } }
    @media (prefers-reduced-motion: reduce) { .hang { animation: none; } }
    @media print { :host { display: none; } }
  `
})
export class SeasonChannelComponent implements AfterViewInit {
  readonly at = input(0);
  private readonly season = inject(SeasonService);
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  protected readonly on = signal(false);
  protected readonly channel = computed(() => CHANNELS[this.at() % CHANNELS.length]);
  protected readonly text = computed(() => { const s = trimsFor(this.season.day())?.sparks; return s ? TEXTS[s] : ''; });

  ngAfterViewInit(): void {
    const card = this.host.closest('a');
    if (!card) return;
    this.zone.runOutsideAngular(() => {
      const reach = () => this.react(), leave = () => { if (!card.matches(':focus-visible')) this.on.set(false); };
      card.addEventListener('pointerenter', reach);
      card.addEventListener('focus', reach);
      card.addEventListener('blur', leave);
      // A finger has no hover, so there each card reacts once as it arrives, and stays that way.
      const touch = matchMedia('(hover: none)').matches;
      if (!touch) card.addEventListener('pointerleave', leave);
      let wait: ReturnType<typeof setTimeout> | undefined;
      const seen = new IntersectionObserver(([e]) => { if (e.isIntersecting) { seen.disconnect(); wait = setTimeout(reach, 500); } }, { threshold: .85 });
      if (touch) seen.observe(card);
      this.destroyRef.onDestroy(() => {
        card.removeEventListener('pointerenter', reach); card.removeEventListener('focus', reach);
        card.removeEventListener('blur', leave); card.removeEventListener('pointerleave', leave);
        seen.disconnect(); clearTimeout(wait);
      });
    });
  }

  private react(): void {
    this.on.set(true);
    if (prefersStill()) return;
    const thing = this.host.querySelector('.thing'), { flies, colours, name } = this.channel();
    thing?.animate(name === 'whatsapp'
      ? [0, -13, 12, -11, 10, -8, 6, -3, 0].map(a => ({ transform: `rotate(${a}deg)` }))
      : [{ transform: 'none' }, { transform: 'scale(.9) rotate(-7deg)', offset: .2 }, { transform: 'scale(1.09) rotate(6deg)', offset: .5 }, { transform: 'none' }], { duration: name === 'whatsapp' ? 760 : 620, easing: 'ease-out' });
    if (!flies.length || this.host.querySelectorAll('b').length > 14) return;
    for (let i = 0; i < 11; i++) {
      const bit = document.createElement('b'), size = (name === 'github' ? 20 : 12) + Math.random() * 9, away = 34 + Math.random() * 130, up = 34 - Math.random() * 74;
      bit.textContent = flies[i % flies.length];
      bit.style.cssText = `position:absolute;left:38%;top:52px;font:700 ${size}px/1 Sora,sans-serif;color:${colours[i % (colours.length || 1)] ?? 'inherit'};opacity:0`;
      this.host.append(bit);
      bit.animate([
        { transform: 'scale(.2)', opacity: 0 },
        { transform: `translate(${-away * .6}px, ${up - 14}px) scale(1.1) rotate(${Math.random() * 50 - 25}deg)`, opacity: 1, offset: .35 },
        { transform: `translate(${-away}px, ${up + 22}px) scale(.8) rotate(${Math.random() * 120 - 60}deg)`, opacity: 0 }
      ], { duration: 1100 + Math.random() * 600, delay: i * 45, easing: 'cubic-bezier(.2, .7, .4, 1)' }).onfinish = () => bit.remove();
    }
  }
}

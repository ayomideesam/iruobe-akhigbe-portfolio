import { ChangeDetectionStrategy, Component, DestroyRef, inject, output, signal } from '@angular/core';
import { SeasonService } from 'src/app/core/services/season.service';
import { JaraSound, ServicesDataService } from 'src/app/core/services/services-data.service';
import { trimsFor } from 'src/app/season/trims';
import { helloFor } from '../../resume/live/cv';

/** Every recording was made in ElevenLabs for this site. One plays at a time, and only when pressed. */
@Component({
  selector: 'app-jara-sound',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h3>A voice of its own</h3>
    <p>That is my voice, cloned in ElevenLabs, greeting you in four languages. The animals and machines were made there too.</p>
    <ul>
      @for (s of sounds; track s.name) {
        <li>
          <button type="button" [attr.aria-pressed]="on() === s.name" (click)="press(s)">
            @if (s.art) { <img [src]="'assets/season/' + s.art + '.webp'" alt="" [attr.width]="s.width" [attr.height]="s.height" loading="lazy"> }
            @else { <span class="say" [attr.lang]="hello(s)?.lang">{{ hello(s)?.text }}</span> }
            <span class="name">{{ s.name }}</span>
            <span class="bars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
          </button>
        </li>
      }
    </ul>
  `,
  styleUrl: './jara-card.css',
  styles: `
    :host { --tx: #241600; --tx2: #4a3407; background: linear-gradient(160deg, #ffd467, #f7b52c); }
    ul { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 9px; margin: 18px 0 0; padding: 0; list-style: none; }
    button { position: relative; display: grid; grid-template-rows: 58px auto 14px; place-items: center; gap: 3px; width: 100%; padding: 10px 5px 9px; border: 0; border-radius: 15px; background: #fffaf0; color: #241600; font: 600 12.5px/1.3 Sora, sans-serif; cursor: pointer; box-shadow: 0 5px 0 #b67c0c, 0 11px 18px -8px rgba(80, 45, 0, .7); transition: transform .12s, box-shadow .12s; }
    button:hover { transform: translateY(-2px); box-shadow: 0 7px 0 #b67c0c, 0 15px 22px -8px rgba(80, 45, 0, .7); }
    button:active, button[aria-pressed=true] { transform: translateY(4px); box-shadow: 0 1px 0 #b67c0c, 0 3px 7px -2px rgba(80, 45, 0, .7); }
    button[aria-pressed=true] { background: #14121c; color: #fff; }
    button:focus-visible { outline: 3px solid #14121c; outline-offset: 3px; }
    img { max-width: 86%; width: auto; height: auto; max-height: 56px; object-fit: contain; }
    .say { font: 700 13.5px/1.2 Arial, sans-serif; text-align: center; text-wrap: balance; }
    .bars { display: flex; align-items: center; gap: 3px; height: 14px; }
    .bars i { width: 3px; height: 14px; border-radius: 2px; background: currentColor; transform: scaleY(.22); }
    [aria-pressed=true] .bars i { background: #ffc94d; animation: beat .5s ease-in-out infinite alternate; }
    .bars i:nth-child(2) { animation-delay: -.34s; } .bars i:nth-child(3) { animation-delay: -.13s; } .bars i:nth-child(4) { animation-delay: -.42s; } .bars i:nth-child(5) { animation-delay: -.22s; }
    @keyframes beat { from { transform: scaleY(.2); } to { transform: scaleY(1); } }
    @container (max-width: 430px) { ul { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    @media (prefers-reduced-motion: reduce) { button { transition: none; } [aria-pressed=true] .bars i { animation: none; transform: none; } }
  `
})
export class JaraSoundComponent {
  readonly tried = output<void>();
  protected readonly sounds = inject(ServicesDataService).getJaraSounds();
  protected readonly on = signal<string | null>(null);
  private readonly season = inject(SeasonService);
  private audio: HTMLAudioElement | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.audio?.pause());
  }

  protected hello(s: JaraSound) {
    return s.language ? helloFor(s.language, trimsFor(this.season.day())?.sparks) : null;
  }

  protected press(s: JaraSound): void {
    const again = this.on() === s.name;
    this.audio?.pause();
    this.audio = null;
    this.on.set(null);
    if (again) return;
    const audio = this.audio = new Audio(this.hello(s)?.voice ?? `assets/season/${s.file}.m4a`);
    const stop = () => { if (this.audio === audio) this.on.set(null); };
    audio.onended = audio.onerror = stop;
    this.on.set(s.name);
    audio.play().catch(stop);
    this.tried.emit();
  }
}

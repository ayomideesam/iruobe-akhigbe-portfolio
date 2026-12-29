import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, output, signal, viewChild } from '@angular/core';
import { detectVideoCapabilities, pickVideoSource, videoEntry } from 'src/app/core/media/media';
import { ServicesDataService } from 'src/app/core/services/services-data.service';

/** Six project films on one screen. Nothing downloads but the still pictures until one is chosen. */
@Component({
  selector: 'app-jara-film',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h3>Films made for the product</h3>
    <p>Six moving backdrops made in Higgsfield, one for each of these projects. On a phone each is under a megabyte.</p>
    <div class="screen">
      <video #video muted loop playsinline preload="none" width="1280" height="720" [poster]="poster(film().file)" [attr.aria-label]="'Film for ' + film().project" (playing)="playing.set(true)" (pause)="playing.set(false)"></video>
      <button type="button" class="play" (click)="toggle()" [attr.aria-label]="(playing() ? 'Pause the film for ' : 'Play the film for ') + film().project">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path [attr.d]="playing() ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M7 4l13 8-13 8z'"></path></svg>
      </button>
      <span class="title">{{ film().project }}</span>
    </div>
    <ul>
      @for (f of films; track f.file) {
        <li><button type="button" [attr.aria-pressed]="at() === $index" [attr.aria-label]="f.project" (click)="choose($index)"><img [src]="poster(f.file)" alt="" width="960" height="540" loading="lazy"></button></li>
      }
    </ul>
  `,
  styleUrl: './jara-card.css',
  styles: `
    :host { --tx: #fff; --tx2: #c9c6d3; background: #14121c; }
    .screen { position: relative; margin: 18px 0 12px; border-radius: 12px; overflow: hidden; background: #000; }
    video { display: block; width: 100%; height: auto; aspect-ratio: 16 / 9; object-fit: cover; }
    .play { position: absolute; inset: 0; display: grid; place-items: center; width: 100%; padding: 0; border: 0; background: none; color: #241600; cursor: pointer; }
    .play svg { box-sizing: content-box; padding: 17px; border-radius: 50%; background: #ffc94d; box-shadow: 0 8px 22px rgba(0, 0, 0, .5); transition: opacity .3s, transform .3s cubic-bezier(.3, 1.6, .5, 1); }
    .play:hover svg { transform: scale(1.1); }
    .play:focus-visible { outline: 3px solid #ffc94d; outline-offset: -5px; border-radius: 12px; }
    .title { position: absolute; left: 12px; bottom: 11px; padding: 4px 11px; border-radius: 8px; background: rgba(0, 0, 0, .72); color: #fff; font: 600 13px/1.4 Sora, sans-serif; pointer-events: none; }
    /* A strip of film: the holes are punched in the band above and below the frames. */
    ul { --hole: radial-gradient(circle at 50% 50%, #14121c 2.6px, transparent 3.1px) 50% / 14px 100% repeat-x; display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 5px; margin: 0; padding: 14px 6px; border-radius: 6px; list-style: none; background: var(--hole), var(--hole), #3b3547; background-size: 14px 14px; background-position: 0 0, 0 100%; background-repeat: repeat-x, repeat-x, repeat; }
    li button { display: block; width: 100%; min-height: 44px; padding: 0; border: 0; border-radius: 4px; overflow: hidden; background: #000; opacity: .72; cursor: pointer; transition: opacity .2s, transform .25s; }
    li img { display: block; width: 100%; height: 100%; min-height: 44px; object-fit: cover; }
    li button:hover { opacity: 1; transform: scale(1.06); }
    li button[aria-pressed=true] { opacity: 1; box-shadow: 0 0 0 3px #ffc94d; }
    li button:focus-visible { outline: 3px solid #fff; outline-offset: 2px; opacity: 1; }
    @container (max-width: 460px) { h3 { padding-right: 58px; } }
    @container (max-width: 380px) { ul { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
    /* While it runs the button clears the picture, and comes back for a pointer or the keyboard. */
    :host(.running) .play svg { opacity: 0; }
    :host(.running) .play:hover svg, :host(.running) .play:focus-visible svg { opacity: 1; }
    @media (prefers-reduced-motion: reduce) { .play svg, li button { transition: none; } }
  `,
  host: { '[class.running]': 'playing()' }
})
export class JaraFilmComponent {
  readonly tried = output<void>();
  protected readonly films = inject(ServicesDataService).getJaraFilms();
  protected readonly at = signal(0);
  protected readonly film = computed(() => this.films[this.at()]);
  protected readonly playing = signal(false);
  private readonly video = viewChild.required<ElementRef<HTMLVideoElement>>('video');

  protected poster(file: string): string {
    return videoEntry(`assets/video/${file}.mp4`)?.poster ?? `assets/video/${file}.jpg`;
  }

  protected choose(i: number): void {
    this.at.set(i);
    this.start();
  }

  protected toggle(): void {
    if (this.playing()) this.video().nativeElement.pause();
    else this.start();
  }

  private start(): void {
    const video = this.video().nativeElement, src = pickVideoSource(`assets/video/${this.film().file}.mp4`, detectVideoCapabilities(video));
    if (video.getAttribute('src') !== src) video.src = src;
    video.muted = true;
    video.play().catch(() => this.playing.set(false)); // refused or offline: the still picture stays
    this.tried.emit();
  }
}

import { ChangeDetectionStrategy, Component, computed, output, signal } from '@angular/core';
import { SeasonComponent } from 'src/app/season/season.component';
import { JaraCompareComponent } from './jara-compare.component';
import { JaraFilmComponent } from './jara-film.component';
import { JaraSoundComponent } from './jara-sound.component';
import { JaraTeamComponent } from './jara-team.component';

type Part = 'finish' | 'film' | 'sound' | 'team';
const SAID = [
  'The bowl is what you paid for. Try one of the four and watch it.',
  'One measure of jara. Three more to try.',
  'Two measures. The seller likes you.',
  'Three measures. One more.',
  'Heaped to the top, and that is before we have even spoken.'
];

/**
 * Jara is the extra a market seller heaps on after you have paid for the measure. The section lets visitors
 * try what comes on top of the code, and every part they try adds a measure of rice to the bowl.
 */
@Component({
  selector: 'app-jara',
  standalone: true,
  imports: [JaraCompareComponent, JaraFilmComponent, JaraSoundComponent, JaraTeamComponent, SeasonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section id="jara" tabindex="-1" aria-labelledby="jara-title">
      <header>
        <div class="words">
          <h2 id="jara-title">And then there is jara.</h2>
          <p>In a Lagos market, jara is the extra the seller heaps on after you have paid for the measure. Clean, tested code is the measure. These four are the jara, and all of them went into the site you are reading.</p>
          <div class="say" aria-live="polite"><p>{{ said() }}</p></div>
          @if (count() === 4) { <a class="talk" [href]="'https://calendly.com/iruobeakhigbe/30min'" target="_blank" rel="noopener noreferrer" (click)="booked.emit()">Book a free 30-min call</a> }
        </div>
        <div class="scale" aria-hidden="true" [style.--heap]="heap()">
          <img class="heap" src="assets/jara/bowl.webp" alt="" width="640" height="511" loading="lazy">
          <img class="bowl" src="assets/jara/bowl.webp" alt="" width="640" height="511" loading="lazy">
          @for (n of [count()]; track n) {
            <span class="pour" [class.now]="n > 0">
              <img class="tin" src="assets/jara/tin.webp" alt="" width="240" height="218" loading="lazy">
              @for (g of grains; track g) { <img class="grain" [style.--g]="g" [src]="'assets/jara/grain-' + (g % 3 + 1) + '.webp'" alt="" [attr.width]="sizes[g % 3][0]" [attr.height]="sizes[g % 3][1]" loading="lazy"> }
            </span>
          }
        </div>
      </header>
      <div class="grid">
        <article class="finish"><app-season part="perch" [at]="4" /><app-jara-compare (tried)="add('finish')" /></article>
        <article class="film"><app-season part="bow" [at]="0" /><app-jara-film (tried)="add('film')" /></article>
        <article class="sound"><app-season part="perch" [at]="7" /><app-jara-sound (tried)="add('sound')" /></article>
        <article class="team"><app-season part="snow" /><app-jara-team (tried)="add('team')" /></article>
      </div>
    </section>
  `,
  styles: `
    :host { display: block; position: relative; z-index: 1; }
    section { max-width: 1240px; margin: 0 auto; padding: clamp(56px, 8vw, 110px) 24px 0; scroll-margin-top: 40px; }
    section:focus { outline: none; }
    header { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, .9fr); align-items: center; gap: clamp(20px, 4vw, 60px); margin-bottom: clamp(26px, 4vw, 44px); }
    h2 { margin: 0 0 14px; font: 700 clamp(2.1rem, 5vw, 3.7rem)/1.02 Outfit, sans-serif; letter-spacing: -.03em; text-align: start; text-wrap: balance; color: var(--tx); }
    p { margin: 0; max-width: 34em; font: 300 clamp(.95rem, 1.3vw, 1.08rem)/1.7 Sora, sans-serif; color: var(--tx2); }
    .say { display: inline-block; margin-top: 20px; padding: 10px 17px; border-radius: 16px 16px 16px 3px; background: #ffc94d; }
    .say p { font-weight: 600; font-size: 14.5px; line-height: 1.45; color: #241600; }
    .talk { display: flex; align-items: center; width: fit-content; min-height: 46px; margin-top: 12px; padding: 0 20px; border-radius: 13px; background: #0f6b4c; color: #fff; font: 600 14px Sora, sans-serif; text-decoration: none; }
    .talk:focus-visible { outline: 3px solid #ffc94d; outline-offset: 3px; }

    .scale { position: relative; justify-self: end; width: min(100%, 440px); aspect-ratio: 640 / 590; container-type: inline-size; }
    .scale > img { position: absolute; left: 0; bottom: 0; width: 100%; height: auto; }
    .bowl { clip-path: inset(40.6% 0 0 0); }
    .scale::before { content: ''; position: absolute; left: 18%; right: 18%; bottom: -14px; height: 34px; border-radius: 50%; background: radial-gradient(closest-side, rgba(0, 0, 0, .42), transparent); }
    /* The pile above the rim is the same picture, squashed until each measure lets it rise. */
    .heap { clip-path: inset(0 0 58.8% 0); transform-origin: 50% 41%; transform: scaleY(var(--heap)); transition: transform .9s cubic-bezier(.3, 1.3, .5, 1) .45s; }
    .pour { position: absolute; inset: 0; }
    .tin { position: absolute; right: 0; top: 0; width: 31%; height: auto; transform: rotate(48deg); transform-origin: 60% 60%; }
    .grain { position: absolute; left: calc(63% + var(--g) * .9%); top: 24%; width: 5.4%; height: auto; opacity: 0; }
    .now .tin { animation: tip 1.7s ease-in-out both; }
    .now .grain { animation: fall .5s cubic-bezier(.5, 0, .9, .6) calc(.38s + var(--g) * .06s) both; }
    @keyframes tip { 0%, 100% { transform: rotate(48deg); } 24%, 66% { transform: translate(-14%, 4%) rotate(-6deg); } }
    @keyframes fall { 0% { opacity: 0; transform: none; } 12% { opacity: 1; } 88% { opacity: 1; } 100% { opacity: 0; transform: translate(-9cqw, 22cqw) rotate(200deg); } }

    .grid { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: clamp(14px, 1.8vw, 22px); }
    article { position: relative; display: grid; min-width: 0; }
    .finish { grid-column: span 7; } .film { grid-column: span 5; } .sound { grid-column: span 5; } .team { grid-column: span 7; }
    app-jara-compare { border: 1px solid var(--gbrd2, var(--gbrd)); background: var(--glass); }
    @media (max-width: 1023px) { .finish, .film, .sound, .team { grid-column: 1 / -1; } }
    @media (max-width: 767px) { section { padding-left: 16px; padding-right: 16px; } .grid { row-gap: 30px; } }
    @media (max-width: 599px) {
      header { grid-template-columns: minmax(0, 1fr); }
      .scale { justify-self: center; width: min(76vw, 320px); }
    }
    @media (prefers-reduced-motion: reduce) { .heap { transition: none; } .now .tin, .now .grain { animation: none; } }
    @media print { .scale, .film, .sound { display: none; } }
  `
})
export class JaraComponent {
  readonly booked = output<void>();
  private readonly parts = signal<ReadonlySet<Part>>(new Set());
  protected readonly count = computed(() => this.parts().size);
  protected readonly said = computed(() => SAID[this.count()]);
  protected readonly heap = computed(() => [.3, .52, .7, .86, 1][this.count()]);
  protected readonly grains = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  protected readonly sizes = [[40, 28], [38, 34], [26, 41]];

  protected add(part: Part): void {
    if (!this.parts().has(part)) this.parts.update(now => new Set(now).add(part));
  }
}

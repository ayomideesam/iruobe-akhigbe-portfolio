import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, input, signal } from '@angular/core';
import { imageEntry } from 'src/app/core/media/media';
import { ResumeDataService } from 'src/app/core/services/resume-data.service';
import { TestimonialsService } from 'src/app/core/services/testimonials.service';
import type { PeekKind } from './peek-content';
import { BUILDS, PRAISE, REPOS, atThisHour, employers } from './peek-content';
import { Work, latestWork } from './latest-work';

/** How long one build, or one recommendation, stays in front. */
const TURN: Partial<Record<PeekKind, number>> = { projects: 1500, linkedin: 3000 };

/** What is behind a button, in miniature and with the real thing in it. */
@Component({
  selector: 'app-peek-scene',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @switch (kind()) {
      @case ('projects') {
        <div class="fan">
          @for (b of builds; track b.name; let i = $index) {
            <figure [style.--p]="place(i)" [style.z-index]="9 - place(i)" [class.gone]="turn() && place(i) === builds.length - 1">
              <span class="bar"><i></i><i></i><i></i></span>
              <picture><source type="image/avif" [srcset]="b.avif" sizes="280px"><img [src]="b.src" alt="" width="280" height="158"></picture>
              <figcaption>{{ b.name }}</figcaption>
            </figure>
          }
        </div>
      }
      @case ('cv') {
        <div class="desk">
          <div class="sheet two"></div>
          <div class="sheet">
            <b>Akhigbe Iruobe</b><em>Senior Frontend Engineer</em>
            <p><mark style="--i: 0">9+ years</mark> building the systems Nigerian banks run on. Empty repository to final UAT in <mark style="--i: 1">83 days</mark>, with <mark style="--i: 2">776 Vitest tests</mark>.</p>
            <h6>Employment</h6>
            <ul>@for (j of jobs; track j.company) { <li><span>{{ j.company }}</span><small>{{ j.period }}</small></li> }</ul>
          </div>
          <span class="pdf">PDF</span>
        </div>
      }
      @case ('contact') {
        <div class="chat">
          <span class="face"><img src="assets/channel/ayo.webp" alt="" width="320" height="339"></span>
          <p class="bubble">It’s <b>{{ clock() }}</b> in Lagos. {{ greeting() }}</p>
          <p class="bubble next"><span class="dots"><i></i><i></i><i></i></span><span class="said">What are you building?</span></p>
        </div>
      }
      @case ('github') {
        <div class="log">
          <p class="head"><i></i>{{ work()?.length ? 'Latest changes to this site' : 'Read the code behind this site' }}</p>
          <ol>
            @for (w of work() ?? waiting; track $index; let i = $index) { <li [style.--i]="i" [class.blank]="!work()"><span>{{ w.what }}</span><small>{{ w.when }}</small></li> }
          </ol>
        </div>
      }
      @case ('linkedin') {
        <div class="praise">
          <p class="stars">★★★★★</p>
          @for (p of praise; track p.by) {
            @if (turn() % praise.length === $index) {
              <blockquote>“{{ p.words }}”<footer><i [style.background]="p.colour">{{ p.initials }}</i><span><b>{{ p.by }}</b>{{ p.role }}, {{ p.company }}</span></footer></blockquote>
            }
          }
        </div>
      }
      @case ('letter') {
        <div class="post">
          <div class="paper">
            <small>Subject</small>
            <p class="subject">{{ written() }}<i class="caret"></i></p>
            <span class="rule"></span><span class="rule"></span>
          </div>
          <svg class="front" viewBox="0 0 340 128" width="340" height="128"><path d="M0 14 170 92 340 14V116a12 12 0 0 1-12 12H12A12 12 0 0 1 0 116Z" fill="#e9dcc1"/><path d="M4 125 142 62M336 125 198 62" stroke="#b9a47c" stroke-width="1.500" fill="none"/><path d="M0 14 170 92 340 14" stroke="#b9a47c" stroke-width="1.500" fill="none"/></svg>
          <span class="addressed">To Akhigbe, Lagos</span>
        </div>
      }
    }
  `,
  styleUrl: './peek-scene.component.css'
})
export class PeekSceneComponent implements OnInit {
  readonly kind = input.required<PeekKind>();
  protected readonly turn = signal(0);
  protected readonly work = signal<Work[] | null>(null);
  protected readonly written = signal('');
  protected readonly waiting: Work[] = [{ what: '', when: '' }, { what: '', when: '' }, { what: '', when: '' }];
  protected readonly builds = BUILDS.map(b => { const e = imageEntry(b.image); return { ...b, avif: e?.avif ?? '', src: e?.fallback ?? b.image }; });
  protected readonly jobs = employers(inject(ResumeDataService).getEmploymentHistory()).slice(0, 4);
  protected readonly praise = this.quotes(inject(TestimonialsService));
  private readonly hour = signal(new Date());
  protected readonly clock = computed(() => new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Lagos', hour: 'numeric', minute: '2-digit', hour12: true }).format(this.hour()).toUpperCase());
  protected readonly greeting = computed(() => atThisHour(Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Lagos', hour: '2-digit', hourCycle: 'h23' }).format(this.hour()))));
  private readonly timers: ReturnType<typeof setInterval>[] = [];

  constructor() { inject(DestroyRef).onDestroy(() => this.timers.forEach(clearInterval)); }

  ngOnInit(): void {
    const kind = this.kind(), still = matchMedia('(prefers-reduced-motion: reduce)').matches, subject = 'Hi Akhigbe, I’d like to hire you';
    if (kind === 'github') void latestWork().then(w => this.work.set(w.length ? w : REPOS.map(what => ({ what, when: 'TypeScript' }))));
    if (kind === 'letter') {
      if (still) this.written.set(subject);
      else this.timers.push(setInterval(() => { if (this.written().length < subject.length) this.written.set(subject.slice(0, this.written().length + 1)); }, 48));
    }
    const every = TURN[kind];
    if (every && !still) this.timers.push(setInterval(() => this.turn.update(t => t + 1), every));
  }

  protected place(i: number): number { const n = this.builds.length; return (((i - this.turn()) % n) + n) % n; }

  private quotes(from: TestimonialsService) {
    const all = from.getTestimonials();
    return PRAISE.flatMap(p => { const i = all.findIndex(t => t.author === p.by); return i < 0 ? [] : [{ ...p, role: all[i].role, company: all[i].company, initials: all[i].initials, colour: from.getGradient(i) }]; });
  }
}

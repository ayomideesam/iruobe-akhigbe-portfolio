import { ChangeDetectionStrategy, Component, computed, inject, output, signal } from '@angular/core';
import { ServicesDataService } from 'src/app/core/services/services-data.service';

/** The twelve role skills as twelve objects on one table. Choose a job and the ones it needs step forward. */
@Component({
  selector: 'app-jara-team',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h3>Twelve specialists at the table</h3>
    <p>I built twelve role skills for Claude Code. Each one reviews the work from its own chair and has things it will not let through. They advise. I decide, and I answer for it.</p>
    <div class="jobs" role="group" aria-label="Choose a job">
      @for (j of jobs; track j.name) { <button type="button" [attr.aria-pressed]="job() === j" (click)="pickJob(j.name)">{{ j.name }}</button> }
    </div>
    <ul class="table">
      @for (r of roles; track r.key) {
        <li [class.up]="seated(r.key)" [style.--i]="$index">
          <button type="button" [attr.aria-pressed]="role()?.key === r.key" (click)="pickRole(r.key)">
            <span class="spot"><img [src]="'assets/jara/' + r.key + '.webp'" alt="" [attr.width]="r.width" [attr.height]="r.height" loading="lazy"></span>{{ r.name }}
          </button>
        </li>
      }
    </ul>
    <div class="said" aria-live="polite">
      @if (role(); as r) {
        <p class="block"><strong>{{ r.name }}</strong> will not let through: {{ r.blocks }}</p>
        @if (asks(); as q) { <p class="asks">On “{{ q.job }}” it asks: {{ q.asks }}</p> }
      } @else if (job(); as j) {
        <dl>@for (s of j.seats; track s.role) { <div><dt>{{ nameOf(s.role) }}</dt><dd>{{ s.asks }}</dd></div> }</dl>
      }
    </div>
  `,
  styleUrl: './jara-card.css',
  styles: `
    :host { --tx: #fff; --tx2: #cfe6db; background: radial-gradient(120% 90% at 50% 40%, #146049, #0a3d2d 70%); }
    .jobs { display: flex; flex-wrap: wrap; gap: 8px; margin: 18px 0 20px; }
    .jobs button { min-height: 44px; padding: 0 17px; border: 1px solid rgba(255, 255, 255, .5); border-radius: 12px; background: none; color: #fff; font: 600 13.5px Sora, sans-serif; cursor: pointer; transition: background .2s; }
    .jobs button:hover { background: rgba(255, 255, 255, .14); }
    .jobs button[aria-pressed=true] { border-color: #ffc94d; background: #ffc94d; color: #241600; }
    .table { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 14px 6px; margin: 0; padding: 0; list-style: none; }
    li button { display: grid; justify-items: center; gap: 7px; width: 100%; padding: 4px 0 6px; border: 0; border-radius: 12px; background: none; color: #e2f2ea; font: 500 12.5px/1.25 Sora, sans-serif; cursor: pointer; }
    .spot { position: relative; display: grid; place-items: end center; width: 100%; height: 84px; }
    .spot::before { content: ''; position: absolute; left: 14%; right: 14%; bottom: -5px; height: 14px; border-radius: 50%; background: radial-gradient(closest-side, rgba(0, 0, 0, .6), transparent); }
    .spot::after { content: ''; position: absolute; inset: -14px -6px -10px; border-radius: 50%; background: radial-gradient(closest-side, rgba(255, 214, 110, .5), transparent); opacity: 0; transition: opacity .4s; pointer-events: none; }
    img { position: relative; z-index: 1; width: auto; height: auto; max-width: 78%; max-height: 74px; opacity: .8; transform-origin: 50% 100%; transition: transform .5s cubic-bezier(.3, 1.6, .5, 1) calc(var(--i) * 22ms), opacity .3s; }
    li button:hover img { transform: translateY(-4px) rotate(-3deg); opacity: 1; }
    .up img, li button[aria-pressed=true] img { opacity: 1; transform: translateY(-6px) scale(1.16); }
    .up .spot::after, li button[aria-pressed=true] .spot::after { opacity: 1; }
    .up button, li button[aria-pressed=true] { color: #ffd776; font-weight: 700; }
    button:focus-visible { outline: 3px solid #ffc94d; outline-offset: 2px; }
    .said { display: grid; align-items: start; min-height: 132px; margin-top: 18px; padding-top: 18px; border-top: 1px solid rgba(255, 255, 255, .22); font: 400 14px/1.55 Sora, sans-serif; color: #fff; }
    dl { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 13px 26px; margin: 0; }
    dt { color: #ffd776; font-weight: 600; } dd { margin: 0; }
    .said .block { max-width: 34em; color: #fff; font: 400 clamp(1rem, 1.6vw, 1.15rem)/1.6 Sora, sans-serif; } .block strong { color: #ffd776; } .said .asks { max-width: 40em; margin-top: 12px; color: #cfe6db; }
    @container (max-width: 620px) { .table { grid-template-columns: repeat(4, minmax(0, 1fr)); } dl { grid-template-columns: minmax(0, 1fr); } .said { min-height: 232px; } }
    @container (max-width: 320px) { .table { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
    @media (prefers-reduced-motion: reduce) { img, .spot::after { transition: none; } }
  `
})
export class JaraTeamComponent {
  readonly tried = output<void>();
  private readonly data = inject(ServicesDataService);
  protected readonly roles = this.data.getJaraRoles();
  protected readonly jobs = this.data.getJaraJobs();
  private readonly jobAt = signal(0);
  private readonly roleKey = signal<string | null>(null);
  protected readonly role = computed(() => this.roles.find(r => r.key === this.roleKey()) ?? null);
  protected readonly job = computed(() => this.roleKey() ? null : this.jobs[this.jobAt()]);

  /** The question the chosen role brings to the first job that needs it. */
  protected readonly asks = computed(() => {
    for (const job of this.jobs) for (const seat of job.seats) if (seat.role === this.roleKey()) return { job: job.name, asks: seat.asks };
    return null;
  });

  protected seated(key: string): boolean { return !!this.job()?.seats.some(s => s.role === key); }
  protected nameOf(key: string): string { return this.roles.find(r => r.key === key)?.name ?? ''; }

  protected pickJob(name: string): void {
    this.roleKey.set(null);
    this.jobAt.set(this.jobs.findIndex(j => j.name === name));
    this.tried.emit();
  }

  protected pickRole(key: string): void {
    this.roleKey.update(now => (now === key ? null : key));
    this.tried.emit();
  }
}

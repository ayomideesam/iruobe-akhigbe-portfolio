import { ChangeDetectionStrategy, Component, output, signal } from '@angular/core';
import { InViewDirective } from 'src/app/shared/directives/in-view.directive';

/** One bank screen, built twice from the same data. The visitor drags the line between them. */
@Component({
  selector: 'app-jara-compare',
  standalone: true,
  imports: [InViewDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h3>Finish you can feel</h3>
    <p>The same screen with the same data, built twice. Drag the line across.</p>
    <div class="frame" [class.held]="held()" [style.--cut]="cut()" appInView (seen)="show()">
      <div class="pane rough" aria-hidden="true">
        <b>TRANSFER FORM</b>
        <span>acct_no</span><i>0123456789</i>
        <span>Amt</span><i>5000000</i>
        <span>Narration (optional)*</span><i class="empty"></i>
        <em>Error: value out of range (code -1)</em>
        <span class="row"><u>Reset</u><u>Submit</u><u>Cancel</u></span>
      </div>
      <div class="pane good" aria-hidden="true">
        <b>Send money</b>
        <span class="who"><s>AO</s><span><strong>Adaeze Okafor</strong>Sample Bank, 0123456789</span><q>Name confirmed</q></span>
        <span class="amount">₦5,000,000.00<small>Five million naira</small></span>
        <span class="hint">Above your ₦1,000,000 phone limit. Approve it with your token, or send less.</span>
        <span class="go">Approve with token</span>
      </div>
      <span class="line" aria-hidden="true"><span class="grip"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l-6 6 6 6M15 6l6 6-6 6"></path></svg></span></span>
      <input type="range" min="4" max="96" [value]="cut()" aria-label="Compare a rushed screen with a finished one" [attr.aria-valuetext]="words()" (input)="drag($event)">
    </div>
    <ul>
      <li>The amount reads at a glance</li>
      <li>The name is confirmed before money moves</li>
      <li>The error says what to do next</li>
    </ul>
    <p class="note">Sample data.</p>
  `,
  styleUrl: './jara-card.css',
  styles: `
    .frame { position: relative; display: grid; margin: 18px 0; border-radius: 16px; overflow: hidden; background: #fff; box-shadow: 0 18px 34px -22px rgba(0, 0, 0, .8); isolation: isolate; }
    .pane { grid-area: 1 / 1; display: flex; flex-direction: column; min-height: 356px; padding: 20px max(18px, 50% - 190px); text-align: start; }
    .rough { gap: 3px; background: #d6d3ce; color: #505050; font: 13px/1.25 'Times New Roman', serif; }
    .rough b { margin: 0 0 6px 26px; color: #00c; font-size: 21px; text-decoration: underline; }
    .rough i { width: 74%; padding: 2px 4px; border: 2px inset #aaa; background: #fff; color: #000; font: 13px 'Courier New', monospace; }
    .rough .empty { width: 92%; height: 58px; margin-left: 9px; }
    .rough em { margin: 7px 0; color: #a80000; font-style: normal; font-size: 12px; }
    .rough .row { display: flex; gap: 2px; justify-content: flex-end; }
    .rough u { padding: 3px 8px; border: 2px outset #bbb; background: #c9c9c9; color: #222; text-decoration: none; }
    .good { gap: 14px; background: linear-gradient(170deg, #f6fbf8, #e3f1ea); color: #0c2a20; font: 400 13px/1.45 Sora, sans-serif; clip-path: inset(0 0 0 calc(var(--cut) * 1%)); transition: clip-path 1.1s cubic-bezier(.3, .9, .3, 1); }
    .good b { font: 700 21px/1.2 Outfit, sans-serif; }
    .who { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 11px; padding: 11px 12px; border-radius: 13px; background: #fff; }
    .who strong { display: block; font-weight: 600; font-size: 14px; }
    s { display: grid; place-items: center; width: 38px; height: 38px; border-radius: 50%; background: #0f6b4c; color: #fff; font: 600 13px Outfit, sans-serif; text-decoration: none; }
    q { margin-left: auto; padding: 3px 10px; border-radius: 20px; background: #d3f0e1; color: #0b5a3e; font-weight: 600; font-size: 11.5px; quotes: none; }
    .amount { font: 700 clamp(25px, 8cqw, 34px)/1.1 Outfit, sans-serif; letter-spacing: -.02em; font-variant-numeric: tabular-nums; }
    .amount small { display: block; margin-top: 5px; font: 400 13px Sora, sans-serif; letter-spacing: 0; color: #456358; }
    .hint { padding: 10px 12px; border-radius: 11px; background: #fff1cc; color: #573c00; }
    .go { display: grid; place-items: center; min-height: 46px; margin-top: auto; border-radius: 12px; background: #0f6b4c; color: #fff; font-weight: 600; font-size: 14px; }
    .line { position: absolute; inset: 0; z-index: 2; pointer-events: none; transform: translateX(calc(var(--cut) * 1%)); transition: transform 1.1s cubic-bezier(.3, .9, .3, 1); }
    .line::before { content: ''; position: absolute; left: -2px; top: 0; bottom: 0; width: 4px; background: #ffc94d; }
    .grip { position: absolute; left: -23px; top: 50%; display: grid; place-items: center; width: 46px; height: 46px; margin-top: -23px; border-radius: 50%; background: #ffc94d; color: #241600; box-shadow: 0 5px 16px rgba(0, 0, 0, .4); }
    .held .good, .held .line { transition: none; }
    input { position: absolute; inset: 0; z-index: 3; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: ew-resize; touch-action: pan-y; }
    .frame:has(input:focus-visible) .grip { outline: 3px solid #241600; outline-offset: -6px; box-shadow: 0 0 0 4px #ffc94d; }
    ul { display: flex; flex-wrap: wrap; gap: 6px 20px; margin: 0; padding: 0; list-style: none; font: 400 13.5px/1.5 Sora, sans-serif; color: var(--tx); }
    li { position: relative; padding-left: 20px; }
    li::before { content: ''; position: absolute; left: 2px; top: 5px; width: 9px; height: 5px; border: solid var(--leaf); border-width: 0 0 2px 2px; rotate: -45deg; }
    @media (prefers-reduced-motion: reduce) { .good, .line { transition: none; } }
  `
})
export class JaraCompareComponent {
  readonly tried = output<void>();
  /** Starts on the rushed screen and draws back once, so the idea is clear before anything is touched. */
  protected readonly cut = signal(94);
  protected readonly held = signal(false);

  protected show(): void {
    if (!this.held()) this.cut.set(38);
  }

  protected drag(event: Event): void {
    this.held.set(true);
    this.cut.set(+(event.target as HTMLInputElement).value);
    this.tried.emit();
  }

  protected words(): string {
    const good = 100 - this.cut();
    return good > 70 ? 'Mostly the finished screen' : good < 30 ? 'Mostly the rushed screen' : 'Half and half';
  }
}

import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { AiTokensComponent } from './ai-tokens.component';
import { ChasedBugComponent } from './chased-bug.component';
import { CvBadgeComponent } from './cv-badge.component';
import { CvContactComponent } from './cv-contact.component';
import { CvObjectComponent } from './cv-object.component';
import { CvVoiceComponent } from './cv-voice.component';

/**
 * Doorway to everything that brings the CV to life, and to the parts of it other pages borrow. Each part loads after the page itself, and the whole element is
 * left out of the PDF and of print, so the CV underneath stays plain text.
 */
@Component({
  selector: 'app-cv-live',
  standalone: true,
  imports: [AiTokensComponent, ChasedBugComponent, CvBadgeComponent, CvContactComponent, CvObjectComponent, CvVoiceComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host { display: contents; }
    @media print { :host { display: none; } }
  `,
  template: `
    @switch (part()) {
      @case ('object') { @defer (on idle) { <app-cv-object kind="object" [text]="text()" /> } }
      @case ('award') { @defer (on idle) { <app-cv-object kind="award" [text]="text()" /> } }
      @case ('logos') { @defer (on idle) { <app-cv-object kind="logos" [text]="text()" /> } }
      @case ('hello') { @defer (on idle) { <app-cv-object kind="hello" [text]="text()" /> } }
      @case ('voice') { @defer (on idle) { <app-cv-voice [language]="text()" /> } }
      @case ('greeting') { @defer (on idle) { <app-cv-voice [language]="text()" [say]="true" /> } }
      @case ('contact') { @defer (on idle) { <app-cv-contact [kind]="text()" /> } }
      @case ('badge') { @defer (on idle) { <app-cv-badge /> } }
      @case ('bug') { @defer (on idle) { <app-chased-bug /> } }
      @case ('tokens') { @defer (on idle) { <app-ai-tokens /> } }
    }
  `
})
export class CvLiveComponent {
  readonly part = input.required<'object' | 'award' | 'logos' | 'hello' | 'voice' | 'greeting' | 'contact' | 'badge' | 'tokens' | 'bug'>();
  /** The object's name, or the words on the CV that decide what is shown. */
  readonly text = input('');
}

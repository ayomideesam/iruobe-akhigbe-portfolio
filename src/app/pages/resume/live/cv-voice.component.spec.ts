import { TestBed } from '@angular/core/testing';
import { SeasonService } from 'src/app/core/services/season.service';
import { CvVoiceComponent } from './cv-voice.component';

class FakeAudio {
  static made: FakeAudio[] = [];
  onended?: () => void;
  onerror?: () => void;
  paused = true;
  constructor(readonly src: string) { FakeAudio.made.push(this); }
  play() { this.paused = false; return Promise.resolve(); }
  pause() { this.paused = true; }
}

function render(language: string, day: string) {
  TestBed.overrideProvider(SeasonService, { useValue: { day: () => day } });
  const f = TestBed.createComponent(CvVoiceComponent);
  f.componentRef.setInput('language', language);
  f.detectChanges();
  return { f, button: f.nativeElement.querySelector('button') as HTMLButtonElement };
}

describe('CvVoiceComponent', () => {
  beforeEach(() => { FakeAudio.made = []; vi.stubGlobal('Audio', FakeAudio); });
  afterEach(() => vi.unstubAllGlobals());

  it('should say the greeting of the day in that language, and nothing before it is pressed', () => {
    const { button } = render('Yoruba', '2026-12-30');
    expect(FakeAudio.made).toHaveLength(0);
    expect(button.getAttribute('aria-label')).toBe('Hear a greeting in Yoruba');
    button.click();
    expect(FakeAudio.made[0].src).toContain('yo-stars.m4a');
  });

  it('should say a plain hello once the season is over', () => {
    render('Hausa', '2027-01-05').button.click();
    expect(FakeAudio.made[0].src).toContain('ha-always.m4a');
  });

  it('should stop when pressed again, and when another greeting starts', () => {
    const { f, button } = render('French', '2027-01-01');
    button.click(); button.click();
    expect(FakeAudio.made[0].paused).toBe(true);
    button.click();
    const other = TestBed.createComponent(CvVoiceComponent);
    other.componentRef.setInput('language', 'English');
    other.detectChanges();
    other.nativeElement.querySelector('button').click();
    f.detectChanges();
    expect(FakeAudio.made.map(a => a.paused)).toEqual([true, true, false]);
    expect(button.classList.contains('playing')).toBe(false);
  });

  it('should go quiet again when a recording cannot be loaded', () => {
    const { f, button } = render('English', '2027-01-05');
    button.click(); f.detectChanges();
    expect(button.classList.contains('playing')).toBe(true);
    FakeAudio.made[0].onerror?.(); f.detectChanges();
    expect(button.classList.contains('playing')).toBe(false);
  });
});

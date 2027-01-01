import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { RouterTestingModule } from '@angular/router/testing';
import { FormsModule } from '@angular/forms';
import { SharedModule } from 'src/app/shared/shared.module';

import { AtsPdfService } from 'src/app/core/services/ats-pdf.service';
import { LoadingService } from 'src/app/core/services/loading.service';
import { PdfService } from 'src/app/core/services/pdf.service';
import { ResumeComponent } from './resume.component';

// Was a bare CLI scaffold with no TestBed configuration at all, so it threw on
// creation. It never surfaced because a compile error in app.component.spec.ts
// failed the whole Karma run before any spec executed.
describe('ResumeComponent', () => {
  let component: ResumeComponent;
  let fixture: ComponentFixture<ResumeComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ResumeComponent],
      imports: [SharedModule, RouterTestingModule, FormsModule, NoopAnimationsModule],
      schemas: [NO_ERRORS_SCHEMA]
    }).compileComponents();

    fixture = TestBed.createComponent(ResumeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  // Both downloads used to fail without a word: the loading screen went away and nothing had happened.
  for (const [name, press, service, method] of [
    ['ATS', () => component.downloadATSFriendlyPDF(), AtsPdfService, 'generateATSFriendlyPDF'],
    ['visual', () => component.downloadPDF(), PdfService, 'generatePDF']
  ] as const) {
    it(`should say so when the ${name} PDF cannot be made, and take it back when it can`, async () => {
      const alert = () => { fixture.detectChanges(); return fixture.nativeElement.querySelector('.pdf-failed').textContent.trim(); };
      document.body.append(fixture.nativeElement);
      const make = vi.spyOn(TestBed.inject(service as typeof PdfService), method as 'generatePDF').mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce();
      expect(alert()).toBe('');
      await press();
      expect(alert()).toContain('could not be prepared');
      expect(TestBed.inject(LoadingService).loading()).toBe(false);
      await press();
      expect(make).toHaveBeenCalledTimes(2);
      expect(alert()).toBe('');
    });
  }
});

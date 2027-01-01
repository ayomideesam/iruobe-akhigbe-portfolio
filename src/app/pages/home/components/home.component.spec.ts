import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { RouterTestingModule } from '@angular/router/testing';
import { FormsModule } from '@angular/forms';
import { SharedModule } from 'src/app/shared/shared.module';

import { AtsPdfService } from 'src/app/core/services/ats-pdf.service';
import { ProjectDataService } from 'src/app/core/services/project-data.service';
import { ResumeDataService } from 'src/app/core/services/resume-data.service';
import { HomeComponent } from './home.component';

// Was a bare CLI scaffold with no TestBed configuration at all, so it threw on
// creation. It never surfaced because a compile error in app.component.spec.ts
// failed the whole Karma run before any spec executed.
describe('HomeComponent', () => {
  let component: HomeComponent;
  let fixture: ComponentFixture<HomeComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [HomeComponent],
      imports: [SharedModule, RouterTestingModule, FormsModule, NoopAnimationsModule],
      schemas: [NO_ERRORS_SCHEMA]
    }).compileComponents();

    fixture = TestBed.createComponent(HomeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('window controls and dock', () => {
    const visible = () => component.visibleProjects.map(p => p.key);
    const docked = () => component.dockProjects.map(p => p.key);

    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('closing a window brings in the next docked project and docks the closed one last', () => {
      component.swapProject(1, 'close');
      expect(visible()).toEqual(['nxp', 'cap', 'fms']); // waits for the exit animation
      vi.runAllTimers();
      expect(visible()).toEqual(['nxp', 'trade', 'fms']);
      expect(docked()).toEqual(['costaff', 'tiger', 'xpath', 'cap']);
      expect(component.swapAnnouncement()).toContain('Globus Trade — Import opened');
    });

    it('ignores a second control while a window is still leaving', () => {
      component.swapProject(0, 'minimise');
      component.swapProject(2, 'close');
      vi.runAllTimers();
      expect(visible()).toEqual(['trade', 'cap', 'fms']);
    });

    it('opens a docked project in the stalest slot, rightmost first, and docks the window it replaces in place', () => {
      expect(component.restoreTarget.key).toBe('fms'); // what the dock tooltip promises
      component.restoreProject('xpath');
      vi.runAllTimers();
      expect(visible()).toEqual(['nxp', 'cap', 'xpath']);
      expect(docked()).toEqual(['trade', 'costaff', 'tiger', 'fms']);

      component.restoreProject('tiger');
      vi.runAllTimers();
      expect(visible()).toEqual(['nxp', 'tiger', 'xpath']);
      expect(component.restoreTarget.key).toBe('nxp');

      component.restoreProject('costaff');
      vi.runAllTimers();
      expect(visible()).toEqual(['costaff', 'tiger', 'xpath']);
    });
  });

  describe('professional journey', () => {
    it('should tell the same story as the CV: each company spans the same dates as its CV roles', () => {
      const firstWord = (company: string) => company.split(' ')[0].toLowerCase();
      const jobs = new ResumeDataService().getEmploymentHistory();
      // The 2024 contract is on Home and left off the CV on purpose (owner decision, 29 Dec 2026).
      const homeOnly = ['hiedberg'];
      for (const e of component.experiences.filter(x => !homeOnly.includes(x.key))) {
        // The CV lists a promotion as two roles, newest first; the home card spans both.
        const roles = jobs.filter(j => firstWord(j.company) === firstWord(e.company));
        expect(roles.length, e.company).toBeGreaterThan(0);
        const span = `${roles.at(-1)!.period.split(' — ')[0]} — ${roles[0].period.split(' — ')[1]}`;
        expect(e.period.replace(' - ', ' — ')).toBe(span);
      }
    });

    it('should draw the growth arc oldest first, rising, with one step per role', () => {
      const scopes = component.growthArc.map(a => a.scope);
      expect([...scopes].sort((a, b) => a - b)).toEqual(scopes);
      expect(new Set(component.growthArc.map(a => a.key)).size).toBe(component.experiences.length);
    });
  });

  describe('current work', () => {
    it('should land each column on its digit, with column i spinning i full turns', () => {
      const card = (name: string) => component.currentlyBuilding.modules.find(m => m.name.startsWith(name))!;
      expect(card('Trade Export').odometer.map(c => c.to)).toEqual([1, 10, 20]);
      expect(card('CAP — Corporate').odometer.map(c => c.to)).toEqual([1, 10]);
      expect(card('Trade Export').odometer[2].digits.at(-1)).toBe(0);
    });

    it('should show steps, not a percentage nobody measured, for work still being built', () => {
      const card = [...fixture.nativeElement.querySelectorAll('.cb-module')].find((el: any) => el.textContent.includes('Fraud Monitoring Dashboards')) as HTMLElement;
      expect(card.querySelector('.odo-unit')!.textContent!.trim()).toBe('of 2');
      expect(card.querySelector('[role=progressbar]')!.getAttribute('aria-valuetext')).toBe('Step 1 of 2');
      expect(card.textContent).not.toContain('%');
    });

    // "Roll out to production in October 2026" was still on the site, and in the CV, in January 2027.
    it('should not promise a release that has already happened, here or in the CV and case studies', () => {
      const words = [fixture.nativeElement.textContent, JSON.stringify(component.currentlyBuilding), JSON.stringify(TestBed.inject(ResumeDataService).getAtsResume('')), JSON.stringify(TestBed.inject(ProjectDataService).getProjects())].join(' ');
      expect(words).not.toMatch(/rolls? out to production|rolling out|shipping in|for October/i);
    });
  });

  it('should offer the CV again when it could not be prepared', async () => {
    const button = () => { fixture.detectChanges(); return fixture.nativeElement.querySelector('.btn-cv').textContent.trim(); };
    vi.spyOn(TestBed.inject(AtsPdfService), 'generateATSFriendlyPDF').mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce();
    expect(button()).toBe('Download CV');
    await component.downloadCv();
    expect(button()).toBe('Try CV again');
    await component.downloadCv();
    expect(button()).toBe('Download CV');
  });
});

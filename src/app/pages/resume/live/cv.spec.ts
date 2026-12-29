import { TestBed } from '@angular/core/testing';
import { resumeCopy } from 'src/app/core/services/pdf.service';
import { ResumeDataService } from 'src/app/core/services/resume-data.service';
import { marksFor } from 'src/app/season/stamp-marks';
import { artFor, awardFor, contactFor, employerLogo, helloFor, lagosNow, logosFor, span, yearAt } from './cv';
import { CvContactComponent } from './cv-contact.component';

const cv = () => TestBed.inject(ResumeDataService);

describe('living resume page', () => {
  it('should leave every living and festive part out of the PDF and keep the CV itself', () => {
    const page = document.createElement('app-resume');
    page.innerHTML = '<h3>SKILLS<app-season><i></i></app-season><app-cv-live><q>Bonjour</q><button>Call</button></app-cv-live></h3><li class="skill-chip lit" style="--lit: red">Angular</li>';
    const copy = resumeCopy(page);
    expect(copy.querySelector('app-season, app-cv-live')).toBeNull();
    expect(copy.querySelector('.lit')).toBeNull();
    expect(copy.textContent).toBe('SKILLSAngular');
    expect(page.querySelector('app-season')).not.toBeNull(); // the page on screen is untouched
  });

  it('should give every achievement its own object', () => {
    const names = cv().getKeyTechnicalAchievements().map(a => awardFor(a)?.name);
    expect(names).not.toContain(undefined);
    expect(new Set(names).size).toBe(names.length);
  });

  it('should count only a figure the achievement states', () => {
    for (const a of cv().getKeyTechnicalAchievements()) {
      const total = awardFor(a)?.total;
      if (total) expect(a).toContain(String(total));
    }
    expect(awardFor('⚡ A fast release with no figure')?.total).toBeNull();
    expect(awardFor('No symbol here')).toBeNull();
  });

  it('should show each employer its own logo and none for an unknown one', () => {
    const known = cv().getEmploymentHistory().filter(job => /globus|zenith|upperlink|samsky/i.test(job.company));
    expect(new Set(known.map(job => employerLogo(job.company)))).toEqual(new Set(['globus', 'zenith', 'samsky', 'upperlink'].map(n => `assets/logos/${n}.svg`)));
    expect(employerLogo('Zenith Bank PLC')).toBe('assets/logos/zenith.svg');
    expect(employerLogo('Somewhere Else Ltd')).toBeNull();
  });

  it('should hang a logo only on a tier that names the technology', () => {
    expect(logosFor('Angular v4–v22|TypeScript|RxJS')).toEqual(['angular', 'typescript']);
    expect(logosFor('Angular Material · Bootstrap|REST contracts')).toEqual([]);
  });

  it('should read the years of a job and count them back while scrolling', () => {
    const job = span('Jun 2018 — Feb 2022', Date.UTC(2026, 11, 30));
    expect(yearAt(job, 0)).toBe(2022);
    expect(yearAt(job, 1)).toBe(2018);
    expect(yearAt(span('Jan 2026 — Present', Date.UTC(2026, 11, 30)), 0)).toBe(2026);
  });

  it('should date the greeting stamp with the day of the visit', () => {
    expect(marksFor('stars', '2026-12-30')[0].middle).toEqual(['DEC 30', '2026']);
    expect(marksFor('fireworks', '2027-01-01')[0].middle).toEqual(['JAN 1', '2027']);
  });

  it('should greet in every language on the CV', () => {
    for (const { name } of cv().getLanguages()) for (const style of ['stars', 'fireworks', 'notes'] as const) expect(helloFor(name, style), name).not.toBeNull();
    expect(helloFor('Latin', 'stars')).toBeNull();
  });

  it('should say a plain hello once the season is over', () => {
    for (const { name } of cv().getLanguages()) expect(helloFor(name)?.text, name).not.toMatch(/christmas|year|no[eë]l|kirsimeti|kérésì/i);
  });

  it('should have a recording for every hello the page can show', () => {
    for (const { name } of cv().getLanguages()) for (const style of ['stars', 'fireworks', 'notes', undefined] as const)
      expect(helloFor(name, style)?.voice, `${name} ${style}`).toMatch(/^assets\/resume\/voice\/(en|yo|fr|ha)-(always|stars|fireworks|notes)\.m4a$/);
    expect(helloFor('Yoruba', 'stars')?.voice).toBe('assets/resume/voice/yo-stars.m4a');
    expect(helloFor('French', 'notes')?.voice).toBe(helloFor('French')?.voice); // the same word, so the same recording
  });

  it('should wear Christmas art only in season', () => {
    expect(artFor('phone', true).src).toContain('assets/season/');
    expect(artFor('phone', false).src).toContain('assets/resume/');
    expect(artFor('letter', true)).toEqual(artFor('letter', false)); // has nothing festive to take off
  });

  it('should offer to call the number on the CV and to write from the visitor\'s own mail service', () => {
    const data = cv().getContact(), call = contactFor('phone', data)!, mail = contactFor('email', data)!;
    expect(call.ways.map(w => w.url)).toEqual(['tel:+2347038772342', 'https://wa.me/2347038772342']);
    expect(call.value).toBe('+234 703 877 2342');
    expect(mail.ways.map(w => w.label)).toEqual(['Gmail', 'Yahoo Mail', 'Outlook', 'My mail app']);
    for (const { url } of mail.ways) expect(decodeURIComponent(url)).toContain(data.email);
    expect(contactFor('pin', data)).toBeNull();
  });

  it('should know when Lagos is asleep', () => {
    expect(lagosNow(Date.UTC(2026, 11, 29, 13, 5))).toEqual({ time: '2:05 pm', awake: true });
    expect(lagosNow(Date.UTC(2026, 11, 29, 1, 0)).awake).toBe(false);
  });

  it('should ask before calling, and open the map in a new tab', async () => {
    const make = async (kind: string) => { const f = TestBed.createComponent(CvContactComponent); f.componentRef.setInput('kind', kind); await f.whenStable(); f.detectChanges(); return f.nativeElement as HTMLElement; };
    const phone = await make('phone');
    expect(phone.querySelector('button.line')?.getAttribute('aria-label')).toBe('Call Akhigbe? +234 703 877 2342');
    expect(phone.querySelector('.line[href]')).toBeNull(); // a press never dials by itself
    expect(phone.querySelector('[popover] a[href="tel:+2347038772342"]')).not.toBeNull();
    const map = (await make('pin')).querySelector('a.line')!;
    expect(map.getAttribute('href')).toContain('google.com/maps');
    expect(map.getAttribute('target')).toBe('_blank');
    expect(map.getAttribute('rel')).toContain('noopener');
  });
});

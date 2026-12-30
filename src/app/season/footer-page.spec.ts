import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { zeroIn } from '../pages/resume/live/chased-bug.component';
import { FooterComponent, besideLagos } from '../shared/components/footer/footer.component';
import { SharedModule } from '../shared/shared.module';
import { BusRoute, STOPS, lampsOn, nextStop, stopAt } from './bus-route';
import { SOCIALS, SeasonRocketComponent, SeasonYearComponent, turnOf } from './season-parting.component';
import { SeasonRouteComponent } from './season-route.component';
import { trimsFor } from './trims';

const on = (day: string) => vi.spyOn(Date, 'now').mockReturnValue(Date.parse(`${day}T09:00:00+01:00`));
const all = STOPS.map(stop => stop.path);

describe('festive footer', () => {
  beforeEach(() => {
    on('2026-12-30');
    sessionStorage.clear();
    TestBed.configureTestingModule({ imports: [SharedModule], providers: [provideRouter(all.map(path => ({ path: path.slice(1), children: [] })))] });
  });
  afterEach(() => vi.restoreAllMocks());

  describe('the bus route', () => {
    it('should know the page whatever follows its address', () => {
      expect(stopAt('/services?season=2026-12-30#top')?.name).toBe('Services');
      expect(stopAt('/contact/')?.name).toBe('Contact');
      expect(stopAt('/?a=1')?.name).toBe('Home');
      expect(stopAt('/nowhere')).toBeUndefined();
    });

    it('should name the next page not yet seen, and none once all are', () => {
      expect(nextStop('/', ['/'])?.path).toBe('/services');
      expect(nextStop('/resume', ['/resume', '/'])?.path).toBe('/services');
      expect(nextStop('/projects', all.filter(path => path !== '/services'))?.path).toBe('/services');
      expect(nextStop('/', all)).toBeNull();
    });

    it('should tick each page once and remember the trip after a reload', async () => {
      const route = TestBed.inject(BusRoute), router = TestBed.inject(Router);
      for (const path of ['/services', '/contact', '/services']) await router.navigateByUrl(path);
      expect(route.here()).toBe('/services');
      expect(route.reached()).toEqual(['/', '/services', '/contact']);
      expect(JSON.parse(sessionStorage.getItem('iru-stops')!)).toEqual(['/', '/services', '/contact']);
    });

    it('should start again from a damaged memory instead of failing', () => {
      sessionStorage.setItem('iru-stops', '{broken');
      expect(TestBed.inject(BusRoute).reached()).toEqual(['/']);
    });

    it('should say the trip is complete only when every page has been seen', () => {
      sessionStorage.setItem('iru-stops', JSON.stringify(all.slice(0, 4)));
      const f = TestBed.createComponent(SeasonRouteComponent);
      f.detectChanges();
      expect(f.nativeElement.textContent).toContain('4 of 5 stops');
      expect(f.nativeElement.querySelector('a').getAttribute('href')).toBe('/resume');
      TestBed.inject(BusRoute).reached.set(all);
      f.detectChanges();
      expect(f.nativeElement.textContent).toContain('You don reach!');
      expect(f.nativeElement.querySelector('a')).toBeNull();
    });
  });

  it('should light the street lamp by the clock in Lagos', () => {
    const at = (time: string) => lampsOn(Date.parse(`2026-12-30T${time}:00+01:00`));
    expect([at('00:10'), at('05:30'), at('12:00'), at('18:00'), at('19:00'), at('23:59')]).toEqual([true, true, false, false, true, true]);
  });

  it('should tell the visitor their own time, with the day only when it differs', () => {
    const now = new Date('2026-12-30T23:30:00Z');
    expect(besideLagos(now, 'Africa/Lagos')).toBe('Same time as yours');
    expect(besideLagos(now, 'Africa/Douala')).toBe('Same time as yours');
    expect(besideLagos(now, 'America/New_York').replace(/\s/g, ' ')).toBe('Wed 6:30 PM where you are');
    expect(besideLagos(new Date('2026-12-30T12:00:00Z'), 'Europe/London').replace(/\s/g, ' ')).toBe('12:00 PM where you are');
  });

  it('should send the bug to the figure that reads exactly zero', () => {
    const strip = document.createElement('div');
    strip.innerHTML = '<b class="stat-value">100</b><b class="stat-value"> 0 </b><b class="stat-value">30K+</b>';
    expect(zeroIn(strip)).toBe(strip.children[1]);
    strip.children[1].remove();
    expect(zeroIn(strip)).toBeNull();
    expect(zeroIn(null)).toBeNull();
  });

  it('should turn the year only once it is 2027', () => {
    const turned = (day: string) => {
      on(day);
      TestBed.resetTestingModule();
      const f = TestBed.createComponent(SeasonYearComponent);
      f.detectChanges();
      return f.nativeElement.classList.contains('waiting');
    };
    expect(turned('2026-12-31')).toBe(true);
    expect(turned('2027-01-01')).toBe(false);
    expect([turned('2027-12-01'), turned('2028-01-01')]).toEqual([true, false]);
  });

  it('should turn as many digits as the year needs', () => {
    expect(turnOf(2027)).toEqual({ stem: '202', years: ['6', '7'] });
    expect(turnOf(2030)).toEqual({ stem: '20', years: ['29', '30'] });
  });

  it('should leave by firework in the holiday and by paper aeroplane on the first working day', () => {
    const art = (day: string) => {
      on(day);
      TestBed.resetTestingModule();
      const f = TestBed.createComponent(SeasonRocketComponent);
      f.detectChanges();
      return f.nativeElement.querySelector('.ready').getAttribute('src');
    };
    expect(art('2026-12-31')).toContain('skyrocket');
    expect(art('2027-01-04')).toContain('paper-plane');
  });

  describe('the footer itself', () => {
    const footer = () => { const f = TestBed.createComponent(FooterComponent); f.detectChanges(); const page: HTMLElement = f.nativeElement; f.destroy(); return page; };

    it('should hang the ornaments in the order of the links beside them', () => {
      const names = Array.from(footer().querySelectorAll('.connect-link')).map(link => link.textContent!.trim().toLowerCase());
      expect(names).toHaveLength(SOCIALS.length);
      SOCIALS.forEach((name, i) => expect(names[i]).toContain(name));
    });

    it('should have a stop for every page link, and a link for every stop', () => {
      const paths = Array.from(footer().querySelectorAll('.quick-link')).map(link => link.getAttribute('href'));
      expect(paths).toEqual(all);
    });

    it('should keep plain working links under the contact cards', () => {
      const links = Array.from(footer().querySelectorAll('.touch-link')).map(link => link.getAttribute('href')!.split(':')[0]);
      expect(links).toEqual(['mailto', 'tel']);
    });

    it('should carry nothing festive on 5 January', () => {
      on('2027-01-05');
      expect(trimsFor('2027-01-05')).toBeNull();
      expect(footer().querySelector('app-season-halt, app-season-route, app-season-social, app-season-rocket, app-season-year, app-season-road')).toBeNull();
    });
  });
});

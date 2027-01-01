import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { AnalyticsService, eventForLink } from './analytics.service';

@Component({ template: '' })
class PageComponent { }

const LIVE = 'iruobeakhigbe.netlify.app';

describe('AnalyticsService', () => {
  let analytics: AnalyticsService;
  const page = window as Window & { dataLayer?: IArguments[]; gtag?: unknown };
  const sent = () => (page.dataLayer ?? []).map(args => [...args]);
  const events = () => sent().filter(([kind]) => kind === 'event').map(([, name, more]) => [name, more.detail]);
  const script = () => document.querySelectorAll('script[src*="googletagmanager"]');

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([{ path: '**', component: PageComponent }])] });
    analytics = TestBed.inject(AnalyticsService);
  });

  afterEach(() => {
    delete page.dataLayer;
    delete page.gtag;
    script().forEach(one => one.remove());
    history.replaceState(null, '', '/');
  });

  it('should count the live site', async () => {
    analytics.start(LIVE);
    await TestBed.inject(Router).navigateByUrl('/');
    expect(script().length).toBe(1);
    expect(sent().map(([kind, id]) => kind === 'config' ? id : kind)).toEqual(['js', 'G-XLXWY0L9JM']);
  });

  // Google counts each change of address by itself: one more from here and every page counts twice.
  it('should leave the page views to Google', async () => {
    analytics.start(LIVE);
    for (const url of ['/', '/projects', '/contact']) await TestBed.inject(Router).navigateByUrl(url);
    expect(events()).toEqual([]);
    expect(sent().filter(([kind]) => kind === 'config').length).toBe(1);
  });

  it('should have the new title in place before the address changes', async () => {
    const router = TestBed.inject(Router);
    analytics.start(LIVE);
    await router.navigateByUrl('/');
    const titles: string[] = [];
    const push = vi.spyOn(TestBed.inject(Router)['location' as never] as { go: () => void }, 'go').mockImplementation(() => { titles.push(document.title); });
    await router.navigateByUrl('/projects');
    await router.navigateByUrl('/resume?from=home');
    push.mockRestore();
    expect(titles).toEqual(['Akhigbe Iruobe | Enterprise Angular Case Studies', 'Akhigbe Iruobe | Resume, Senior Angular Engineer']);
  });

  it('should count nothing on a local copy, a deploy preview or a browser driven by a script', async () => {
    for (const [host, driven] of [['localhost', false], ['127.0.0.1', false], [`deploy-preview-9--${LIVE}`, false], [LIVE, true]] as const) {
      Object.defineProperty(navigator, 'webdriver', { configurable: true, value: driven });
      analytics.start(host);
      analytics.track('contact_sent');
    }
    delete (navigator as { webdriver?: unknown }).webdriver;
    await TestBed.inject(Router).navigateByUrl('/');
    expect(script().length).toBe(0);
    expect(page.dataLayer).toBeUndefined();
  });

  it('should leave out a browser that asked for it, until it asks to come back', () => {
    history.replaceState(null, '', '/?count=off');
    analytics.start(LIVE);
    history.replaceState(null, '', '/');
    analytics.start(LIVE);
    expect(page.dataLayer).toBeUndefined();
    history.replaceState(null, '', '/?count=on');
    analytics.start(LIVE);
    expect(sent()[0][0]).toBe('js');
  });

  it('should report a pressed contact link once, whatever was pressed inside it, and no ordinary link', () => {
    analytics.start(LIVE);
    const box = document.createElement('div');
    box.innerHTML = '<a href="https://calendly.com/iruobeakhigbe/30min"><b>Book</b></a><a href="#here">Here</a>';
    box.addEventListener('click', e => e.preventDefault());
    document.body.append(box);
    box.querySelector('b')!.click();
    box.querySelectorAll('a')[1].click();
    box.remove();
    expect(events()).toEqual([['book_call', undefined]]);
  });

  it('should count a repeated touch once a visit', () => {
    analytics.start(LIVE);
    for (const what of ['bell', 'bell', 'car', 'bell']) analytics.trackOnce('lagoon_touch', what);
    expect(events()).toEqual([['lagoon_touch', 'bell'], ['lagoon_touch', 'car']]);
  });
});

describe('eventForLink()', () => {
  it('should know every way of reaching out that the site offers', () => {
    expect(['mailto:a@b.co', 'https://mail.google.com/mail/?view=cm', 'https://compose.mail.yahoo.com/?to=a', 'https://outlook.live.com/mail/0/'].map(eventForLink)).toEqual(Array(4).fill('email_click'));
    expect(['https://wa.me/234', 'https://api.whatsapp.com/send/?phone=234'].map(eventForLink)).toEqual(Array(2).fill('whatsapp_click'));
    expect(eventForLink('tel:+234')).toBe('phone_click');
    expect(eventForLink('https://www.youtube.com/@AyomideIruobe')).toBe('youtube_click');
    expect(eventForLink('https://paystack.shop/pay/akhigbe-coffee')).toBe('coffee_click');
    expect(eventForLink('https://iruobeakhigbe.netlify.app/contact')).toBeNull();
    expect(eventForLink('https://example.com/?next=https://wa.me/234')).toBeNull();
  });
});

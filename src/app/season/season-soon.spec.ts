import { TestBed } from '@angular/core/testing';
import { SeasonService } from '../core/services/season.service';

const page = window as unknown as { WebGL2RenderingContext?: unknown };
const preloads = () => [...document.head.querySelectorAll<HTMLLinkElement>('link[rel=preload][href*="assets/season"]')].map(l => l.getAttribute('href') as string);

/** A visitor who opens the home page at that moment. */
function open(moment: string, { webgl = true, saveData = false } = {}): SeasonService {
  history.replaceState(null, '', `/?season=${moment}`);
  if (webgl) page.WebGL2RenderingContext = class {}; else delete page.WebGL2RenderingContext;
  Object.defineProperty(navigator, 'connection', { value: { saveData }, configurable: true });
  return TestBed.inject(SeasonService);
}

describe('the first frame', () => {
  afterEach(() => {
    delete page.WebGL2RenderingContext;
    Reflect.deleteProperty(navigator, 'connection');
    document.head.querySelectorAll('link[rel=preload][href*="assets/season"]').forEach(l => l.remove());
    history.replaceState(null, '', '/');
  });

  it('should be dressed for the scene before the scene is there, in the light of the hour', () => {
    const season = open('2026-12-30T13:00');
    expect(season.sceneComing()).toBe(true);
    expect(season.sceneReady()).toBe(false);
    expect(season.sceneBright()).toBe(true);
    expect(preloads()).toEqual(['assets/season/soon-noon.webp']);
  });

  it('should be dark in the evening', () => { expect(open('2026-12-30T22:00').sceneBright()).toBe(false); });

  it('should go on after the season', () => { expect(open('2027-02-01T13:00').sceneComing()).toBe(true); });

  it.each([['the browser cannot draw the scene', { webgl: false }], ['the visitor saves data', { saveData: true }]])('should stay the everyday hero, and fetch nothing, when %s', (_, visitor) => {
    expect(open('2026-12-30T13:00', visitor).sceneComing()).toBe(false);
    expect(preloads()).toEqual([]);
  });
});

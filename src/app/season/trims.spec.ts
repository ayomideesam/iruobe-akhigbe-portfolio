import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SeasonService } from '../core/services/season.service';
import { litBulbs, SeasonLightsComponent } from './season-lights.component';
import { SeasonHatComponent } from './season-hat.component';
import { parkingSpot, SeasonRoadComponent, wheelDegrees } from './season-road.component';
import { sparkCount, SeasonSparksComponent } from './season-sparks.component';
import { trimsFor } from './trims';

const on = (day: string) => vi.spyOn(Date, 'now').mockReturnValue(Date.parse(`${day}T09:00:00+01:00`));

describe('festive trims', () => {
  afterEach(() => vi.restoreAllMocks());

  it('should dress every festive day and no other', () => {
    for (const day of ['2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03', '2027-01-04']) expect(trimsFor(day)).not.toBeNull();
    expect(trimsFor('2027-11-30')).toBeNull();
    expect(trimsFor('2027-01-05')).toBeNull();
  });

  it('should light the bulbs in step with the page', () => {
    expect(litBulbs(0, 20)).toBe(0);
    expect(litBulbs(.5, 20)).toBe(10);
    expect(litBulbs(1, 20)).toBe(20);
    expect(litBulbs(1.4, 20)).toBe(20); // overscroll
    expect(litBulbs(-.2, 20)).toBe(0);
  });

  it('should save the full firework for open space over New Year', () => {
    expect(sparkCount('fireworks', false)).toBeGreaterThan(sparkCount('fireworks', true));
    expect(sparkCount('notes', false)).toBe(0);
    expect(sparkCount('notes', true)).toBeGreaterThan(0);
  });

  it('should park the danfo clear of the WhatsApp button at every width', () => {
    for (const [road, bus] of [[224, 118], [294, 118], [672, 118], [1144, 186]]) {
      const x = parkingSpot(road, bus);
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x + bus).toBeLessThanOrEqual(road - 40); // the button reaches 16px into the road
    }
  });

  it('should turn the wheels once per tyre length', () => {
    expect(wheelDegrees(Math.PI * 20, 20)).toBeCloseTo(360);
    expect(wheelDegrees(100, 0)).toBe(0);
  });

  it('should swap the Santa hat for a party hat, then take it off for work', () => {
    const hatOn = (day: string) => {
      on(day);
      TestBed.resetTestingModule();
      const fixture = TestBed.createComponent(SeasonHatComponent);
      fixture.detectChanges();
      return (fixture.nativeElement as HTMLElement).querySelector('img')?.getAttribute('src') ?? null;
    };
    expect(hatOn('2026-12-30')).toContain('hat-santa');
    expect(hatOn('2026-12-31')).toContain('hat-party');
    expect(hatOn('2027-01-04')).toBeNull();
  });

  it('should ask for the horn when the danfo is pressed', () => {
    on('2026-12-30');
    const season = TestBed.inject(SeasonService), fixture = TestBed.createComponent(SeasonRoadComponent);
    fixture.detectChanges();
    const bus = (fixture.nativeElement as HTMLElement).querySelector('.bus') as HTMLButtonElement;
    expect(bus.getAttribute('aria-label')).toContain('Last bus to 2027!');
    bus.click();
    expect(season.horns()).toBe(1);
    fixture.destroy();
  });

  it('should put the coming year on the card in the window of the bus', () => {
    for (const [day, card] of [['2026-12-30', undefined], ['2027-12-30', '2028'], ['2028-01-04', undefined]] as const) { // the picture says 2027, and the office bus has no card
      on(day);
      TestBed.resetTestingModule();
      const fixture = TestBed.createComponent(SeasonRoadComponent);
      fixture.detectChanges();
      expect((fixture.nativeElement as HTMLElement).querySelector('.card')?.textContent, day).toBe(card);
      fixture.destroy();
    }
  });

  it('should send the office danfo on 4 January', () => {
    on('2027-01-04');
    const fixture = TestBed.createComponent(SeasonRoadComponent);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('.bus img')?.getAttribute('src')).toContain('danfo-office');
    fixture.destroy();
  });

  it('should come and go without leaving listeners behind', () => {
    on('2027-01-01');
    const added = vi.spyOn(window, 'addEventListener'), removed = vi.spyOn(window, 'removeEventListener');
    for (const type of [SeasonLightsComponent, SeasonSparksComponent]) {
      const fixture = TestBed.createComponent<unknown>(type);
      fixture.detectChanges();
      fixture.destroy();
    }
    const names = (spy: { mock: { calls: unknown[][] } }) => spy.mock.calls.map(c => c[0]).filter(n => n === 'scroll' || n === 'click').sort();
    expect(names(removed)).toEqual(names(added));
  });
});

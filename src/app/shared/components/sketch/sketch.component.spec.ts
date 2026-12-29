import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SketchComponent } from './sketch.component';

describe('SketchComponent', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('should show the finished drawing where nothing can say it is on screen', () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    const fixture = TestBed.createComponent(SketchComponent);
    fixture.componentRef.setInput('name', 'fuel');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.page').classList).toContain('in-view');
  });

  it('should take the page away when its drawing cannot be loaded', () => {
    const fixture = TestBed.createComponent(SketchComponent);
    fixture.componentRef.setInput('name', 'nothing');
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.scene').dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.page')).toBeNull();
  });
});

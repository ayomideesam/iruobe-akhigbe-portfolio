import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ChannelCardComponent } from './channel-card.component';

@Component({ standalone: true, imports: [ChannelCardComponent], template: `<app-channel-card><a class="link" href="#yt">YouTube</a></app-channel-card>` })
class HostComponent {}

const pointer = (type: string, by: string, more: MouseEventInit = {}) => Object.assign(new MouseEvent(type, { cancelable: true, ...more }), { pointerType: by });

describe('ChannelCardComponent', () => {
  let link: HTMLElement, host: HTMLElement, card: HTMLElement, detect: () => void;
  beforeEach(() => {
    vi.useFakeTimers();
    // jsdom has no popovers
    Object.assign(HTMLElement.prototype, { showPopover: vi.fn(), hidePopover: vi.fn() });
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    detect = () => fixture.detectChanges();
    host = fixture.nativeElement.querySelector('app-channel-card');
    link = host.querySelector('.link')!;
    card = host.querySelector('.card')!;
  });
  afterEach(() => { vi.useRealTimers(); delete (HTMLElement.prototype as Partial<HTMLElement>).showPopover; delete (HTMLElement.prototype as Partial<HTMLElement>).hidePopover; });

  it('should show the channel to a mouse that rests on the link, and not to one that only passes', () => {
    host.dispatchEvent(pointer('pointerenter', 'mouse'));
    host.dispatchEvent(pointer('pointerleave', 'mouse'));
    vi.advanceTimersByTime(1000); detect();
    expect(card.showPopover).not.toHaveBeenCalled();
    host.dispatchEvent(pointer('pointerenter', 'mouse'));
    vi.advanceTimersByTime(200); detect();
    expect(card.showPopover).toHaveBeenCalledOnce();
    expect(card.querySelector<HTMLAnchorElement>('.sub')?.href).toBe('https://www.youtube.com/@AyomideIruobe?sub_confirmation=1');
  });

  it('should open as a sheet on the first tap instead of leaving the page', () => {
    link.dispatchEvent(pointer('pointerdown', 'touch', { bubbles: true }));
    const tap = new MouseEvent('click', { bubbles: true, cancelable: true });
    link.dispatchEvent(tap); detect();
    expect(tap.defaultPrevented).toBe(true);
    expect(card.classList).toContain('sheet');
  });

  it('should follow the link when it is pressed with a mouse or a keyboard', () => {
    for (const by of ['mouse', '']) {
      if (by) link.dispatchEvent(pointer('pointerdown', by, { bubbles: true }));
      const press = new MouseEvent('click', { bubbles: true, cancelable: true });
      link.dispatchEvent(press);
      expect(press.defaultPrevented).toBe(false);
    }
  });

  it('should close on Escape', () => {
    host.dispatchEvent(pointer('pointerenter', 'mouse'));
    vi.advanceTimersByTime(200); detect();
    link.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); detect();
    expect(card.hidePopover).toHaveBeenCalledOnce();
    expect(card.querySelector('.sub')).toBeNull();
  });
});

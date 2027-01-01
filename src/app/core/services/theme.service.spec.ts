import { TestBed } from '@angular/core/testing';
import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  const classes = () => document.documentElement.classList;
  const fresh = () => { TestBed.resetTestingModule(); return TestBed.inject(ThemeService); };

  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it('should start dark', () => {
    expect(fresh().isDarkTheme()).toBe(true);
    expect(classes().contains('thm-dark') && classes().contains('dark-theme')).toBe(true);
  });

  it('should keep the choice for the next visit, and dress the page for it', () => {
    fresh().toggleTheme();
    expect(fresh().isDarkTheme()).toBe(false);
    expect(classes().contains('thm-light')).toBe(true);
    expect(classes().contains('thm-dark') || classes().contains('dark-theme')).toBe(false);
  });

  it('should still work where storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked'); });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked'); });
    const theme = fresh();
    theme.toggleTheme();
    expect(theme.isDarkTheme()).toBe(false);
  });
});

import { TestBed } from '@angular/core/testing';
import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  const classes = () => document.documentElement.classList;
  const fresh = () => { TestBed.resetTestingModule(); return TestBed.inject(ThemeService); };

  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it('should start light, so the CV prints on white paper', () => {
    expect(fresh().isDarkTheme()).toBe(false);
    expect(classes().contains('thm-light')).toBe(true);
    expect(classes().contains('thm-dark') || classes().contains('dark-theme')).toBe(false);
  });

  // Until January 2027 every visit saved "dark", chosen or not, under this key.
  it('should not take a theme nobody chose for a choice', () => {
    localStorage.setItem('iru-v2-theme', 'dark');
    expect(fresh().isDarkTheme()).toBe(false);
    expect(localStorage.getItem('iru-theme')).toBeNull();
  });

  it('should keep a real choice for the next visit, and dress the page for it', () => {
    fresh().toggleTheme();
    expect(fresh().isDarkTheme()).toBe(true);
    expect(classes().contains('thm-dark') && classes().contains('dark-theme')).toBe(true);
    expect(classes().contains('thm-light')).toBe(false);
  });

  it('should still work where storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked'); });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked'); });
    const theme = fresh();
    theme.toggleTheme();
    expect(theme.isDarkTheme()).toBe(true);
  });
});

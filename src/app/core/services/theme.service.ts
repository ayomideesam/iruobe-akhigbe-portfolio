import { Injectable, signal } from '@angular/core';

/** A theme the visitor picked. The script at the top of index.html reads it too. */
const CHOICE_KEY = 'iru-theme';

/**
 * Light until the visitor switches, whatever their device prefers: the CVs take the page's theme, and a CV gets
 * printed. Only a switch is saved. (The old key, `iru-v2-theme`, held "dark" for everyone who had ever visited,
 * so it says nothing about what they want.)
 *
 * Sets `.thm-dark` (+ legacy `.dark-theme`) or `.thm-light` on <html>, so both the design tokens (--bg/--tx/--pr…)
 * and the legacy ones (--primary-color…) resolve on every page.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly dark = signal(choseDark());
  readonly isDarkTheme = this.dark.asReadonly();

  constructor() {
    this.dress();
  }

  toggleTheme(isDark = !this.dark()): void {
    this.dark.set(isDark);
    this.dress();
    try {
      localStorage.setItem(CHOICE_KEY, isDark ? 'dark' : 'light');
    } catch {
      /* storage unavailable: lasts for this visit */
    }
  }

  private dress(): void {
    const root = document.documentElement.classList, isDark = this.dark();
    root.toggle('thm-dark', isDark);
    root.toggle('thm-light', !isDark);
    root.toggle('dark-theme', isDark);
  }
}

function choseDark(): boolean {
  try { return localStorage.getItem(CHOICE_KEY) === 'dark'; } catch { return false; }
}

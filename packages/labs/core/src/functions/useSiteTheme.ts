import { useSyncExternalStore } from 'react';

const SYSTEM_DARK = '(prefers-color-scheme: dark)';

/**
 * Asks the system whether it prefers dark, where the browser can say; one that cannot is taken to
 * prefer dark, which is how the site is drawn by default.
 *
 * @returns Whether the system prefers dark.
 */
const prefersDark = (): boolean =>
  typeof window.matchMedia !== 'function' || window.matchMedia(SYSTEM_DARK).matches;

/**
 * Reads the theme the page shows right now: the one chosen on it, or the system's where none is.
 *
 * @returns Light or dark.
 */
const themeNow = (): 'light' | 'dark' => {
  const chosen = document.documentElement.getAttribute('data-theme');

  if (chosen === 'light' || chosen === 'dark') {
    return chosen;
  }

  return prefersDark() ? 'dark' : 'light';
};

/**
 * Tells a listener whenever the page's theme changes, whoever changed it.
 *
 * @param onChange - Told on each change.
 * @returns A way to stop listening.
 */
const followTheme = (onChange: () => void): (() => void) => {
  const observer = new MutationObserver(onChange);

  const system = typeof window.matchMedia === 'function' ? window.matchMedia(SYSTEM_DARK) : null;

  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  system?.addEventListener('change', onChange);

  return () => {
    observer.disconnect();
    system?.removeEventListener('change', onChange);
  };
};

/**
 * Which theme the site is showing, kept current as the toggle in the bar changes it, so anything
 * drawn differently in the two can follow. A page drawn on a server is drawn dark, and follows once it is on the page.
 *
 * @returns Light or dark.
 */
const useSiteTheme = (): 'light' | 'dark' =>
  useSyncExternalStore(followTheme, themeNow, () => 'dark');

export { useSiteTheme };

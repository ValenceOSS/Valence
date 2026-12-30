import { tvBrowserOf } from '@ValenceCore/functions/tvBrowserOf';

const LINUX = /\bLinux\b|\bX11\b/u;

const SAYS_ANDROID = /\bAndroid\b/u;

const SAMSUNG_INTERNET = /\bSamsungBrowser\//u;

/* oxlint-disable valence/no-hard-coded-strings -- what browsers answer when asked their platform, matched rather than shown */
const ANDROID = 'Android';

const ANY_BROWSER_ON_ANDROID = 'Linux armv81';
/* oxlint-enable valence/no-hard-coded-strings */

/**
 * Whether a browser that says it is on a Linux computer is on an Android device asking for the desktop
 * site. Samsung Internet is not made for Linux, so there it always is. Chromium and Firefox give
 * themselves away by the platform their pages read, "Linux armv81", which both answer on every Android
 * device and neither on a Linux computer, ARM ones included, or by a client hint that says Android.
 *
 * @param userAgent - What the browser says it is.
 * @param platforms - What its page reads as its platform, from the navigator and its client hints.
 * @returns Whether it is an Android device its user agent describes as a computer.
 */
const isAndroidAsAComputer = (userAgent: string, platforms: readonly string[] = []): boolean =>
  LINUX.test(userAgent) &&
  !SAYS_ANDROID.test(userAgent) &&
  tvBrowserOf(userAgent) === null &&
  (SAMSUNG_INTERNET.test(userAgent) ||
    platforms.includes(ANDROID) ||
    platforms.includes(ANY_BROWSER_ON_ANDROID));

export { isAndroidAsAComputer };

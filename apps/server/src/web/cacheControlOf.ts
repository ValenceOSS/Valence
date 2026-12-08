const HASHED = ['/assets/', '/tv/_expo/static/'];

const KEPT_FOR_GOOD = 'public, max-age=31536000, immutable';

const ASKED_AGAIN = 'no-cache';

const PAGE = 'text/html';

/**
 * How long a browser may keep a file of the web app or the television layout: a file whose name
 * carries a hash of what is in it for good, since a change gives it a new name, and a page every
 * time it is opened, so a newer version of Valence is picked up the moment it is installed rather
 * than once a browser's guess at how long to keep it runs out, even where it was sent in place of a
 * file missing from among the hashed ones. Anything else is left to the browser.
 *
 * @param asked - The address the file was asked for at.
 * @param type - What kind of file was sent.
 * @returns The Cache-Control to send, or null to send none.
 */
const cacheControlOf = (asked: string, type: string | null): string | null =>
  (type ?? '').startsWith(PAGE)
    ? ASKED_AGAIN
    : HASHED.some((folder) => asked.startsWith(folder))
      ? KEPT_FOR_GOOD
      : null;

export { cacheControlOf };

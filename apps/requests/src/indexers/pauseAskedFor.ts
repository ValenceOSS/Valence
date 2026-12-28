import type { Pause } from '@ValenceRequests/indexers/Pause';

const AN_HOUR = 60 * 60_000;

const A_DAY = 24 * AN_HOUR;

/**
 * How long to leave a site alone once it says it has been asked too much: as long as its
 * `Retry-After` says, in seconds or as a date, up to a day, or at least an hour where it says nothing
 * that can be read.
 *
 * @param retryAfter - The header, where there was one.
 * @param now - The time now, in milliseconds.
 * @returns The pause.
 */
const pauseAskedFor = (retryAfter: string | null, now: number): Pause => {
  const said = retryAfter?.trim() ?? '';
  const ms = /^\d+$/.test(said) ? Number(said) * 1000 : Date.parse(said) - now;

  return ms > 0 ? { ms: Math.min(ms, A_DAY), isExact: true } : { ms: AN_HOUR, isExact: false };
};

export { pauseAskedFor };

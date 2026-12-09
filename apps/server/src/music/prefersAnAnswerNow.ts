/**
 * Whether a caller asked to be answered at once rather than kept waiting while something slow is
 * found, as `Prefer: respond-async` says; it is then told to come back instead.
 *
 * @param headers - The request's headers.
 * @returns Whether it would rather hear "not yet" than wait.
 */
const prefersAnAnswerNow = (headers: Headers): boolean =>
  (headers.get('prefer') ?? '')
    .split(',')
    .some((preference) => preference.trim().toLowerCase() === 'respond-async');

export { prefersAnAnswerNow };

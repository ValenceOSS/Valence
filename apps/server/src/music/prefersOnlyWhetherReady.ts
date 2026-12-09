/**
 * Whether a caller asking after something slow to find only wants to know whether it is ready, as
 * `Prefer: return=minimal` says, because it fetches the thing itself in its own way once it is,
 * such as a phone's picture loader; it is then told so with no body, not sent the thing twice.
 *
 * @param headers - The request's headers.
 * @returns Whether to answer without the thing itself.
 */
const prefersOnlyWhetherReady = (headers: Headers): boolean =>
  (headers.get('prefer') ?? '')
    .split(',')
    .some((preference) => preference.trim().toLowerCase() === 'return=minimal');

export { prefersOnlyWhetherReady };

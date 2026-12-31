const SHARE = 4;

const LEAST_KBPS = 128;

/**
 * The most a converted soundtrack may take of a limit on the whole stream: a quarter, so the
 * picture keeps the rest, and never less than the 128 kb/s stereo needs.
 *
 * @param limitKbps - The most the stream may take, or null where there is no limit.
 * @returns The most its sound may take, in kb/s, or null where there is no limit.
 */
const soundShareOf = (limitKbps: number | null): number | null =>
  limitKbps === null ? null : Math.max(LEAST_KBPS, Math.floor(limitKbps / SHARE));

export { soundShareOf };

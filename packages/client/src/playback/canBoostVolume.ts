const WEBKIT = /\bAppleWebKit\//;

const CHROMIUM = /\b(?:Chrome|Chromium)\//;

/**
 * Whether this browser can boost a film past its own loudest, which no browser built on WebKit can,
 * since Safari hands Web Audio silence for a streamed film and a surround track's channels in the
 * codec's own order.
 *
 * @param userAgent - What the browser calls itself.
 * @returns Whether to offer the boost here.
 */
const canBoostVolume = (userAgent: string): boolean =>
  !WEBKIT.test(userAgent) || CHROMIUM.test(userAgent);

export { canBoostVolume };

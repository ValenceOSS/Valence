const WEBKIT = /\bAppleWebKit\//;

const CHROMIUM = /\b(?:Chrome|Chromium)\//;

/**
 * Whether this browser can boost a film past its own loudest, which needs a worklet that browsers
 * offer only to a secure page, and which no browser built on WebKit can do, since Safari hands Web
 * Audio silence for a streamed film and a surround track's channels in the codec's own order.
 *
 * @param userAgent - What the browser calls itself.
 * @param isSecureContext - Whether the page was served securely.
 * @returns Whether to offer the boost here.
 */
const canBoostVolume = (userAgent: string, isSecureContext: boolean): boolean =>
  isSecureContext && (!WEBKIT.test(userAgent) || CHROMIUM.test(userAgent));

export { canBoostVolume };

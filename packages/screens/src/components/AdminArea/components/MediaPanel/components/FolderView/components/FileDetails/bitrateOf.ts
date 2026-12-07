import { say } from '@ValenceI18n/say';

/**
 * Says how fast a stream's bits go, in kilobits below a megabit a second and in megabits above.
 *
 * @param kbps - Kilobits a second.
 * @returns Such as `640 kbps` or `18.4 Mbps`.
 */
const bitrateOf = (kbps: number): string =>
  kbps < 1000
    ? say('common.valueKbps', { value: kbps.toString() })
    : say('client.playback.describeRungCost.valueMbps', { value: (kbps / 1000).toFixed(1) });

export { bitrateOf };

/**
 * The colours of the glass ring a face is shown in, on the phone and the television alike: a
 * translucent band, and the fine bright edge around it.
 *
 * @param isDark - Whether it is drawn over a dark screen.
 * @returns The band's colour and its edge's.
 */
const glassOf = (isDark: boolean): { band: string; edge: string } =>
  isDark
    ? { band: 'rgba(255, 255, 255, 0.12)', edge: 'rgba(255, 255, 255, 0.32)' }
    : { band: 'rgba(255, 255, 255, 0.55)', edge: 'rgba(255, 255, 255, 0.9)' };

export { glassOf };

/**
 * Whether text on a colour should be dark rather than light to be read, by how bright the colour
 * looks to the eye.
 *
 * @param hex - The colour, as `#rrggbb`.
 * @returns Whether it is light.
 */
const isLight = (hex: string): boolean => {
  const [red = 0, green = 0, blue = 0] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));

  return (red * 299 + green * 587 + blue * 114) / 1000 > 150;
};

/**
 * The declarations that make a colour the accent: the colour itself, a darker one for pointing at
 * it, and whichever of dark or light text reads on it.
 *
 * @param hex - The colour, as `#rrggbb`.
 * @returns The declarations, to go inside a rule.
 */
const accentStyleOf = (hex: string): string =>
  // oxlint-disable-next-line valence/no-hard-coded-strings -- a stylesheet, not words anybody reads
  `--color-accent:${hex};--color-accent-hover:color-mix(in oklab, ${hex} 85%, black);--color-accent-contrast:${isLight(hex) ? '#0e0e0e' : '#ffffff'}`;

export { accentStyleOf };

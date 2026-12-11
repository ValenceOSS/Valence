/**
 * Fills in the size and format of an Apple Music picture's address, which its pages give as a
 * pattern with the width, height and format left open.
 *
 * @param pattern - The address, with `{w}`, `{h}` and `{f}` in it.
 * @param size - How wide and high to ask for it.
 * @returns The address of a square picture that size.
 */
const appleImageAt = (pattern: string, size: number): string =>
  pattern.replace('{w}', size.toString()).replace('{h}', size.toString()).replace('{f}', 'jpg');

export { appleImageAt };

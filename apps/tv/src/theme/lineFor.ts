const LINE_TO_TEXT = 1.35;

/**
 * The height of a line of text at a size, tall enough that the typeface's descenders are not cut
 * off at the foot of the line.
 *
 * @param size - The text's size, in points.
 * @returns The line's height, in whole points.
 */
const lineFor = (size: number): number => Math.round(size * LINE_TO_TEXT);

export { lineFor };

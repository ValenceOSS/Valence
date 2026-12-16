const LIT = 1.15;

/**
 * How large one tile's face stands: larger where the light is, its own size everywhere else.
 *
 * @param position - The tile, counted from nought.
 * @param lit - The tile the light is on: the one pointed at or moved to, or else the one in force,
 *   or nothing.
 * @returns The scale to draw the face at.
 */
const tileScale = (position: number, lit: number | null): number => (position === lit ? LIT : 1);

export { tileScale };

/**
 * Reads a yes-or-no a database handed back, whether as a boolean, a number or text.
 *
 * @param value - What the database returned.
 * @returns Whether it means yes.
 */
const readTruth = (value: boolean | number | string | null): boolean =>
  value === true || value === 1 || value === "1" || value === "t" || value === "true";

export { readTruth };

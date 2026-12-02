const JOINERS = /\s*(?:&|,|\+|\s(?:x|and|with|feat\.?|ft\.?|featuring)\s)\s*/i;

/**
 * Splits an artist credit into the names it joins, such as "One & Another" or "One x Another" into
 * "One" and "Another". A credit naming one artist comes back as that one name.
 *
 * @param credit - The artist credit.
 * @returns Each name the credit joins, in order.
 */
const partsOfCredit = (credit: string): string[] =>
  credit
    .split(JOINERS)
    .map((part) => part.trim())
    .filter((part) => part !== '');

export { partsOfCredit };

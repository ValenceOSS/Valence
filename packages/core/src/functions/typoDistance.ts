/**
 * How many slips of the keyboard turn one word into another — a letter added, dropped, changed, or
 * two neighbours swapped — giving up once it is plainly more than a typo.
 *
 * @param typed - The word as typed.
 * @param meant - The word it is compared with.
 * @param most - The most slips worth counting.
 * @returns The slips, or `most + 1` where there are more than that.
 */
const typoDistance = (typed: string, meant: string, most: number): number => {
  if (Math.abs(typed.length - meant.length) > most) {
    return most + 1;
  }

  let twoBack: number[] = [];
  let previous = Array.from({ length: meant.length + 1 }, (_, at) => at);

  for (let row = 1; row <= typed.length; row += 1) {
    const current = [row];
    let rowBest = row;

    for (let column = 1; column <= meant.length; column += 1) {
      const isSame = typed[row - 1] === meant[column - 1];
      let cost = Math.min(
        (previous[column] ?? 0) + 1,
        (current[column - 1] ?? 0) + 1,
        (previous[column - 1] ?? 0) + (isSame ? 0 : 1),
      );

      if (
        row > 1 &&
        column > 1 &&
        typed[row - 1] === meant[column - 2] &&
        typed[row - 2] === meant[column - 1]
      ) {
        cost = Math.min(cost, (twoBack[column - 2] ?? 0) + 1);
      }

      current.push(cost);
      rowBest = Math.min(rowBest, cost);
    }

    if (rowBest > most) {
      return most + 1;
    }

    twoBack = previous;
    previous = current;
  }

  return Math.min(previous[meant.length] ?? most + 1, most + 1);
};

export { typoDistance };

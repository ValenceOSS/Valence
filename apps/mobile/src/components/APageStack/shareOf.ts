/**
 * Where a share of the way a finger has moved lands, kept between none of it and all of it.
 *
 * @param moved - How far it moved.
 * @param across - How far all the way is.
 * @returns The share, from nought to one.
 */
const shareOf = (moved: number, across: number): number => {
  'worklet';

  return across === 0 ? 0 : Math.min(Math.max(moved / across, 0), 1);
};

export { shareOf };

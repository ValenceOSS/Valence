const HEADROOM = 0.14;

const FLOOR = 0.96;

/**
 * Where a line of readings stands at a point across its width, as a share of the height from the
 * top, so a line drawn in any size of box and the squares filled beneath it agree.
 *
 * @param points - The readings, oldest first.
 * @param max - The reading that reaches the top of the room it has.
 * @param across - How far across, from 0 at the left to 1 at the right.
 */
const heightAlong = (points: readonly number[], max: number, across: number): number => {
  const last = points.length - 1;

  if (last < 0) {
    return FLOOR;
  }

  const at = Math.min(Math.max(across, 0), 1) * last;
  const before = Math.floor(at);
  const from = points[before] ?? 0;
  const to = points[Math.min(before + 1, last)] ?? from;
  const value = from + (to - from) * (at - before);
  const share = max <= 0 ? 0 : Math.min(Math.max(value / max, 0), 1);

  return FLOOR - (FLOOR - HEADROOM) * share;
};

export { heightAlong };

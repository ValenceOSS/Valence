const SPREAD_PX = 7;

const STEP_PX = 2;

const CORNER_PX = 2;

/** The clip path of a segment that bulges around the pointer like liquid. */
const liquidOutline = (
  width: number,
  height: number,
  thickness: number,
  rise: number,
  at: number,
): string => {
  const middle = height / 2;
  const half = (x: number) =>
    thickness / 2 + rise * Math.exp(-((x - at) ** 2) / (2 * SPREAD_PX * SPREAD_PX));
  const corner = Math.min(CORNER_PX, thickness / 2, width / 2);
  const along: number[] = [];

  for (let x = corner; x < width - corner; x += STEP_PX) {
    along.push(x);
  }

  along.push(width - corner);

  const top = (x: number) => (middle - half(x)).toFixed(2);
  const bottom = (x: number) => (middle + half(x)).toFixed(2);
  const end = width.toFixed(2);
  const upper = along.map((x) => `L ${x.toFixed(2)} ${top(x)}`).join(' ');
  const lower = [...along]
    .reverse()
    .map((x) => `L ${x.toFixed(2)} ${bottom(x)}`)
    .join(' ');

  return `path('M 0 ${(middle - half(0) + corner).toFixed(2)} Q 0 ${top(0)} ${corner.toFixed(2)} ${top(corner)} ${upper} Q ${end} ${top(width)} ${end} ${(middle - half(width) + corner).toFixed(2)} L ${end} ${(middle + half(width) - corner).toFixed(2)} Q ${end} ${bottom(width)} ${(width - corner).toFixed(2)} ${bottom(width - corner)} ${lower} Q 0 ${bottom(0)} 0 ${(middle + half(0) - corner).toFixed(2)} Z')`;
};

export { liquidOutline };

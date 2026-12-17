type Point = { x: number; y: number };

/** Splits a series into the runs of readings it has, so a gap where nothing was measured breaks the line rather than bridging it. */
const runsOf = (points: readonly (Point | null)[]): Point[][] => {
  const runs: Point[][] = [];
  let run: Point[] = [];
  for (const point of points) {
    if (point === null) {
      if (run.length > 0) runs.push(run);
      run = [];
    } else run.push(point);
  }
  if (run.length > 0) runs.push(run);
  return runs;
};

/** The slopes a monotone cubic takes through each point, so the curve passes every reading without overshooting the ones on either side, worked out as d3's monotoneX curve does. */
const slopesOf = (run: readonly Point[]): number[] => {
  const inner = run.map((point, i) => {
    const before = run[i - 1];
    const after = run[i + 1];
    if (before === undefined || after === undefined) return 0;
    const h0 = point.x - before.x;
    const h1 = after.x - point.x;
    const s0 = (point.y - before.y) / (h0 || 1e-9);
    const s1 = (after.y - point.y) / (h1 || 1e-9);
    const p = (s0 * h1 + s1 * h0) / (h0 + h1 || 1e-9);
    return (
      (Math.sign(s0) + Math.sign(s1)) * Math.min(Math.abs(s0), Math.abs(s1), 0.5 * Math.abs(p)) || 0
    );
  });
  const end = (a: Point, b: Point, next: number) => {
    const h = b.x - a.x;
    return h === 0 ? next : ((3 * (b.y - a.y)) / h - next) / 2;
  };
  const last = run.length - 1;
  if (last >= 1) {
    inner[0] = end(run[0]!, run[1]!, inner[1] ?? 0);
    inner[last] = end(run[last - 1]!, run[last]!, inner[last - 1] ?? 0);
  }
  if (last === 1) {
    const flat = (run[1]!.y - run[0]!.y) / (run[1]!.x - run[0]!.x || 1e-9);
    inner[0] = flat;
    inner[1] = flat;
  }
  return inner;
};

/** Draws a run as a smooth path through every point, monotone between them as recharts' and d3's monotone curves are. */
const curveThrough = (run: readonly Point[]): string => {
  const first = run[0];
  if (first === undefined) return '';
  if (run.length === 1) return `M${first.x},${first.y}`;
  const slopes = slopesOf(run);
  let d = `M${first.x},${first.y}`;
  for (let i = 1; i < run.length; i += 1) {
    const a = run[i - 1]!;
    const b = run[i]!;
    const third = (b.x - a.x) / 3;
    d += `C${a.x + third},${a.y + third * slopes[i - 1]!} ${b.x - third},${b.y - third * slopes[i]!} ${b.x},${b.y}`;
  }
  return d;
};

/** The smooth line through a series, broken where readings are missing. */
const monotoneLine = (points: readonly (Point | null)[]): string =>
  runsOf(points).map(curveThrough).join('');

/** The smooth line through a series closed down to a baseline beneath it, for the soft fill under a line. */
const monotoneArea = (points: readonly (Point | null)[], base: number): string =>
  runsOf(points)
    .map((run) => `${curveThrough(run)}L${run[run.length - 1]!.x},${base}L${run[0]!.x},${base}Z`)
    .join('');

export { monotoneArea, monotoneLine };
export type { Point };

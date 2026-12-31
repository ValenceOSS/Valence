import type { Point } from "@ValenceLabs/graphs/components/Chart/Chart.types";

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

export { slopesOf };

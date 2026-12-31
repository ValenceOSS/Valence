import { slopesOf } from "@ValenceLabs/graphs/components/Chart/slopesOf";
import type { Point } from "@ValenceLabs/graphs/components/Chart/Chart.types";

/** Draws a run as a smooth path through every point, monotone between them as recharts' and d3's monotone curves are. */
const curveThrough = (run: readonly Point[]): string => {
  const first = run[0];
  if (first === undefined) return "";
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

export { curveThrough };

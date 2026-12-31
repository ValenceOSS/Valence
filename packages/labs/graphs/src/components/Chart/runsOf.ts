import type { Point } from "@ValenceLabs/graphs/components/Chart/Chart.types";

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

export { runsOf };

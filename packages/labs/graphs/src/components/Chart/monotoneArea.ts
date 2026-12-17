import { runsOf } from './runsOf';
import { curveThrough } from './curveThrough';
import type { Point } from './Chart.types';

/** The smooth line through a series closed down to a baseline beneath it, for the soft fill under a line. */
const monotoneArea = (points: readonly (Point | null)[], base: number): string =>
  runsOf(points)
    .map((run) => `${curveThrough(run)}L${run[run.length - 1]!.x},${base}L${run[0]!.x},${base}Z`)
    .join('');

export { monotoneArea };

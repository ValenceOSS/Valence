import { runsOf } from './runsOf';
import { curveThrough } from './curveThrough';
import type { Point } from './Chart.types';

/** The smooth line through a series, broken where readings are missing. */
const monotoneLine = (points: readonly (Point | null)[]): string =>
  runsOf(points).map(curveThrough).join('');

export { monotoneLine };

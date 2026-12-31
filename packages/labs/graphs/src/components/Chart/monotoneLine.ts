import { runsOf } from "@ValenceLabs/graphs/components/Chart/runsOf";
import { curveThrough } from "@ValenceLabs/graphs/components/Chart/curveThrough";
import type { Point } from "@ValenceLabs/graphs/components/Chart/Chart.types";

/** The smooth line through a series, broken where readings are missing. */
const monotoneLine = (points: readonly (Point | null)[]): string =>
  runsOf(points).map(curveThrough).join("");

export { monotoneLine };

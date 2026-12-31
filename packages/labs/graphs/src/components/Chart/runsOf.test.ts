import { describe, expect, it } from "vitest";
import { runsOf } from "@ValenceLabs/graphs/components/Chart/runsOf";

describe("runsOf", () => {
  it("breaks a series where readings are missing", () => {
    const a = { x: 0, y: 1 };
    const b = { x: 1, y: 2 };
    const c = { x: 3, y: 4 };
    expect(runsOf([null, a, b, null, null, c])).toEqual([[a, b], [c]]);
  });

  it("gives no runs for no readings", () => {
    expect(runsOf([null, null])).toEqual([]);
  });
});

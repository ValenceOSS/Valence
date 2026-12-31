import { describe, expect, it } from "vitest";
import { restAfter } from "@ValenceRequests/indexers/restAfter";

const MINUTE = 60_000;

describe("restAfter", () => {
  it("rests an indexer only after several plain failures in a row", () => {
    expect(restAfter(4, null, 5)).toBeNull();
    expect(restAfter(5, null, 5)).toBe(5 * MINUTE);
    expect(restAfter(6, null, 5)).toBe(15 * MINUTE);
  });

  it("rests at once for a failure with a pause, and longer each time after", () => {
    const pause = { ms: MINUTE, isExact: false };

    expect([1, 2, 3, 4].map((failures) => restAfter(failures, pause, 5))).toEqual([
      MINUTE,
      5 * MINUTE,
      15 * MINUTE,
      30 * MINUTE,
    ]);
  });

  it("never rests for less than the pause", () => {
    expect(restAfter(2, { ms: 60 * MINUTE, isExact: false }, 5)).toBe(60 * MINUTE);
  });

  it("rests for exactly as long as the site asked", () => {
    expect(restAfter(8, { ms: 90_000, isExact: true }, 5)).toBe(90_000);
  });
});

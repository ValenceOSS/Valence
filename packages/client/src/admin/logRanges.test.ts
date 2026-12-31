import { describe, expect, it } from "vitest";
import { logRangeStart } from "@ValenceClient/admin/logRanges";

describe("logRangeStart", () => {
  it("starts a range that far before now", () => {
    expect(logRangeStart("1h", 10_000_000)).toBe(10_000_000 - 3_600_000);
    expect(logRangeStart("7d", 10_000_000_000)).toBe(10_000_000_000 - 7 * 86_400_000);
  });

  it("gives everything kept no start at all", () => {
    expect(logRangeStart("all", 10_000_000)).toBeNull();
  });
});

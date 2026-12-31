import { describe, expect, it } from "vitest";
import { sameDay } from "@ValenceLabs/core/components/Calendar/sameDay";

describe("sameDay", () => {
  it("matches two times on one day", () => {
    expect(sameDay(new Date(2026, 4, 3, 1), new Date(2026, 4, 3, 23))).toBe(true);
  });

  it("tells different days apart", () => {
    expect(sameDay(new Date(2026, 4, 3), new Date(2026, 4, 4))).toBe(false);
  });

  it("is false when either date is missing", () => {
    expect(sameDay(null, new Date())).toBe(false);
    expect(sameDay(new Date(), undefined)).toBe(false);
  });
});

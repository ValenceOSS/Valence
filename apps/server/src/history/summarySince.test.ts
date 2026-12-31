import { describe, expect, it } from "vitest";
import { summarySince } from "@ValenceServer/history/summarySince";

const NOW = new Date("2026-12-14T12:00:00.000Z");

describe("summarySince", () => {
  it("starts a week, a month or a year back", () => {
    expect(summarySince("week", NOW)?.toISOString()).toBe("2026-12-07T12:00:00.000Z");
    expect(summarySince("month", NOW)?.toISOString()).toBe("2026-11-14T12:00:00.000Z");
    expect(summarySince("year", NOW)?.toISOString()).toBe("2025-12-14T12:00:00.000Z");
  });

  it("starts nowhere for all time", () => {
    expect(summarySince("all", NOW)).toBeNull();
  });
});

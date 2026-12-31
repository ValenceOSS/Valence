import { describe, expect, it } from "vitest";
import { xtreamClockOf } from "@ValenceServer/live/xtreamClockOf";

describe("xtreamClockOf", () => {
  it("writes a moment in the provider’s time zone, as its catch-up addresses take it", () => {
    expect(xtreamClockOf(new Date("2026-07-04T09:05:00Z"), "Europe/London")).toBe(
      "2026-07-04:10-05",
    );
    expect(xtreamClockOf(new Date("2026-12-04T09:05:00Z"), "Europe/London")).toBe(
      "2026-12-04:09-05",
    );
    expect(xtreamClockOf(new Date("2026-12-04T03:00:00Z"), "America/New_York")).toBe(
      "2026-12-03:22-00",
    );
  });

  it("reads a time zone it does not know as UTC", () => {
    expect(xtreamClockOf(new Date("2026-12-04T09:05:00Z"), "Nowhere/Special")).toBe(
      "2026-12-04:09-05",
    );
  });
});

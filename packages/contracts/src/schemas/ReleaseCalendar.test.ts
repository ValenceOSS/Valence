import { describe, expect, it } from "vitest";
import { ReleaseCalendarQuerySchema } from "@ValenceContracts/schemas/ReleaseCalendar";

describe("ReleaseCalendarQuerySchema", () => {
  it("asks for the viewer’s own requests unless everybody’s are asked for", () => {
    expect(ReleaseCalendarQuerySchema.parse({ from: "2026-10-01", to: "2026-10-31" }).who).toBe(
      "mine",
    );
  });

  it("refuses days that run backwards", () => {
    expect(
      ReleaseCalendarQuerySchema.safeParse({ from: "2026-10-31", to: "2026-10-01" }).success,
    ).toBe(false);
  });

  it("refuses more days than the calendar ever shows at once", () => {
    expect(
      ReleaseCalendarQuerySchema.safeParse({ from: "2026-01-01", to: "2026-12-31" }).success,
    ).toBe(false);
    expect(
      ReleaseCalendarQuerySchema.safeParse({ from: "2026-10-01", to: "2027-01-28" }).success,
    ).toBe(true);
  });
});

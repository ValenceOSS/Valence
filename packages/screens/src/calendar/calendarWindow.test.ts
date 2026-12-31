import { describe, expect, it } from "vitest";
import { LONGEST_CALENDAR_DAYS } from "@ValenceContracts/schemas/ReleaseCalendar";
import { calendarWindow } from "@ValenceScreens/calendar/calendarWindow";

describe("calendarWindow", () => {
  it("spans four weeks back and on as far as the calendar reads, across a year’s end", () => {
    expect(calendarWindow("2026-12-22")).toEqual({ from: "2026-11-24", until: "2027-03-24" });
  });

  it("never asks for more days than the calendar reads at once", () => {
    const { from, until } = calendarWindow("2026-10-05");
    const days = (Date.parse(until) - Date.parse(from)) / 86_400_000;

    expect(days).toBe(LONGEST_CALENDAR_DAYS);
  });
});

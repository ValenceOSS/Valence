import { describe, expect, it } from "vitest";
import { describeCalendarState } from "@ValenceClient/calendar/describeCalendarState";

describe("describeCalendarState", () => {
  it("draws each state the way the rest of the app does", () => {
    expect(describeCalendarState("available")).toMatchObject({
      label: "In the library",
      tone: "success",
    });
    expect(describeCalendarState("downloading")).toMatchObject({
      label: "Downloading",
      tone: "busy",
    });
    expect(describeCalendarState("wanted")).toMatchObject({ label: "Missing", tone: "warning" });
    expect(describeCalendarState("notOutYet")).toMatchObject({
      label: "Not out yet",
      tone: "quiet",
    });
    expect(describeCalendarState("notHeld")).toMatchObject({
      label: "Not in any library",
      tone: "quiet",
    });
  });
});

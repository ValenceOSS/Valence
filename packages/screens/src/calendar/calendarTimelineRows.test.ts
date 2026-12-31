import { describe, expect, it } from "vitest";
import { aCalendarEntry } from "@ValenceClient/testing/aCalendarEntry";
import { calendarTimelineRows } from "@ValenceScreens/calendar/calendarTimelineRows";

const FIFTH = aCalendarEntry({ id: "e5", date: "2026-10-01", state: "available" });

const SIXTH = aCalendarEntry({
  id: "e6",
  date: "2026-10-08",
  episode: { seasonNumber: 2, episodeNumber: 6, title: "Sixth", stillUrl: null },
  state: "wanted",
});

describe("calendarTimelineRows", () => {
  it("makes one row of a show, its releases in order, standing where its latest out one does", () => {
    const [shown] = calendarTimelineRows([SIXTH, FIFTH], "2026-10-05");

    expect(shown?.row.title).toBe("A Show");
    expect(shown?.row.releases.map((release) => release.id)).toEqual(["e5", "e6"]);
    expect(shown?.row.state).toEqual({ label: "In the library", tone: "success" });
    expect(shown?.opens).toBe(SIXTH);
  });

  it("stands where its next release does while none is out yet", () => {
    const [shown] = calendarTimelineRows([SIXTH], "2026-09-01");

    expect(shown?.row.state).toEqual({ label: "Missing", tone: "warning" });
  });

  it("passes over a release out today that is not out yet where it stands", () => {
    const today = aCalendarEntry({ id: "e7", date: "2026-10-08", state: "notOutYet" });
    const [shown] = calendarTimelineRows([FIFTH, today], "2026-10-08");

    expect(shown?.row.state).toEqual({ label: "In the library", tone: "success" });
  });

  it("stands where its last release does once all of them are out", () => {
    const [shown] = calendarTimelineRows([FIFTH, SIXTH], "2026-12-01");

    expect(shown?.opens).toBe(SIXTH);
    expect(shown?.row.state).toEqual({ label: "Missing", tone: "warning" });
  });

  it("names each release the way the calendar does", () => {
    const [shown] = calendarTimelineRows([FIFTH], "2026-10-05");

    expect(shown?.row.releases[0]?.label).toMatch(/2.*5/);
  });

  it("gives no rows where nothing comes out", () => {
    expect(calendarTimelineRows([], "2026-10-05")).toEqual([]);
  });
});

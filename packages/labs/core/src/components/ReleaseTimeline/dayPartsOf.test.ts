import { afterEach, describe, expect, it, vi } from "vitest";
import { dayPartsOf } from "@ValenceLabs/core/components/ReleaseTimeline/dayPartsOf";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("dayPartsOf", () => {
  it("writes each day in the parts a ruler shows", () => {
    expect(dayPartsOf(["2026-12-22"], "en-GB")).toEqual([
      {
        weekday: "T",
        number: "22",
        month: "December",
        whole: "Tuesday 22 December",
        isWeekend: false,
        isMonday: false,
      },
    ]);
  });

  it("names the year with January, where a new one starts", () => {
    expect(dayPartsOf(["2027-01-04"], "en-GB")[0]?.month).toBe("January 2027");
  });

  it("knows a weekend and a Monday", () => {
    const [saturday, monday] = dayPartsOf(["2026-12-26", "2026-12-28"], "en-GB");
    expect(saturday?.isWeekend).toBe(true);
    expect(monday?.isMonday).toBe(true);
  });

  it("makes each format once however many days there are", () => {
    const made = vi.spyOn(Intl, "DateTimeFormat");
    dayPartsOf(["2026-12-20", "2026-12-21", "2026-12-22", "2026-12-23"], "en-GB");
    expect(made).toHaveBeenCalledTimes(5);
  });
});

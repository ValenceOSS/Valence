import { describe, expect, it } from "vitest";
import {
  MoreTimeSchema,
  MoreTimeWithPinSchema,
  ScreenTimeRulesSchema,
} from "@ValenceContracts/schemas/ScreenTime";

const rules = {
  weekdayMinutes: 90,
  weekendMinutes: 180,
  bedtime: { from: 19 * 60 + 30, until: 7 * 60 },
  counts: "everything",
  whenTimeIsUp: "finish",
} as const;

describe("ScreenTimeRulesSchema", () => {
  it("refuses a bedtime that starts and ends at once, or past the end of the day", () => {
    expect(
      ScreenTimeRulesSchema.safeParse({ ...rules, bedtime: { from: 600, until: 600 } }).success,
    ).toBe(false);
    expect(
      ScreenTimeRulesSchema.safeParse({ ...rules, bedtime: { from: 1440, until: 0 } }).success,
    ).toBe(false);
  });

  it("refuses a daily allowance under five minutes or over a whole day", () => {
    expect(ScreenTimeRulesSchema.safeParse({ ...rules, weekdayMinutes: 4 }).success).toBe(false);
    expect(ScreenTimeRulesSchema.safeParse({ ...rules, weekendMinutes: 1441 }).success).toBe(false);
  });
});

describe("MoreTimeSchema", () => {
  it("refuses less than five minutes or more than twelve hours", () => {
    expect([0, 4, 721].map((minutes) => MoreTimeSchema.safeParse({ minutes }).success)).toEqual([
      false,
      false,
      false,
    ]);
  });

  it("needs a PIN where it is asked for on the profile itself", () => {
    expect(MoreTimeWithPinSchema.safeParse({ minutes: 15 }).success).toBe(false);
    expect(MoreTimeWithPinSchema.safeParse({ minutes: 15, pin: "1234" }).success).toBe(true);
  });
});

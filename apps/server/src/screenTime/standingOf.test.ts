import { describe, expect, it } from "vitest";
import { standingOf } from "@ValenceServer/screenTime/standingOf";
import type { ScreenTimeDay, ScreenTimeRules } from "@ValenceContracts/schemas/ScreenTime";

const rules: ScreenTimeRules = {
  weekdayMinutes: 60,
  weekendMinutes: 120,
  bedtime: { from: 19 * 60 + 30, until: 7 * 60 },
  counts: "everything",
  whenTimeIsUp: "finish",
};

const used = (seconds: Partial<ScreenTimeDay> = {}): ScreenTimeDay => ({
  day: "2026-12-15",
  videoSeconds: 0,
  musicSeconds: 0,
  booksSeconds: 0,
  readingSeconds: 0,
  extraSeconds: 0,
  ...seconds,
});

const TUESDAY = 1;
const SATURDAY = 5;
const FOUR_PM = 16 * 60;

const at = (overrides: Partial<Parameters<typeof standingOf>[0]> = {}) =>
  standingOf({
    rules,
    used: used(),
    weekday: TUESDAY,
    minuteOfDay: FOUR_PM,
    secondOfMinute: 0,
    isFinishing: false,
    lateForSeconds: 0,
    ownerHasPin: true,
    ...overrides,
  });

describe("standingOf", () => {
  it("leaves a profile with no rules free, still saying what it used", () => {
    expect(at({ rules: null, used: used({ videoSeconds: 600 }) })).toEqual({
      state: "free",
      allowanceSeconds: null,
      usedSeconds: 600,
      leftSeconds: null,
      bedtime: null,
      secondsUntilChange: null,
      mayAskForMore: false,
    });
  });

  it("runs a weekday allowance down by everything played", () => {
    const standing = at({ used: used({ videoSeconds: 1200, musicSeconds: 600 }) });

    expect(standing.state).toBe("counting");
    expect(standing.allowanceSeconds).toBe(3600);
    expect(standing.leftSeconds).toBe(1800);
  });

  it("takes the weekend allowance on a Saturday", () => {
    expect(at({ weekday: SATURDAY }).allowanceSeconds).toBe(7200);
  });

  it("counts only video where the rules say so", () => {
    const standing = at({
      rules: { ...rules, counts: "video" },
      used: used({ videoSeconds: 600, musicSeconds: 3000, readingSeconds: 900 }),
    });

    expect(standing.usedSeconds).toBe(600);
    expect(standing.leftSeconds).toBe(3000);
  });

  it("adds time given on top to the allowance", () => {
    const standing = at({ used: used({ videoSeconds: 3600, extraSeconds: 900 }) });

    expect(standing.state).toBe("counting");
    expect(standing.leftSeconds).toBe(900);
  });

  it("says time is up once the allowance is spent, or that something is being let finish", () => {
    expect(at({ used: used({ videoSeconds: 4000 }) }).state).toBe("up");
    expect(at({ used: used({ videoSeconds: 4000 }), isFinishing: true }).state).toBe("finishing");
    expect(at({ used: used({ videoSeconds: 4000 }) }).leftSeconds).toBe(0);
  });

  it("is bedtime from the evening through midnight until the morning", () => {
    expect(at({ minuteOfDay: 19 * 60 + 30 }).state).toBe("bedtime");
    expect(at({ minuteOfDay: 23 * 60 }).state).toBe("bedtime");
    expect(at({ minuteOfDay: 6 * 60 + 59 }).state).toBe("bedtime");
    expect(at({ minuteOfDay: 7 * 60 }).state).toBe("counting");
  });

  it("keeps a bedtime that does not cross midnight to its own hours", () => {
    const afternoon = { ...rules, bedtime: { from: 13 * 60, until: 15 * 60 } };

    expect(at({ rules: afternoon, minuteOfDay: 14 * 60 }).state).toBe("bedtime");
    expect(at({ rules: afternoon, minuteOfDay: 15 * 60 }).state).toBe("counting");
  });

  it("puts bedtime off while time given at bedtime lasts", () => {
    const standing = at({ minuteOfDay: 20 * 60, lateForSeconds: 900 });

    expect(standing.state).toBe("counting");
    expect(standing.secondsUntilChange).toBe(900);
  });

  it("counts what is left only until bedtime, or until time given at bedtime runs out", () => {
    expect(at({ minuteOfDay: 19 * 60 }).leftSeconds).toBe(1800);
    expect(at({ minuteOfDay: 19 * 60 }).allowanceSeconds).toBe(3600);
    expect(at({ minuteOfDay: 20 * 60, lateForSeconds: 900 }).leftSeconds).toBe(900);
    expect(at({ minuteOfDay: 6 * 60 + 55, lateForSeconds: 900 }).leftSeconds).toBe(3600);
    expect(at({ minuteOfDay: 19 * 60, used: used({ videoSeconds: 3000 }) }).leftSeconds).toBe(600);
  });

  it("counts down to bedtime where the day has no allowance, to warn of its last minutes", () => {
    const bedtimeOnly = { ...rules, weekdayMinutes: null };
    const standing = at({ rules: bedtimeOnly });

    expect(standing.state).toBe("counting");
    expect(standing.allowanceSeconds).toBeNull();
    expect(standing.leftSeconds).toBe(3.5 * 3600);
    expect(at({ rules: bedtimeOnly, minuteOfDay: 19 * 60 + 25 }).leftSeconds).toBe(300);
  });

  it("is free all day where the day has neither an allowance nor a bedtime", () => {
    const standing = at({ rules: { ...rules, weekdayMinutes: null, bedtime: null } });

    expect(standing.state).toBe("free");
    expect(standing.leftSeconds).toBeNull();
  });

  it("says something is being let finish at bedtime, rather than shutting it out", () => {
    const standing = at({ minuteOfDay: 20 * 60, isFinishing: true });

    expect(standing.state).toBe("finishing");
    expect(standing.leftSeconds).toBe(0);
    expect(standing.secondsUntilChange).toBe(11 * 3600);
    expect(at({ minuteOfDay: 20 * 60 }).state).toBe("bedtime");
  });

  it("has nothing left at bedtime, whatever is left of the allowance", () => {
    expect(at({ minuteOfDay: 20 * 60 }).leftSeconds).toBe(0);
    expect(at({ minuteOfDay: 20 * 60 }).allowanceSeconds).toBe(3600);
  });

  it("puts the next bedtime off where time given before it lasts past its start", () => {
    const bedtimeOnly = { ...rules, weekdayMinutes: null };

    const late = at({ rules: bedtimeOnly, minuteOfDay: 19 * 60, lateForSeconds: 3600 });

    expect(late.leftSeconds).toBe(3600);
    expect(at({ rules: bedtimeOnly, minuteOfDay: 19 * 60 + 45, lateForSeconds: 900 }).state).toBe(
      "counting",
    );
  });

  it("turns time that is up into bedtime when bedtime comes", () => {
    const standing = at({ minuteOfDay: 19 * 60, used: used({ videoSeconds: 4000 }) });

    expect(standing.state).toBe("up");
    expect(standing.secondsUntilChange).toBe(1800);
  });

  it("says how long until the next change: bedtime, the end of the allowance, or midnight", () => {
    expect(at({ minuteOfDay: 19 * 60, used: used() }).secondsUntilChange).toBe(1800);
    expect(at({ used: used({ videoSeconds: 3000 }) }).secondsUntilChange).toBe(600);
    expect(at({ minuteOfDay: 22 * 60 }).secondsUntilChange).toBe(9 * 3600);
    expect(at({ minuteOfDay: 23 * 60 + 58, secondOfMinute: 54 }).secondsUntilChange).toBe(
      7 * 3600 + 66,
    );
    expect(
      at({ rules: { ...rules, bedtime: null }, used: used({ videoSeconds: 4000 }) })
        .secondsUntilChange,
    ).toBe(8 * 3600);
  });

  it("never asks to look again sooner than the clock next counts", () => {
    expect(at({ used: used({ videoSeconds: 3598 }) }).secondsUntilChange).toBe(5);
    expect(at({ used: used({ videoSeconds: 3590 }) }).secondsUntilChange).toBe(10);
  });

  it("offers more time only where the owner has a PIN to give it with", () => {
    expect(at({ ownerHasPin: false }).mayAskForMore).toBe(false);
    expect(at().mayAskForMore).toBe(true);
  });
});

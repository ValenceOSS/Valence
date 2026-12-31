import { describe, expect, it } from "vitest";
import type { ScreenTimeStanding } from "@ValenceContracts/schemas/ScreenTime";
import { readAgainAfterMs } from "@ValenceClient/screenTime/readAgainAfterMs";

const after = (secondsUntilChange: number | null): ScreenTimeStanding => ({
  state: "counting",
  allowanceSeconds: 3600,
  usedSeconds: 0,
  leftSeconds: 3600,
  bedtime: null,
  secondsUntilChange,
  mayAskForMore: false,
});

describe("readAgainAfterMs", () => {
  it("reads again once a minute while time runs down, or sooner where it next changes sooner", () => {
    expect(readAgainAfterMs(after(3600))).toBe(60_000);
    expect(readAgainAfterMs(after(20))).toBe(20_000);
    expect(readAgainAfterMs(after(1))).toBe(5_000);
  });

  it("does not read again on its own for a profile with no rules, or before it is known", () => {
    expect(readAgainAfterMs(after(null))).toBe(false);
    expect(readAgainAfterMs(undefined)).toBe(false);
  });
});

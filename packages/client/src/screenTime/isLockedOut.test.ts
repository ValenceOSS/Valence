import { describe, expect, it } from "vitest";
import type { ScreenTimeStanding } from "@ValenceContracts/schemas/ScreenTime";
import { isLockedOut } from "@ValenceClient/screenTime/isLockedOut";

const standing = (state: ScreenTimeStanding["state"]): ScreenTimeStanding => ({
  state,
  allowanceSeconds: 3600,
  usedSeconds: 3600,
  leftSeconds: 0,
  bedtime: null,
  secondsUntilChange: 60,
  mayAskForMore: true,
});

describe("isLockedOut", () => {
  it("keeps a profile out once its time is up or it is bedtime", () => {
    expect(isLockedOut(standing("up"))).toBe(true);
    expect(isLockedOut(standing("bedtime"))).toBe(true);
  });

  it("lets a profile in while its time runs, something is let finish, or it has no rules", () => {
    expect(isLockedOut(standing("counting"))).toBe(false);
    expect(isLockedOut(standing("finishing"))).toBe(false);
    expect(isLockedOut(standing("free"))).toBe(false);
  });

  it("lets a profile in where its standing is not known, as on a server without screen time", () => {
    expect(isLockedOut(null)).toBe(false);
    expect(isLockedOut(undefined)).toBe(false);
  });
});

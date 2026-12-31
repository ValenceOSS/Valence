import { describe, expect, it } from "vitest";
import { minutesLeft } from "@ValenceLabs/core/components/ProgrammeGuide/minutesLeft";

describe("minutesLeft", () => {
  it("counts what is left in whole minutes, rounding a part minute up", () => {
    expect(minutesLeft(0, 12 * 60_000)).toBe(12);
    expect(minutesLeft(0, 11.2 * 60_000)).toBe(12);
  });

  it("never says none while it is still on", () => {
    expect(minutesLeft(0, 5_000)).toBe(1);
    expect(minutesLeft(10, 0)).toBe(1);
  });
});

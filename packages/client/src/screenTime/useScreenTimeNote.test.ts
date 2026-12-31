import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook } from "@testing-library/react";
import { useScreenTime } from "@ValenceClient/screenTime/useScreenTime";
import type { ScreenTimeStanding } from "@ValenceContracts/schemas/ScreenTime";
import { useScreenTimeNote } from "@ValenceClient/screenTime/useScreenTimeNote";

vi.mock("@ValenceClient/screenTime/useScreenTime", () => ({ useScreenTime: vi.fn() }));

const screenTime = vi.mocked(useScreenTime);

const aStanding = (overrides: Partial<ScreenTimeStanding> = {}): ScreenTimeStanding => ({
  state: "counting",
  allowanceSeconds: 3600,
  usedSeconds: 1200,
  leftSeconds: 2400,
  bedtime: null,
  secondsUntilChange: 2400,
  mayAskForMore: true,
  ...overrides,
});

const standingAs = (standing: ScreenTimeStanding | null, minutesLeft: number | null) => {
  screenTime.mockReturnValue({
    standing,
    isSettling: false,
    isLockedOut: false,
    minutesLeft,
    isRunningLow: false,
  });
};

beforeEach(() => {
  screenTime.mockReset();
});

describe("useScreenTimeNote", () => {
  it("says how many minutes are left while they run down", () => {
    standingAs(aStanding(), 40);

    const { result } = renderHook(() => useScreenTimeNote());

    expect(result.current).toBe("40 min of screen time left");
  });

  it("says screen time is up after this while what is playing is let finish", () => {
    standingAs(aStanding({ state: "finishing", leftSeconds: 0 }), null);

    const { result } = renderHook(() => useScreenTimeNote());

    expect(result.current).toBe("Screen time is up after this");
  });

  it("says nothing for a profile whose time is not counted", () => {
    standingAs(aStanding({ state: "free", leftSeconds: null }), null);

    const { result } = renderHook(() => useScreenTimeNote());

    expect(result.current).toBeNull();
  });

  it("says nothing where the standing is not known", () => {
    standingAs(null, null);

    const { result } = renderHook(() => useScreenTimeNote());

    expect(result.current).toBeNull();
  });

  it("asks about whoever is watching", () => {
    standingAs(null, null);

    renderHook(() => useScreenTimeNote());

    expect(screenTime).toHaveBeenCalledWith(true);
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fetchProfileScreenTime } from "@ValenceClient/screenTime/fetchProfileScreenTime";

const fetchMock = vi.fn<(input: string, init?: RequestInit) => Promise<Response>>();

const SCREEN_TIME = {
  rules: {
    weekdayMinutes: 60,
    weekendMinutes: 120,
    bedtime: null,
    counts: "everything",
    whenTimeIsUp: "finish",
  },
  today: {
    state: "counting",
    allowanceSeconds: 3600,
    usedSeconds: 0,
    leftSeconds: 3600,
    bedtime: null,
    secondsUntilChange: 3600,
    mayAskForMore: true,
  },
  days: [],
  ownerHasPin: true,
};

beforeEach(() => {
  fetchMock.mockReset().mockResolvedValue(Response.json(SCREEN_TIME));
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchProfileScreenTime", () => {
  it("reads a profile’s screen time at the account’s own address", async () => {
    await expect(fetchProfileScreenTime("kid")).resolves.toEqual(SCREEN_TIME);
    expect(fetchMock).toHaveBeenCalledWith("/api/profiles/kid/screen-time", expect.anything());
  });

  it("reads it at the admin area’s address for somebody else’s account", async () => {
    await fetchProfileScreenTime("kid", "acct");

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/admin/accounts/acct/profiles/kid/screen-time",
      expect.anything(),
    );
  });
});

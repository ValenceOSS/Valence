import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fetchScreenTime } from "@ValenceClient/screenTime/fetchScreenTime";

const fetchMock = vi.fn<(input: string, init?: RequestInit) => Promise<Response>>();

const STANDING = {
  state: "counting",
  allowanceSeconds: 3600,
  usedSeconds: 600,
  leftSeconds: 3000,
  bedtime: { from: 1170, until: 420 },
  secondsUntilChange: 3000,
  mayAskForMore: true,
};

beforeEach(() => {
  fetchMock.mockReset().mockResolvedValue(Response.json(STANDING));
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchScreenTime", () => {
  it("reads where the watching profile stands with its screen time", async () => {
    await expect(fetchScreenTime()).resolves.toEqual(STANDING);
    expect(fetchMock).toHaveBeenCalledWith("/api/profiles/screen-time", expect.anything());
  });

  it("fails where the server does not keep screen time, so nothing is locked by mistake", async () => {
    fetchMock.mockResolvedValue(
      Response.json({ error: "No", code: "x", values: {} }, { status: 404 }),
    );

    await expect(fetchScreenTime()).rejects.toThrow();
  });
});

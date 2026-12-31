import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { askForMoreTime } from "@ValenceClient/screenTime/askForMoreTime";

const fetchMock = vi.fn<(input: string, init?: RequestInit) => Promise<Response>>();

beforeEach(() => {
  fetchMock.mockReset().mockResolvedValue(new Response(null, { status: 204 }));
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("askForMoreTime", () => {
  it("asks with the owner’s PIN, and says nothing once the time is given", async () => {
    await expect(askForMoreTime(30, "1234")).resolves.toBeNull();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/profiles/screen-time/more",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ minutes: 30, pin: "1234" }),
      }),
    );
  });

  it("says why where the PIN is wrong", async () => {
    fetchMock.mockResolvedValue(
      Response.json(
        { error: "That isn’t the right PIN.", code: "error.profiles.thatPinIsWrong", values: {} },
        { status: 401 },
      ),
    );

    await expect(askForMoreTime(15, "9999")).resolves.toBe("That isn’t the right PIN.");
  });

  it("says the server could not be reached where it could not", async () => {
    fetchMock.mockRejectedValue(new Error("offline"));

    await expect(askForMoreTime(15, "1234")).resolves.toEqual(expect.any(String));
  });
});

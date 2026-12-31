import { afterEach, describe, expect, it, vi } from "vitest";
import { clearSegmentMarker } from "@ValenceClient/admin/clearSegmentMarker";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("clearSegmentMarker", () => {
  it("goes back to what detection found, for the season where asked", async () => {
    const answer = {
      markers: [
        {
          kind: "intro",
          detected: { startSeconds: 30, endSeconds: 90, origin: "fingerprint" },
          manual: null,
          isTurnedOff: false,
        },
      ],
      files: 3,
    };
    const fetching = vi.fn((_url: string, _init?: RequestInit) =>
      Promise.resolve(Response.json(answer)),
    );

    vi.stubGlobal("fetch", fetching);

    await expect(clearSegmentMarker("file", "intro", true)).resolves.toEqual(answer);
    expect(fetching.mock.calls[0]?.[0]).toBe(
      "/api/media/file/segments/markers/intro?wholeSeason=true",
    );
    expect(fetching.mock.calls[0]?.[1]).toMatchObject({ method: "DELETE" });
  });

  it("says it could not be saved where the server gives no reason", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(new Response(null, { status: 500 }))),
    );

    await expect(clearSegmentMarker("file", "credits", false)).rejects.toThrow(
      "The marker could not be saved.",
    );
  });
});

import { afterEach, describe, expect, it, vi } from "vitest";
import { saveGuideOffset } from "@ValenceClient/live/saveGuideOffset";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("saveGuideOffset", () => {
  it("moves a channel’s guide and says how far it is moved now", async () => {
    const fetchMock = vi.fn(() => Promise.resolve(Response.json({ minutes: -120 })));

    vi.stubGlobal("fetch", fetchMock);

    await expect(saveGuideOffset("nick", "source", -120)).resolves.toBe(-120);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/live/channels/nick/guide-offset",
      expect.objectContaining({ method: "PUT", body: '{"scope":"source","minutes":-120}' }),
    );
  });

  it("answers nothing where it was turned down", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(new Response(null, { status: 403 }))),
    );

    await expect(saveGuideOffset("nick", "channel", 30)).resolves.toBeNull();
  });
});

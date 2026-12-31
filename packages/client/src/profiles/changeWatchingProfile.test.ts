import { afterEach, describe, expect, it, vi } from "vitest";
import { changeWatchingProfile } from "@ValenceClient/profiles/changeWatchingProfile";

const PROFILE = { id: "pat", name: "Pat", colour: "#e8503a" as const };

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("changeWatchingProfile", () => {
  it("sends the change with the name and colour the server asks for", async () => {
    const fetchMock = vi.fn(() => Promise.resolve(new Response(null, { status: 200 })));

    vi.stubGlobal("fetch", fetchMock);

    await expect(changeWatchingProfile(PROFILE, { skipsIntros: true })).resolves.toBe(true);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/profiles/pat",
      expect.objectContaining({
        method: "PATCH",
        body: '{"skipsIntros":true,"name":"Pat","colour":"#e8503a"}',
      }),
    );
  });

  it("says so where the server turned it down or could not be reached", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(new Response(null, { status: 400 }))),
    );

    await expect(changeWatchingProfile(PROFILE, { skipsIntros: true })).resolves.toBe(false);

    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new Error("offline"))),
    );

    await expect(changeWatchingProfile(PROFILE, { skipsIntros: true })).resolves.toBe(false);
  });
});

import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchSeerrLink } from "@ValenceClient/requests/fetchSeerrLink";

const LINK = {
  isEnabled: true,
  apiKey: "0123456789abcdef0123456789abcdef",
  accountId: "a1",
  isRequestingOn: true,
  radarrPath: "/arr/radarr",
  sonarrPath: "/arr/sonarr",
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchSeerrLink", () => {
  it("reads the link", async () => {
    const fetching = vi.fn().mockResolvedValue(new Response(JSON.stringify(LINK)));

    vi.stubGlobal("fetch", fetching);

    await expect(fetchSeerrLink()).resolves.toEqual(LINK);
    expect(fetching.mock.calls[0]?.[0]).toBe("/api/requests/seerr");
  });
});

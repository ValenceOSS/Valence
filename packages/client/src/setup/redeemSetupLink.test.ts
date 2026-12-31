import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { redeemSetupLink } from "@ValenceClient/setup/redeemSetupLink";

const fetchMock = vi.fn<(input: string, init?: RequestInit) => Promise<Response>>();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("redeemSetupLink", () => {
  it("sends what was chosen and says whether they are signed in", async () => {
    fetchMock.mockResolvedValue(Response.json({ isSignedIn: true }));

    await expect(
      redeemSetupLink("abc", { username: "ada", password: "a-long-enough-password" }),
    ).resolves.toEqual({ kind: "answered", value: { isSignedIn: true } });

    const [url, init] = fetchMock.mock.calls[0] ?? [];

    expect(url).toBe("/api/setup-links/abc");
    expect(init?.body).toBe('{"username":"ada","password":"a-long-enough-password"}');
  });
});

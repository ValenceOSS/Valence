import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fetchProfilePlugins } from "@ValenceClient/profiles/fetchProfilePlugins";

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

const fetchMock = vi.fn<FetchLike>();

const ARTWORK = {
  id: "extra-artwork",
  name: "Extra artwork",
  description: "Draws more pictures.",
  isAllowed: true,
};

beforeEach(() => {
  fetchMock.mockReset().mockResolvedValue(Response.json({ plugins: [ARTWORK] }));
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchProfilePlugins", () => {
  it("reads each plugin suitable for children and whether the child may use it", async () => {
    await expect(fetchProfilePlugins("child")).resolves.toEqual([ARTWORK]);
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/profiles/child/plugins");
  });

  it("reads a profile on another account from the admin area", async () => {
    await fetchProfilePlugins("child", "acc-1");

    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/admin/accounts/acc-1/profiles/child/plugins");
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readArtistAliases } from "@ValenceClient/admin/readArtistAliases";

const fetchMock = vi.fn<(input: string, init?: RequestInit) => Promise<Response>>();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("readArtistAliases", () => {
  it("reads the names merged into an artist", async () => {
    fetchMock.mockResolvedValue(Response.json({ names: ["O. Grey"] }));

    await expect(readArtistAliases("kept")).resolves.toEqual(["O. Grey"]);
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/admin/music/artists/kept/aliases");
  });
});

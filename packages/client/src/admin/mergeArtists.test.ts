import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mergeArtists } from "@ValenceClient/admin/mergeArtists";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";

type Answer = { ok: boolean; status: number; json: () => Promise<JsonValue> };

const fetchMock = vi.fn<(input: string, init?: RequestInit) => Promise<Answer>>();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("mergeArtists", () => {
  it("asks for the other artists to be merged into the one kept", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: () => Promise.resolve({ merged: true }),
    });

    await expect(mergeArtists("kept", ["one", "two"])).resolves.toBeNull();
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/admin/music/artists/kept/merge");
    expect(fetchMock.mock.calls[0]?.[1]?.body).toBe('{"artistIds":["one","two"]}');
  });
});

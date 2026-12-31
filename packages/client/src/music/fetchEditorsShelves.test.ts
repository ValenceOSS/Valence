import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";
import { fetchEditorsShelves } from "@ValenceClient/music/fetchEditorsShelves";

type Answer = { ok: boolean; status: number; json: () => Promise<JsonValue> };

const fetchMock = vi.fn<(input: string, init?: RequestInit) => Promise<Answer>>();

const SHELF = {
  title: "Christmas is Coming",
  playlists: [
    {
      id: "apple:pl.1",
      url: "https://music.apple.com/gb/playlist/x/pl.1",
      title: "Christmas Hits",
      curator: "Apple Music Holiday",
      coverUrl: null,
      source: "apple",
      leadArtist: null,
      chart: null,
    },
  ],
};

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchEditorsShelves", () => {
  it("reads the editors’ rows of playlists", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: () => Promise.resolve({ shelves: [SHELF] }),
    });

    await expect(fetchEditorsShelves()).resolves.toEqual([SHELF]);
    expect(fetchMock).toHaveBeenCalledWith("/api/music/editors", expect.anything());
  });
});

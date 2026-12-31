import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchChapterTitles } from "@ValenceClient/admin/fetchChapterTitles";

const TITLES = { chapters: [], use: "automatic", isEdited: false, lastsSeconds: 60, foundBy: null };

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchChapterTitles", () => {
  it("reads an audiobook’s or a film’s titles", async () => {
    const fetching = vi.fn((_url: string) => Promise.resolve(Response.json(TITLES)));

    vi.stubGlobal("fetch", fetching);

    await expect(fetchChapterTitles({ kind: "books", id: "b" })).resolves.toEqual(TITLES);
    await fetchChapterTitles({ kind: "media", id: "m" });
    expect(fetching.mock.calls.map(([url]) => url)).toEqual([
      "/api/books/b/chapter-titles",
      "/api/media/m/chapter-titles",
    ]);
  });
});

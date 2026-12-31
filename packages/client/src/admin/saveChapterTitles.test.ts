import { afterEach, describe, expect, it, vi } from "vitest";
import { saveChapterTitles } from "@ValenceClient/admin/saveChapterTitles";

const TITLES = { chapters: [], use: "files", isEdited: false, lastsSeconds: 60, foundBy: null };

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("saveChapterTitles", () => {
  it("sends the change and reads back the titles", async () => {
    const fetching = vi.fn((_url: string, _init?: RequestInit) =>
      Promise.resolve(Response.json(TITLES)),
    );

    vi.stubGlobal("fetch", fetching);

    await expect(
      saveChapterTitles({ kind: "media", id: "m" }, { use: "files", chapters: null }),
    ).resolves.toEqual(TITLES);
    expect(fetching.mock.calls[0]?.[0]).toBe("/api/media/m/chapter-titles");
    expect(fetching.mock.calls[0]?.[1]).toMatchObject({
      method: "PUT",
      body: JSON.stringify({ use: "files", chapters: null }),
    });
  });
});

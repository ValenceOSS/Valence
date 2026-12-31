import { describe, expect, it } from "vitest";
import { aWebThatAnswers } from "@ValenceServer/testing/aWebThatAnswers";
import { findSoundtrack } from "@ValenceServer/onScreen/findSoundtrack";

const PREVIEW = "https://cdnt-preview.dzcdn.net/a.mp3";

const aTrack = (id: number, title: string, preview = PREVIEW) => ({
  id,
  title,
  artist: { name: "The Tide" },
  preview,
});

describe("findSoundtrack", () => {
  it("reads the songs of each soundtrack once, and passes over other albums", async () => {
    const web = aWebThatAnswers({
      "/search/album": {
        data: [
          { id: 1, title: "Harbour (Original Soundtrack)" },
          { id: 2, title: "Harbour" },
          { id: 3, title: "Harbour: Songs from the Series" },
        ],
      },
      "/album/1/": { data: [aTrack(10, "Low Water"), aTrack(11, "Ebb", "https://else.where/a")] },
      "/album/3/": { data: [aTrack(30, "Low water")] },
    });

    await expect(findSoundtrack(web, "Harbour")).resolves.toEqual([
      {
        id: "10",
        title: "Low Water",
        artist: "The Tide",
        album: "Harbour (Original Soundtrack)",
        previewUrl: PREVIEW,
      },
      {
        id: "11",
        title: "Ebb",
        artist: "The Tide",
        album: "Harbour (Original Soundtrack)",
        previewUrl: null,
      },
    ]);
    expect(web.json).toHaveBeenCalledTimes(3);
  });

  it("finds none where Deezer has no soundtrack", async () => {
    await expect(
      findSoundtrack(aWebThatAnswers({ "/search/album": { data: [] } }), "Harbour"),
    ).resolves.toEqual([]);
  });

  it("fails where an album cannot be read, rather than taking it to be empty", async () => {
    await expect(
      findSoundtrack(
        aWebThatAnswers({ "/search/album": { data: [{ id: 1, title: "Harbour (Soundtrack)" }] } }),
        "Harbour",
      ),
    ).rejects.toThrow("Harbour");
  });

  it("fails where Deezer cannot be asked, so the film is not taken to have none", async () => {
    await expect(findSoundtrack(aWebThatAnswers({}), "Harbour")).rejects.toThrow("Harbour");
  });
});

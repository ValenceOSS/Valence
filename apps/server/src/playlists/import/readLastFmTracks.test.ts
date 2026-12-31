import { describe, expect, it } from "vitest";
import { aWebThatAnswers } from "@ValenceServer/testing/aWebThatAnswers";
import { readLastFmTracks } from "@ValenceServer/playlists/import/readLastFmTracks";

describe("readLastFmTracks", () => {
  it("reads the songs somebody loved on Last.fm", async () => {
    const web = aWebThatAnswers({
      "user.getlovedtracks": {
        lovedtracks: { track: [{ name: "One", artist: { name: "A" } }, { name: "Broken" }] },
      },
    });

    await expect(readLastFmTracks(web, "key", "someone", "loved")).resolves.toEqual({
      name: null,
      songs: [{ title: "One", artist: "A", album: null }],
      skipped: 1,
    });
    expect(web.json.mock.calls[0]?.[0]).toContain("api_key=key");
  });

  it("reads the songs somebody played most, with their lengths", async () => {
    const web = aWebThatAnswers({
      "user.gettoptracks": {
        toptracks: { track: [{ name: "Top", artist: { name: "B" }, duration: "268" }] },
      },
    });

    await expect(readLastFmTracks(web, "key", "someone", "top")).resolves.toEqual({
      name: null,
      songs: [{ title: "Top", artist: "B", album: null, seconds: 268 }],
      skipped: 0,
    });
  });

  it("reads nothing Last.fm did not answer", async () => {
    await expect(readLastFmTracks(aWebThatAnswers({}), "key", "x", "loved")).resolves.toBeNull();
    await expect(readLastFmTracks(aWebThatAnswers({}), "key", "x", "top")).resolves.toBeNull();
  });
});

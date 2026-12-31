import { describe, expect, it } from "vitest";
import { onlySourcesOn } from "@ValenceRequests/musicSources/onlySourcesOn";

describe("onlySourcesOn", () => {
  it("leaves out each kind of source no indexer is turned on for, keeping the order", () => {
    expect(
      onlySourcesOn(
        { songs: ["soulseek", "torrent", "usenet"], albums: ["usenet", "torrent", "soulseek"] },
        ["torrent", "soulseek"],
      ),
    ).toEqual({ songs: ["soulseek", "torrent"], albums: ["torrent", "soulseek"] });
  });

  it("keeps albums searched everywhere at once", () => {
    expect(
      onlySourcesOn({ songs: ["soulseek", "torrent", "usenet"], albums: null }, ["torrent"]).albums,
    ).toBeNull();
  });

  it("keeps the whole order where no kind of source has an indexer turned on", () => {
    expect(onlySourcesOn({ songs: ["soulseek", "torrent", "usenet"], albums: null }, [])).toEqual({
      songs: ["soulseek", "torrent", "usenet"],
      albums: null,
    });
  });
});

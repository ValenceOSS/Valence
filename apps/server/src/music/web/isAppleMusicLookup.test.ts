import { describe, expect, it } from "vitest";
import { isAppleMusicLookup } from "@ValenceServer/music/web/isAppleMusicLookup";

describe("isAppleMusicLookup", () => {
  it("knows Apple finding an artist and listing their records and songs", () => {
    expect(
      isAppleMusicLookup("https://itunes.apple.com/search?term=x&entity=musicArtist&limit=5"),
    ).toBe(true);
    expect(isAppleMusicLookup("https://itunes.apple.com/lookup?id=1&entity=album&limit=200")).toBe(
      true,
    );
    expect(
      isAppleMusicLookup("https://itunes.apple.com/lookup?upc=1,2&entity=song&limit=200"),
    ).toBe(true);
  });

  it("leaves podcasts, charts and anywhere else alone", () => {
    expect(isAppleMusicLookup("https://itunes.apple.com/search?term=x&entity=podcast")).toBe(false);
    expect(isAppleMusicLookup("https://itunes.apple.com/lookup?id=1&entity=podcastEpisode")).toBe(
      false,
    );
    expect(isAppleMusicLookup("https://itunes.apple.com/gb/rss/topsongs/json")).toBe(false);
    expect(isAppleMusicLookup("https://musicbrainz.org/lookup?entity=album")).toBe(false);
  });
});

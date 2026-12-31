import { describe, expect, it } from "vitest";
import { mirroredMusicBrainzAddress } from "@ValenceServer/music/web/mirroredMusicBrainzAddress";

describe("mirroredMusicBrainzAddress", () => {
  it("asks the same lookup of the admin’s own server", () => {
    expect(
      mirroredMusicBrainzAddress(
        "https://musicbrainz.org/ws/2/release-group/abc?inc=genres&fmt=json",
        "http://192.168.1.20:5000/",
      ),
    ).toBe("http://192.168.1.20:5000/ws/2/release-group/abc?inc=genres&fmt=json");
  });

  it("keeps a path the server sits under", () => {
    expect(
      mirroredMusicBrainzAddress(
        "https://musicbrainz.org/ws/2/artist/?query=x&fmt=json",
        "https://music.example.com/mb",
      ),
    ).toBe("https://music.example.com/mb/ws/2/artist/?query=x&fmt=json");
  });

  it("leaves musicbrainz.org alone where there is no server of their own", () => {
    expect(mirroredMusicBrainzAddress("https://musicbrainz.org/ws/2/artist/a", "")).toBeNull();
    expect(mirroredMusicBrainzAddress("https://musicbrainz.org/ws/2/artist/a", "  ")).toBeNull();
  });

  it("leaves everything that is not a MusicBrainz lookup alone", () => {
    expect(
      mirroredMusicBrainzAddress(
        "https://coverartarchive.org/release-group/a/front",
        "http://mb:5000",
      ),
    ).toBeNull();
    expect(
      mirroredMusicBrainzAddress("https://musicbrainz.org/release-group/a", "http://mb:5000"),
    ).toBeNull();
  });

  it("leaves the lookup alone where the server’s address cannot be read", () => {
    expect(
      mirroredMusicBrainzAddress("https://musicbrainz.org/ws/2/artist/a", "not an address"),
    ).toBeNull();
  });
});

import { describe, expect, it } from "vitest";
import { leadArtistsOf } from "@ValenceServer/music/editors/leadArtistsOf";

const song = (artist: string) => ({ title: "t", artist, album: null });

describe("leadArtistsOf", () => {
  it("names the artists with the most songs first, however their names are written", () => {
    expect(
      leadArtistsOf(
        {
          name: null,
          songs: [song("Wham!"), song("Mariah Carey"), song("mariah carey"), song("Band Aid")],
          skipped: 0,
        },
        2,
      ),
    ).toEqual(["Mariah Carey", "Wham!"]);
  });

  it("puts the earliest first where two have as many", () => {
    expect(leadArtistsOf({ name: null, songs: [song("A"), song("B")], skipped: 0 }, 5)).toEqual([
      "A",
      "B",
    ]);
  });

  it("follows a joint credit with the artist it names first", () => {
    expect(
      leadArtistsOf(
        {
          name: null,
          songs: [song("The Sixteen & Harry Christophers"), song("Choir of King’s College")],
          skipped: 0,
        },
        5,
      ),
    ).toEqual(["The Sixteen & Harry Christophers", "The Sixteen", "Choir of King’s College"]);
  });

  it("names nobody for an empty playlist", () => {
    expect(leadArtistsOf({ name: null, songs: [], skipped: 0 }, 5)).toEqual([]);
  });
});

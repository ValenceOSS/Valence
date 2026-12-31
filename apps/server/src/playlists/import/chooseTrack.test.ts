import { describe, expect, it } from "vitest";
import { chooseTrack } from "@ValenceServer/playlists/import/chooseTrack";

const FOUND = [
  { id: "live", title: "Hey Jude (Live)", artist: "The Beatles", album: "Live at the BBC" },
  { id: "studio", title: "Hey Jude", artist: "The Beatles", album: "Past Masters" },
  { id: "cover", title: "Hey Jude", artist: "Someone Else", album: null },
];

describe("chooseTrack", () => {
  it("chooses the song by the same lead artist, on the same album where it says", () => {
    expect(
      chooseTrack({ title: "Hey Jude", artist: "The Beatles", album: "Past Masters" }, FOUND),
    ).toBe("studio");
  });

  it("chooses the first match where the album does not settle it", () => {
    expect(chooseTrack({ title: "Hey Jude", artist: "Beatles, Paul", album: null }, FOUND)).toBe(
      "live",
    );
    expect(chooseTrack({ title: "Hey Jude", artist: "The Beatles", album: "Another" }, FOUND)).toBe(
      "live",
    );
  });

  it("chooses nothing where nothing matches", () => {
    expect(
      chooseTrack({ title: "Let It Be", artist: "The Beatles", album: null }, FOUND),
    ).toBeNull();
  });
});

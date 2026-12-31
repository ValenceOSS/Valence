import { describe, expect, it } from "vitest";
import { songInRelease } from "@ValenceRequests/mediaRequests/songInRelease";

const JOGA = {
  title: "Jóga",
  artistName: "Björk",
  aliases: [],
  song: {
    recordingId: "1c3b8e0f-5a5d-4c1e-9d6a-2b7f0e3a4c51",
    albumMusicBrainzId: "8f2b9b4e-2c1a-4a4d-9f0e-1b2c3d4e5f60",
    album: "Homogenic",
    place: 2,
    disc: null,
  },
};

const ITEMS = [{ id: "joga", title: "Jóga" }];

/**
 * Whether a release, by its whole name, holds the song.
 */
const holds = (name: string, isArtistChecked = true) =>
  songInRelease(JOGA, ITEMS, name, isArtistChecked).length > 0;

describe("songInRelease", () => {
  it("finds the song in its own single", () => {
    expect(holds("Björk - Jóga (1997) [FLAC]")).toBe(true);
    expect(holds("Bjork-Joga-CDS-FLAC-1997-GRP")).toBe(true);
  });

  it("finds it in the album it is on", () => {
    expect(holds("Björk - Homogenic (1997) [FLAC 24-96]")).toBe(true);
  });

  it("finds it as Soulseek names a song in a folder", () => {
    expect(holds("Björk - Homogenic - 02 - Jóga [MP3 320]")).toBe(true);
    expect(holds("Music - Björk - 02. Jóga [FLAC]")).toBe(true);
  });

  it("refuses another recording of the song, such as a radio edit or a live take, from its own single", () => {
    expect(holds("Björk - Jóga (1997) - 01 - Jóga (Radio Edit) [FLAC]")).toBe(false);
    expect(holds("Björk - Jóga [Live] [MP3 320]")).toBe(false);
    expect(holds("Björk - Jóga (2014 Remaster) [FLAC]")).toBe(true);
  });

  it("refuses a release its notes make another version, whether of the single or the album", () => {
    expect(holds("Björk - Jóga (Remixes) [WEB FLAC]")).toBe(false);
    expect(holds("Björk - Homogenic (Live) [FLAC]")).toBe(false);
    expect(holds("Björk - Homogenic (Instrumentals) [MP3 320]")).toBe(false);
    expect(holds("Björk - Homogenic (2011 Remastered Version) [FLAC]")).toBe(true);
  });

  it("takes a version note the song itself is named with", () => {
    const live = { ...JOGA, title: "Jóga (Live)" };

    expect(
      songInRelease(live, [{ id: "joga", title: "Jóga (Live)" }], "Björk - Jóga (Live) [FLAC]"),
    ).toHaveLength(1);
  });

  it("refuses another artist, or another of the artist’s songs", () => {
    expect(holds("Sigur Rós - Jóga [FLAC]")).toBe(false);
    expect(holds("Björk - Debut (1993) [FLAC]")).toBe(false);
    expect(holds("Björk - Homogenic - 03 - Unravel [FLAC]")).toBe(true);
  });

  it("takes the song or its album alone where the artist is not checked", () => {
    expect(holds("Homogenic [FLAC]", false)).toBe(true);
    expect(holds("Debut [FLAC]", false)).toBe(false);
  });
});

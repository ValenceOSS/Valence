import { describe, expect, it } from "vitest";
import { isTheAlbum } from "@ValenceRequests/mediaRequests/isTheAlbum";

const REQUEST = {
  title: "Revolution 909",
  artistName: "Daft Punk",
  aliases: [],
  song: {
    recordingId: "0a6e234d-0c9d-41e0-bce7-5c0ca09befbd",
    albumMusicBrainzId: "00054665-89fa-33d5-a8f0-1728ea8c32c3",
    album: "Homework",
    place: 3,
    disc: null,
  },
};

describe("isTheAlbum", () => {
  it("knows the album a song was asked from", () => {
    expect(isTheAlbum(REQUEST, "Daft Punk - Homework (1997) [FLAC]")).toBe(true);
  });

  it("knows the song’s single is not the album", () => {
    expect(isTheAlbum(REQUEST, "Daft Punk - Revolution 909 [FLAC]")).toBe(false);
  });

  it("says no where nothing names the album", () => {
    expect(isTheAlbum({ ...REQUEST, song: null }, "Daft Punk - Homework [FLAC]")).toBe(false);
  });
});

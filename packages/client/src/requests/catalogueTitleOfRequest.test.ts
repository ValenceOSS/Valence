import { describe, expect, it } from "vitest";
import { catalogueTitleOfRequest } from "@ValenceClient/requests/catalogueTitleOfRequest";

const NO_IDS = { tmdbId: null, musicBrainzId: null, openLibraryId: null, seriesAsin: null };

describe("catalogueTitleOfRequest", () => {
  it("opens a request on its own title", () => {
    expect(catalogueTitleOfRequest({ ...NO_IDS, kind: "film", tmdbId: 438_631 })).toEqual({
      kind: "film",
      id: "438631",
    });
  });

  it("opens a song on its album", () => {
    expect(
      catalogueTitleOfRequest({
        ...NO_IDS,
        kind: "song",
        musicBrainzId: "1c3b8e0f-5a5d-4c1e-9d6a-2b7f0e3a4c51",
        song: {
          recordingId: "1c3b8e0f-5a5d-4c1e-9d6a-2b7f0e3a4c51",
          albumMusicBrainzId: "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
          album: "Homogenic",
          place: 2,
          disc: null,
        },
      }),
    ).toEqual({ kind: "album", id: "6ba7b810-9dad-11d1-80b4-00c04fd430c8" });
  });
});

import { describe, expect, it } from "vitest";
import { hasTrackPlaces } from "@ValenceServer/requests/musicBrainz/hasTrackPlaces";
import { RequestCatalogueSchema } from "@ValenceContracts/schemas/MediaRequest";
import type { AlbumTrack, RequestCatalogue } from "@ValenceContracts/schemas/MediaRequest";

/**
 * An album's description holding the tracks given, or none.
 */
const anAlbum = (tracks?: AlbumTrack[]): RequestCatalogue =>
  RequestCatalogueSchema.parse({
    title: "Coastal",
    year: 2024,
    albums: [
      {
        id: "00000000-0000-4000-8000-00000000c0a5",
        title: "Coastal",
        type: "album",
        firstReleased: "2024-01-01",
        trackCount: 2,
        ...(tracks === undefined ? {} : { tracks }),
      },
    ],
  });

describe("hasTrackPlaces", () => {
  it("holds where every track says its recording, place and disc", () => {
    expect(
      hasTrackPlaces(
        anAlbum([
          { title: "One", seconds: 60, recordingId: null, place: 1, disc: null },
          { title: "Two", seconds: 60, recordingId: "b", place: 2, disc: 2 },
        ]),
      ),
    ).toBe(true);
  });

  it("fails a description kept from before its tracks said where they are", () => {
    expect(hasTrackPlaces(anAlbum([{ title: "One", seconds: 60 }]))).toBe(false);
    expect(
      hasTrackPlaces(anAlbum([{ title: "One", seconds: 60, recordingId: "a", place: 1 }])),
    ).toBe(false);
  });

  it("holds where there are no tracks or no description to read again", () => {
    expect(hasTrackPlaces(anAlbum())).toBe(true);
    expect(hasTrackPlaces(null)).toBe(true);
  });
});

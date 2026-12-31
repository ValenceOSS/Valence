import { describe, expect, it } from "vitest";
import { aCatalogueTitle } from "@ValenceClient/testing/aCatalogueTitle";
import { heroSlidesOf } from "@ValenceScreens/components/MusicPage/components/MusicHome/heroSlidesOf";
import type { MusicAlbum } from "@ValenceContracts/schemas/Music";

const anAlbum = (id: string, title: string): MusicAlbum => ({
  id,
  libraryId: "00000000-0000-4000-8000-00000000f1f1",
  title,
  artist: { id: "00000000-0000-4000-8000-00000000a7a7", name: "Sleep Token", pictureUrl: null },
  year: 2025,
  genres: [],
  hasArtwork: false,
  isCompilation: false,
  trackCount: 10,
  durationSeconds: 3000,
  sizeBytes: 0,
  isExplicit: false,
  addedAt: "2026-09-18T00:00:00.000Z",
});

const EYEBROWS = {
  newest: "Newest",
  recentlyPlayed: "Played",
  followedReleases: "Released",
  featuredMix: "Made for you",
};

const ARCADIA = anAlbum("00000000-0000-4000-8000-00000000a1b1", "Even In Arcadia");
const EDEN = anAlbum("00000000-0000-4000-8000-00000000b2b2", "Take Me Back To Eden");

describe("heroSlidesOf", () => {
  it("leads with what was chosen, then turns through what else is new, each once", () => {
    const slides = heroSlidesOf(
      { kind: "album", album: ARCADIA, eyebrow: "Newest" },
      {
        newest: [ARCADIA],
        played: [EDEN],
        released: [aCatalogueTitle({ kind: "album", id: "deezer-7", title: "Caramel" })],
        mixes: [],
        eyebrows: EYEBROWS,
      },
    );

    expect(slides.map((slide) => slide.eyebrow)).toEqual(["Newest", "Released", "Played"]);
  });

  it("shows nothing where no head was wanted", () => {
    expect(
      heroSlidesOf(null, {
        newest: [ARCADIA],
        played: [],
        released: [],
        mixes: [],
        eyebrows: EYEBROWS,
      }),
    ).toEqual([]);
  });
});

import { describe, expect, it } from "vitest";
import type { CatalogueTitle } from "@ValenceContracts/schemas/CatalogueTitle";
import type { MusicAlbum } from "@ValenceContracts/schemas/Music";
import { chooseMusicHero } from "@ValenceClient/music/chooseMusicHero";
import type { MusicHeroSources } from "@ValenceClient/music/chooseMusicHero";

const anAlbum = (id: string): MusicAlbum => ({
  id,
  libraryId: "library",
  title: `Album ${id}`,
  artist: { id: "artist", name: "Artist", pictureUrl: null },
  year: 2026,
  genres: [],
  hasArtwork: false,
  isCompilation: false,
  trackCount: 10,
  durationSeconds: 3000,
  sizeBytes: 0,
  isExplicit: false,
  addedAt: "2026-12-01T00:00:00.000Z",
});

const aTitle = (id: string, mediaId: string | null): CatalogueTitle => ({
  kind: "album",
  id,
  title: id,
  subtitle: null,
  year: null,
  overview: null,
  posterUrl: null,
  standing: {
    status: mediaId === null ? "askable" : "library",
    mediaId,
    requestId: null,
    requestState: null,
  },
});

const MIX = {
  id: "daily-1",
  kind: "daily",
  title: "Daily Mix 1",
  detail: "Artist and more",
  trackCount: 50,
  coverAlbumIds: [],
  coverUrls: [],
  faces: [],
} as const;

const SOURCES: MusicHeroSources = {
  newest: [anAlbum("requested"), anAlbum("scanned")],
  played: [anAlbum("played")],
  charted: [aTitle("elsewhere", null), aTitle("charting", "charted")],
  released: [aTitle("new", "released")],
  mixes: [{ ...MIX, coverAlbumIds: [], coverUrls: [], faces: [] }],
  requestedIds: new Set(["requested"]),
  leavesOutRequests: true,
};

describe("chooseMusicHero", () => {
  it("leads with the newest album that did not come of a request, where asked", () => {
    expect(chooseMusicHero(null, SOURCES)).toMatchObject({ albumId: "scanned", reason: "newest" });
  });

  it("leads with the newest album of all, requested or not, where not asked to leave them out", () => {
    expect(chooseMusicHero("newest", { ...SOURCES, leavesOutRequests: false })).toMatchObject({
      albumId: "requested",
    });
  });

  it("leads with the album played last", () => {
    expect(chooseMusicHero("recentlyPlayed", SOURCES)).toMatchObject({
      albumId: "played",
      album: { title: "Album played" },
    });
  });

  it("leads with the most played album now that the library holds", () => {
    expect(chooseMusicHero("trending", SOURCES)).toMatchObject({
      albumId: "charted",
      album: null,
      reason: "trending",
    });
  });

  it("leads with a new record from an artist followed", () => {
    expect(chooseMusicHero("followedReleases", SOURCES)).toMatchObject({ albumId: "released" });
  });

  it("leads with the first mix made today", () => {
    expect(chooseMusicHero("featuredMix", SOURCES)).toMatchObject({
      kind: "mix",
      mix: { id: "daily-1" },
    });
  });

  it("falls back to the newest album where the source chosen has nothing", () => {
    expect(chooseMusicHero("trending", { ...SOURCES, charted: [] })).toMatchObject({
      albumId: "scanned",
      reason: "newest",
    });
  });

  it("leads with nothing where the head was turned off", () => {
    expect(chooseMusicHero("off", SOURCES)).toBeNull();
  });
});

import { describe, expect, it } from "vitest";
import {
  KeptListeningFileSchema,
  KeptListeningSchema,
  KeptListeningShelfSchema,
} from "@ValenceContracts/schemas/KeptListening";

const A_TRACK = {
  id: "00000000-0000-4000-8000-000000000001",
  libraryId: "00000000-0000-4000-8000-00000000f1f1",
  title: "Look To Windward",
  artists: [{ id: "00000000-0000-4000-8000-00000000a7a7", name: "Sleep Token" }],
  album: { id: "00000000-0000-4000-8000-00000000a1b1", title: "Take Me Back", hasArtwork: true },
  discNumber: null,
  trackNumber: 1,
  durationSeconds: 466,
  codec: "flac",
  isLossless: true,
  bitDepth: 24,
  sampleRate: 44_100,
  bitrateKbps: 1400,
  hasLyrics: false,
  isFavourite: false,
  loudness: null,
};

const AN_ALBUM = {
  kind: "album",
  id: "00000000-0000-4000-8000-00000000a1b1",
  title: "Take Me Back",
  tracks: [A_TRACK],
  keptAt: "2026-10-01T00:00:00.000Z",
};

const A_FILE = {
  name: "track-00000000-0000-4000-8000-000000000001-lossless.flac",
  from: "/api/music/tracks/00000000-0000-4000-8000-000000000001/stream?quality=lossless",
  state: "fetching",
};

describe("KeptListeningSchema", () => {
  it("accepts a kept album, filling in what it was not told", () => {
    expect(KeptListeningSchema.parse(AN_ALBUM)).toMatchObject({
      kind: "album",
      byline: null,
      artworkFrom: null,
      quality: null,
      book: null,
      chapters: [],
      server: null,
      profileId: null,
    });
  });
});

describe("KeptListeningFileSchema", () => {
  it("accepts a file on its way, starting it at nothing", () => {
    expect(KeptListeningFileSchema.parse(A_FILE)).toMatchObject({
      bytes: 0,
      ofBytes: null,
      failure: null,
    });
  });

  it("refuses a name that would climb out of the folder it is kept in", () => {
    expect(KeptListeningFileSchema.safeParse({ ...A_FILE, name: "../x" }).success).toBe(false);
  });

  it("refuses a name with a folder in it", () => {
    expect(
      KeptListeningFileSchema.safeParse({ ...A_FILE, name: "music/track-1.flac" }).success,
    ).toBe(false);
  });

  it("refuses a name with capitals, which no kept file is given", () => {
    expect(KeptListeningFileSchema.safeParse({ ...A_FILE, name: "Track-1.flac" }).success).toBe(
      false,
    );
  });

  it("refuses a file fetched from anywhere but the server in use", () => {
    expect(
      KeptListeningFileSchema.safeParse({ ...A_FILE, from: "https://elsewhere.example/a.flac" })
        .success,
    ).toBe(false);
  });
});

describe("KeptListeningShelfSchema", () => {
  it("reads an empty shelf from nothing at all", () => {
    expect(KeptListeningShelfSchema.parse({})).toEqual({ kept: [], files: [] });
  });
});

import { describe, expect, it } from "vitest";
import { audiobookFromMetadata } from "@ValenceServer/books/audiobookFromMetadata";
import type { IAudioMetadata } from "music-metadata";

const metadata = (
  common: Partial<IAudioMetadata["common"]> = {},
  format: Partial<IAudioMetadata["format"]> = {},
): IAudioMetadata => ({
  common: {
    getArtist: () => undefined,
    getArtists: () => undefined,
    ...common,
  },
  format: {
    tagTypes: [],
    trackInfo: [],
    container: "M4B",
    codec: "AAC",
    lossless: false,
    sampleRate: 44_100,
    duration: 3600,
    hasAudio: true,
    hasVideo: false,
    ...format,
  },
  native: {},
  nativeTyped: {},
  quality: { warnings: [] },
});

describe("audiobookFromMetadata", () => {
  it("reads the book, its author and its blurb from the tags", () => {
    const heard = audiobookFromMetadata(
      metadata({
        album: "Dune",
        albumArtist: "Frank Herbert",
        title: "Dune (Unabridged)",
        description: ["A desert planet."],
      }),
    );

    expect(heard).toMatchObject({
      layout: "audio",
      durationSeconds: 3600,
      about: {
        series: "Dune",
        title: "Dune (Unabridged)",
        authors: ["Frank Herbert"],
        description: "A desert planet.",
      },
    });
  });

  it("reads who narrates it from its composer, never its author", () => {
    expect(
      audiobookFromMetadata(
        metadata({
          album: "A Book",
          albumArtist: "An Author",
          composers: ["A Reader", "An Author"],
        }),
      )?.about?.narrators,
    ).toEqual(["A Reader"]);
  });

  it("calls the book what its album and title agree on, without the shop’s edition", () => {
    const heard = audiobookFromMetadata(
      metadata({ album: "Red Rising, Book 5 - Dark Age", title: "Dark Age (Unabridged)" }),
    );

    expect(heard?.about?.series).toBe("Dark Age");
  });

  it("turns the chapters a file marks into seconds, each running to the next", () => {
    const heard = audiobookFromMetadata(
      metadata(
        {},
        {
          chapters: [
            { title: "Book Two", start: 1_800_000, timeScale: 1000 },
            { title: "Book One", start: 0, timeScale: 1000 },
            { title: "", start: 3_000_000, timeScale: 1000 },
          ],
        },
      ),
    );

    expect(heard?.marks).toEqual([
      { title: "Book One", startSeconds: 0, endSeconds: 1800 },
      { title: "Book Two", startSeconds: 1800, endSeconds: 3000 },
      { title: "Chapter 3", startSeconds: 3000, endSeconds: 3600 },
    ]);
  });

  it("counts chapter marks without a timescale in seconds, as an MP3’s come, and never past the end", () => {
    const heard = audiobookFromMetadata(
      metadata(
        {},
        {
          duration: 100,
          chapters: [
            { title: "Start", start: 0, end: 42.5 },
            { title: "Rest", start: 42.5, end: 900 },
          ],
        },
      ),
    );

    expect(heard?.marks).toEqual([
      { title: "Start", startSeconds: 0, endSeconds: 42.5 },
      { title: "Rest", startSeconds: 42.5, endSeconds: 100 },
    ]);
  });

  it("says where a track comes among the book’s tracks", () => {
    expect(audiobookFromMetadata(metadata({ trackNumber: 7, trackTotal: 40 }))?.track).toBe(7);
  });

  it("hands over the front cover it carries", async () => {
    const heard = audiobookFromMetadata(
      metadata({
        picture: [
          { format: "image/png", data: Uint8Array.from([1]), type: "Back cover" },
          { format: "image/jpeg", data: Uint8Array.from([2, 3]), type: "Cover (front)" },
        ],
      }),
    );

    expect(await heard?.readCover()).toEqual({
      bytes: Uint8Array.from([2, 3]),
      contentType: "image/jpeg",
    });
  });

  it("reads nothing from a file with no sound in it", () => {
    expect(audiobookFromMetadata(metadata({}, { duration: 0 }))).toBeNull();
    expect(audiobookFromMetadata(metadata({}, { hasAudio: false }))).toBeNull();
  });
});

import { describe, expect, it, vi } from "vitest";
import { readTracklists } from "@ValenceServer/requests/musicBrainz/readTracklists";
import type { Tracklist } from "@ValenceServer/requests/musicBrainz/readTracklists";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";

/**
 * A release with discs of the recordings given, in the release group given.
 */
const aRelease = (group: string, ...discs: string[][]) => ({
  id: `${group}-${discs.flat().length.toString()}`,
  "release-group": { id: group },
  media: discs.map((recordings) => ({
    "track-count": recordings.length,
    tracks: recordings.map((id) => ({ title: `Track ${id}`, length: 61_000, recording: { id } })),
  })),
});

/**
 * A way out to the web that answers each page from the list given, in turn.
 */
const aWeb = (pages: readonly JsonValue[]) => {
  const json = vi.fn((_url: string): Promise<JsonValue | null> => Promise.resolve(null));

  for (const page of pages) {
    json.mockResolvedValueOnce(page);
  }

  return { json, bytes: vi.fn(), text: vi.fn() } satisfies MusicWeb;
};

/**
 * Each track's recording, place and disc.
 */
const spotsOf = (tracklist: Tracklist | undefined) =>
  tracklist?.tracks.map((track) => [track.recordingId, track.place, track.disc]);

describe("readTracklists", () => {
  it("counts a complete copy by the standard edition, not a longer reissue", async () => {
    const standard = ["a", "b", "c"];
    const web = aWeb([
      {
        "release-count": 4,
        releases: [
          aRelease("album", standard),
          aRelease("album", standard),
          aRelease("album", standard, ["live-1", "live-2"]),
          aRelease("album", ["a", "b"]),
        ],
      },
    ]);

    const read = await readTracklists(web, { releaseGroup: "album" });

    expect(read.get("album")?.trackCount).toBe(3);
    expect(read.get("album")?.recordings).toEqual(["a", "b", "c", "live-1", "live-2"]);
  });

  it("places a track where the standard edition has it, and a bonus track where the longest does", async () => {
    const standard = ["a", "b", "c", "d"];
    const web = aWeb([
      {
        "release-count": 3,
        releases: [
          aRelease("album", standard),
          aRelease("album", ["a", "b"], ["c", "d", "bonus"]),
          aRelease("album", standard),
        ],
      },
    ]);

    const read = await readTracklists(web, { releaseGroup: "album" });

    expect(spotsOf(read.get("album"))).toEqual([
      ["a", 1, null],
      ["b", 2, null],
      ["c", 3, null],
      ["d", 4, null],
      ["bonus", 3, 2],
    ]);
  });

  it("puts no disc on a song of a one-disc standard edition, and the deluxe’s on a bonus disc", async () => {
    const standard = ["a", "b", "c"];
    const web = aWeb([
      {
        "release-count": 3,
        releases: [
          aRelease("album", standard, ["bonus-1", "bonus-2"]),
          aRelease("album", standard),
          aRelease("album", standard),
        ],
      },
    ]);

    const read = await readTracklists(web, { releaseGroup: "album" });

    expect(spotsOf(read.get("album"))).toEqual([
      ["a", 1, null],
      ["b", 2, null],
      ["c", 3, null],
      ["bonus-1", 1, 2],
      ["bonus-2", 2, 2],
    ]);
  });

  it("places a bonus track of a one-disc longest edition on no disc", async () => {
    const web = aWeb([
      {
        "release-count": 3,
        releases: [
          aRelease("album", ["a", "b"]),
          aRelease("album", ["a", "b", "bonus"]),
          aRelease("album", ["a", "b"]),
        ],
      },
    ]);

    const read = await readTracklists(web, { releaseGroup: "album" });

    expect(spotsOf(read.get("album"))).toEqual([
      ["a", 1, null],
      ["b", 2, null],
      ["bonus", 3, null],
    ]);
  });

  it("numbers the discs of an album on more than one in every edition", async () => {
    const standard = [
      ["a", "b"],
      ["c", "d"],
    ];
    const web = aWeb([
      {
        "release-count": 3,
        releases: [
          aRelease("album", ...standard),
          aRelease("album", ...standard, ["e"]),
          aRelease("album", ...standard),
        ],
      },
    ]);

    const read = await readTracklists(web, { releaseGroup: "album" });

    expect(spotsOf(read.get("album"))).toEqual([
      ["a", 1, 1],
      ["b", 2, 1],
      ["c", 1, 2],
      ["d", 2, 2],
      ["e", 1, 3],
    ]);
  });

  it("places the standard edition’s songs as its pressing on the fewest discs has them", async () => {
    const web = aWeb([
      {
        "release-count": 3,
        releases: [
          aRelease("album", ["a", "b"], ["c", "d"]),
          aRelease("album", ["a", "b", "c", "d"]),
          aRelease("album", ["a", "b"], ["c", "d"]),
        ],
      },
    ]);

    const read = await readTracklists(web, { releaseGroup: "album" });

    expect(read.get("album")?.trackCount).toBe(4);
    expect(spotsOf(read.get("album"))).toEqual([
      ["a", 1, null],
      ["b", 2, null],
      ["c", 3, null],
      ["d", 4, null],
    ]);
  });

  it("keeps the longest edition of each release group, across pages", async () => {
    const web = aWeb([
      {
        "release-count": 101,
        releases: [aRelease("album", ["a", "b"]), aRelease("single", ["a"])],
      },
      { "release-count": 101, releases: [aRelease("album", ["a", "b"], ["c"])] },
    ]);

    const read = await readTracklists(web, { artist: "an-artist" });

    expect(read.get("album")).toEqual({
      trackCount: 2,
      recordings: ["a", "b", "c"],
      tracks: [
        { title: "Track a", seconds: 61, recordingId: "a", place: 1, disc: null },
        { title: "Track b", seconds: 61, recordingId: "b", place: 2, disc: null },
        { title: "Track c", seconds: 61, recordingId: "c", place: 1, disc: 2 },
      ],
    });
    expect(read.get("single")).toEqual({
      trackCount: 1,
      recordings: ["a"],
      tracks: [{ title: "Track a", seconds: 61, recordingId: "a", place: 1, disc: null }],
    });
    expect(web.json.mock.calls[0]?.[0]).toContain("release?artist=an-artist&status=official");
    expect(web.json.mock.calls[1]?.[0]).toContain("offset=100");
  });

  it("reads one release group, and nothing where MusicBrainz does not answer", async () => {
    expect(
      (
        await readTracklists(aWeb([{ "release-count": 1, releases: [aRelease("g", ["x"])] }]), {
          releaseGroup: "g",
        })
      ).get("g")?.trackCount,
    ).toBe(1);
    expect((await readTracklists(aWeb([]), { releaseGroup: "g" })).size).toBe(0);
  });
});

import { describe, expect, it } from "vitest";
import type { MusicTrack } from "@ValenceContracts/schemas/Music";
import { summariseMusic } from "@ValenceServer/history/summariseMusic";

const ARTIST = { id: "00000000-0000-4000-8000-0000000000a1", name: "An Artist", pictureUrl: null };

const ALBUM = {
  id: "00000000-0000-4000-8000-0000000000b1",
  title: "An Album",
  hasArtwork: false,
  releaseGroupId: null,
};

const aSong = (n: number, overrides: Partial<MusicTrack> = {}): MusicTrack => ({
  id: `00000000-0000-4000-8000-${n.toString().padStart(12, "0")}`,
  libraryId: "00000000-0000-4000-8000-0000000000f1",
  title: `Song ${n.toString()}`,
  artists: [ARTIST],
  album: ALBUM,
  discNumber: null,
  trackNumber: n,
  durationSeconds: 200,
  codec: "flac",
  isLossless: true,
  isExplicit: false,
  bitDepth: null,
  sampleRate: null,
  bitrateKbps: null,
  hasLyrics: false,
  videoKey: null,
  isFavourite: false,
  loudness: null,
  ...overrides,
});

const played = (track: MusicTrack, plays: number) => ({
  trackId: track.id,
  plays,
  lastPlayedAtMs: 0,
});

describe("summariseMusic", () => {
  it("says nothing was heard where nothing was played", () => {
    expect(summariseMusic([], [])).toEqual({
      secondsListened: 0,
      plays: 0,
    });
  });

  it("counts each play as the whole song", () => {
    const song = aSong(1);

    expect(summariseMusic([played(song, 3)], [song])).toMatchObject({
      secondsListened: 600,
      plays: 3,
    });
  });

  it("leaves out a song the account can no longer reach", () => {
    const song = aSong(1);

    expect(summariseMusic([played(song, 4), played(aSong(2), 9)], [song]).plays).toBe(4);
  });
});

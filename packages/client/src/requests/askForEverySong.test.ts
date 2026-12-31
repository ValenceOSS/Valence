import { describe, expect, it, vi } from "vitest";
import { aMediaRequest } from "@ValenceClient/testing/aMediaRequest";
import { askForEverySong } from "@ValenceClient/requests/askForEverySong";
import type { SongAsked } from "@ValenceClient/requests/askForSong";
import type { PlaylistMissingSong } from "@ValenceContracts/schemas/Playlist";

const askForSong = vi.hoisted(() => vi.fn<(song: PlaylistMissingSong) => Promise<SongAsked>>());

vi.mock("@ValenceClient/requests/askForSong", () => ({ askForSong }));

/**
 * A song by Björk of the title given.
 */
const aSong = (title: string): PlaylistMissingSong => ({
  title,
  artist: "Björk",
  album: null,
  releaseId: null,
});

describe("askForEverySong", () => {
  it("asks for each song in turn, tallying what came of it and saying how far it has got", async () => {
    askForSong
      .mockResolvedValueOnce({ kind: "asked", request: aMediaRequest({ kind: "song" }) })
      .mockResolvedValueOnce({ kind: "notAlone" })
      .mockResolvedValueOnce({ kind: "refused", message: "No" })
      .mockRejectedValueOnce(new Error("Gone"));
    const onProgress = vi.fn();
    const songs = [aSong("Jóga"), aSong("Hunter"), aSong("Bachelorette"), aSong("Alarm Call")];

    expect(await askForEverySong(songs, onProgress)).toEqual({
      asked: 1,
      refused: 2,
      notAlone: [songs[1]],
    });
    expect(askForSong.mock.calls.map(([song]) => song.title)).toEqual([
      "Jóga",
      "Hunter",
      "Bachelorette",
      "Alarm Call",
    ]);
    expect(onProgress.mock.calls).toEqual([[1], [2], [3], [4]]);
  });
});

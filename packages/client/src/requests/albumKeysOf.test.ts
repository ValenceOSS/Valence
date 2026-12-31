import { describe, expect, it } from "vitest";
import { albumKeysOf } from "@ValenceClient/requests/albumKeysOf";
import type { MissingSongToAsk } from "@ValenceClient/requests/MissingSongToAsk";

/**
 * A song offered, on the album given.
 */
const aSong = (title: string, albumKey: string): MissingSongToAsk => ({
  key: title,
  song: { title, artist: "Björk", album: albumKey, releaseId: null },
  coverUrl: null,
  albumKey,
});

describe("albumKeysOf", () => {
  it("gives each album of the songs picked once, and none of the others", () => {
    const songs = [aSong("Jóga", "homogenic"), aSong("Hunter", "homogenic"), aSong("Army", "post")];
    const picked = songs.slice(0, 2).map((one) => one.song);

    expect([...albumKeysOf(songs, picked)]).toEqual(["homogenic"]);
    expect([...albumKeysOf(songs, [])]).toEqual([]);
  });
});

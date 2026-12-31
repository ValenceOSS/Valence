import { describe, expect, it } from "vitest";
import { songStretchesOf } from "@ValenceServer/onScreen/songStretchesOf";

const heard = (songId: string, startSeconds: number, endSeconds: number, landmarks: number) => ({
  songId,
  startSeconds,
  endSeconds,
  landmarks,
});

describe("songStretchesOf", () => {
  it("joins the faint passages of a song onto the one heard for certain", () => {
    expect(
      songStretchesOf([
        heard("a", 100, 130, 300),
        heard("a", 140, 160, 9),
        heard("a", 600, 610, 9),
      ]),
    ).toEqual([{ songId: "a", startSeconds: 100, endSeconds: 160 }]);
  });

  it("keeps the song heard better where two seem to play at once", () => {
    expect(songStretchesOf([heard("a", 100, 130, 60), heard("b", 110, 150, 200)])).toEqual([
      { songId: "b", startSeconds: 110, endSeconds: 150 },
    ]);
  });

  it("gives songs in the order they play, and none that was only faint", () => {
    expect(
      songStretchesOf([
        heard("late", 900, 930, 50),
        heard("early", 10, 30, 40),
        heard("faint", 400, 420, 20),
      ]).map((one) => one.songId),
    ).toEqual(["early", "late"]);
  });
});

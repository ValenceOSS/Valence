import { describe, expect, it } from "vitest";
import { onScreenAt } from "@ValenceClient/playback/onScreenAt";

const person = (personId: number, startSeconds: number, endSeconds: number) => ({
  personId,
  name: `Person ${personId.toString()}`,
  role: "Somebody",
  imageUrl: null,
  appearances: [{ startSeconds, endSeconds }],
});

const SONG = {
  title: "Ebb",
  artist: "The Tide",
  coverUrl: null,
  track: null,
  startSeconds: 50,
  endSeconds: 90,
};

describe("onScreenAt", () => {
  it("names only those in the scene, and the song playing", () => {
    const film = { people: [person(1, 0, 60), person(2, 100, 200)], songs: [SONG] };

    expect(onScreenAt(film, 55)).toEqual({ people: [film.people[0]], song: SONG });
    expect(onScreenAt(film, 150)).toEqual({ people: [film.people[1]], song: null });
    expect(onScreenAt(film, 95)).toEqual({ people: [], song: null });
  });
});

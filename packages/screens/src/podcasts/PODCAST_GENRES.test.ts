import { describe, expect, it } from "vitest";
import { PODCAST_GENRE_IDS } from "@ValenceContracts/schemas/PodcastGenre";
import { PODCAST_GENRES } from "@ValenceScreens/podcasts/PODCAST_GENRES";

describe("PODCAST_GENRES", () => {
  it("names every category Apple keeps a chart of, each once, in the order they are listened to", () => {
    expect(PODCAST_GENRES.map((one) => one.id)).toEqual(PODCAST_GENRE_IDS);
    expect(new Set(PODCAST_GENRES.map((one) => one.label)).size).toBe(PODCAST_GENRES.length);
  });
});

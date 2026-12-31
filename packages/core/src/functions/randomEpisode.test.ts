import { describe, expect, it } from "vitest";
import { randomEpisode } from "@ValenceCore/functions/randomEpisode";
import type { MediaSummary } from "@ValenceContracts/schemas/Library";

const episodeOf = (id: string, season: number | null, episode: number | null): MediaSummary => ({
  id,
  libraryId: "00000000-0000-4000-8000-000000000000",
  title: id,
  year: 2020,
  durationSeconds: 1800,
  width: 1920,
  height: 1080,
  videoCodec: "h264",
  videoRange: "sdr",
  addedAt: "2026-01-01T00:00:00.000Z",
  hasPoster: false,
  hasBackdrop: false,
  hasLogo: false,
  seriesId: "show",
  seriesTitle: "Show",
  seasonNumber: season,
  episodeNumber: episode,
});

const EPISODES = [
  episodeOf("special", 0, 1),
  episodeOf("first", 1, 1),
  episodeOf("second", 1, 2),
  episodeOf("third", 2, 1),
  episodeOf("loose", 1, null),
];

describe("randomEpisode", () => {
  it("picks where the chance falls among the numbered episodes", () => {
    expect(randomEpisode(EPISODES, new Set(), () => 0)?.id).toBe("first");
    expect(randomEpisode(EPISODES, new Set(), () => 0.5)?.id).toBe("second");
    expect(randomEpisode(EPISODES, new Set(), () => 0.99)?.id).toBe("third");
  });

  it("never picks an episode already played in this shuffle", () => {
    expect(randomEpisode(EPISODES, new Set(["first", "second"]), () => 0)?.id).toBe("third");
  });

  it("never picks a special or an episode with no number", () => {
    const picked = new Set(
      [0, 0.2, 0.4, 0.6, 0.8, 0.999].map(
        (chance) => randomEpisode(EPISODES, new Set(), () => chance)?.id,
      ),
    );

    expect(picked).toEqual(new Set(["first", "second", "third"]));
  });

  it("stays in range where the chance comes back as one", () => {
    expect(randomEpisode(EPISODES, new Set(), () => 1)?.id).toBe("third");
  });

  it("has nothing to pick once every episode has had its turn", () => {
    expect(randomEpisode(EPISODES, new Set(["first", "second", "third"]))).toBeNull();
  });
});

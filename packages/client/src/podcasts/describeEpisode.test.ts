import { describe, expect, it } from "vitest";
import { describeEpisode } from "@ValenceClient/podcasts/describeEpisode";
import type { PodcastEpisode } from "@ValenceContracts/schemas/Podcast";

const anEpisode = (overrides: Partial<PodcastEpisode> = {}): PodcastEpisode => ({
  key: "e1",
  showKey: "itunes:1",
  showTitle: "The Show",
  title: "An Episode",
  publishedAt: null,
  durationSeconds: 3600,
  audioUrl: "https://example.test/e1.mp3",
  artworkUrl: null,
  summary: null,
  positionSeconds: 0,
  isFinished: false,
  ...overrides,
});

describe("describeEpisode", () => {
  it("says how long an episode is, or how long is left of one begun", () => {
    expect(describeEpisode(anEpisode(), false)).toBe("60 min");
    expect(describeEpisode(anEpisode({ positionSeconds: 1800 }), false)).toBe("30 min left");
    expect(describeEpisode(anEpisode({ positionSeconds: 3590 }), false)).toBe("1 min left");
  });

  it("says an episode was played, and leaves out a length it does not know", () => {
    expect(describeEpisode(anEpisode({ isFinished: true }), false)).toBe("Played");
    expect(describeEpisode(anEpisode({ durationSeconds: null }), false)).toBe("");
  });

  it("names the show and when it came out where asked", () => {
    const said = describeEpisode(anEpisode({ publishedAt: "2026-12-02T00:00:00.000Z" }), true);

    expect(said.startsWith("The Show · ")).toBe(true);
    expect(said).toContain("2026");
    expect(said.endsWith(" · 60 min")).toBe(true);
  });
});

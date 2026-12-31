import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { aFakeMusicPlayerWith } from "@ValenceClient/testing/aFakeMusicPlayerWith";
import { usePlayEpisode } from "@ValenceClient/podcasts/usePlayEpisode";
import type { PodcastEpisode } from "@ValenceContracts/schemas/Podcast";

const theMusicPlayer = vi.hoisted(() => vi.fn());

vi.mock("@ValenceClient/music/theMusicPlayer", () => ({ theMusicPlayer }));

const EPISODE: PodcastEpisode = {
  key: "e1",
  showKey: "itunes:1",
  showTitle: "The Show",
  title: "An Episode",
  publishedAt: null,
  durationSeconds: 600,
  audioUrl: "https://example.test/e1.mp3",
  artworkUrl: null,
  summary: null,
  positionSeconds: 120,
  isFinished: false,
};

describe("usePlayEpisode", () => {
  it("plays an episode from where it was left, or from the start once finished", () => {
    const { player } = aFakeMusicPlayerWith(() => vi.fn());

    theMusicPlayer.mockReturnValue(player);

    const { result } = renderHook(() => usePlayEpisode());

    result.current(EPISODE);
    result.current({ ...EPISODE, isFinished: true });

    expect(player.playEpisode).toHaveBeenNthCalledWith(
      1,
      {
        key: "e1",
        showKey: "itunes:1",
        title: "An Episode",
        showTitle: "The Show",
        artworkUrl: null,
        audioUrl: "https://example.test/e1.mp3",
        durationSeconds: 600,
      },
      120,
    );
    expect(player.playEpisode).toHaveBeenNthCalledWith(2, expect.anything(), 0);
  });
});

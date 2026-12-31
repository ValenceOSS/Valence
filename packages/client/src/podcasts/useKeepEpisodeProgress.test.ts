import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CacheScope } from "@ValenceClient/testing/CacheScope";
import { keepPodcastProgress } from "@ValenceClient/podcasts/fetchPodcasts";
import { useKeepEpisodeProgress } from "@ValenceClient/podcasts/useKeepEpisodeProgress";
import type { MusicPlayerState } from "@ValenceClient/music/createMusicPlayer";
import { aFakeMusicPlayerWith } from "@ValenceClient/testing/aFakeMusicPlayerWith";

vi.mock("@ValenceClient/podcasts/fetchPodcasts", () => ({ keepPodcastProgress: vi.fn() }));

const EPISODE = {
  key: "e1",
  showKey: "itunes:1",
  title: "An Episode",
  showTitle: "The Show",
  artworkUrl: null,
  audioUrl: "https://example.test/e1.mp3",
  durationSeconds: 600,
};

const stateOf = (change: Partial<MusicPlayerState>): MusicPlayerState => ({
  ...aFakeMusicPlayerWith(() => vi.fn()).player.read(),
  ...change,
});

beforeEach(() => {
  vi.mocked(keepPodcastProgress).mockReset();
  vi.mocked(keepPodcastProgress).mockResolvedValue();
});

describe("useKeepEpisodeProgress", () => {
  it("keeps where an episode has got to as it starts, every fifteen seconds and as it pauses", async () => {
    const { rerender } = renderHook(
      ({ state }: { state: MusicPlayerState }) => {
        useKeepEpisodeProgress(state);
      },
      {
        wrapper: CacheScope,
        initialProps: {
          state: stateOf({
            episode: EPISODE,
            positionSeconds: 0,
            durationSeconds: 600,
            isPlaying: true,
          }),
        },
      },
    );

    rerender({
      state: stateOf({
        episode: EPISODE,
        positionSeconds: 5,
        durationSeconds: 600,
        isPlaying: true,
      }),
    });
    rerender({
      state: stateOf({
        episode: EPISODE,
        positionSeconds: 16,
        durationSeconds: 600,
        isPlaying: true,
      }),
    });
    rerender({
      state: stateOf({
        episode: EPISODE,
        positionSeconds: 20,
        durationSeconds: 600,
        isPlaying: false,
      }),
    });

    await waitFor(() => {
      expect(keepPodcastProgress).toHaveBeenCalledTimes(3);
    });
    expect(vi.mocked(keepPodcastProgress).mock.calls.map(([kept]) => kept.positionSeconds)).toEqual(
      [0, 16, 20],
    );
  });

  it("counts an episode finished within its last half a minute", async () => {
    renderHook(
      () => {
        useKeepEpisodeProgress(
          stateOf({
            episode: EPISODE,
            positionSeconds: 580,
            durationSeconds: 600,
            isPlaying: true,
          }),
        );
      },
      { wrapper: CacheScope },
    );

    await waitFor(() => {
      expect(keepPodcastProgress).toHaveBeenCalledWith(
        expect.objectContaining({ isFinished: true }),
      );
    });
  });

  it("keeps nothing where no episode is playing", () => {
    renderHook(
      () => {
        useKeepEpisodeProgress(stateOf({ episode: null }));
      },
      { wrapper: CacheScope },
    );

    expect(keepPodcastProgress).not.toHaveBeenCalled();
  });
});

import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useShuffledNext } from "@ValenceClient/playback/useShuffledNext";
import type { MediaSummary } from "@ValenceContracts/schemas/Library";

const episodeOf = (id: string, episodeNumber: number): MediaSummary => ({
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
  seasonNumber: 1,
  episodeNumber,
});

const EPISODES = [episodeOf("first", 1), episodeOf("second", 2), episodeOf("third", 3)];

describe("useShuffledNext", () => {
  it("offers nothing while shuffle is off", () => {
    const { result } = renderHook(() =>
      useShuffledNext({ isOn: false, playingId: "first", episodes: EPISODES }),
    );

    expect(result.current.next).toBeNull();
    expect(result.current.played).toEqual([]);
  });

  it("offers an episode other than the one on now, and holds it still", () => {
    const { result, rerender } = renderHook(() =>
      useShuffledNext({ isOn: true, playingId: "first", episodes: EPISODES }),
    );
    const offered = result.current.next?.id;

    rerender();

    expect(offered).toBeDefined();
    expect(offered).not.toBe("first");
    expect(result.current.next?.id).toBe(offered);
    expect(result.current.played).toEqual(["first"]);
  });

  it("never offers an episode played earlier in the shuffle, and stops once each has played", () => {
    const { result, rerender } = renderHook(
      ({ playingId }: { playingId: string }) =>
        useShuffledNext({ isOn: true, playingId, episodes: EPISODES }),
      { initialProps: { playingId: "first" } },
    );
    const second = result.current.next?.id ?? "";

    rerender({ playingId: second });
    const third = result.current.next?.id ?? "";

    expect(new Set(["first", second, third])).toEqual(new Set(["first", "second", "third"]));

    rerender({ playingId: third });

    expect(result.current.next).toBeNull();
  });

  it("picks again where the episode it offered is no longer in the programme", () => {
    const { result, rerender } = renderHook(
      ({ episodes }: { episodes: MediaSummary[] }) =>
        useShuffledNext({ isOn: true, playingId: "first", episodes }),
      { initialProps: { episodes: EPISODES } },
    );
    const offered = result.current.next?.id ?? "";
    const left = EPISODES.filter((episode) => episode.id !== offered);

    rerender({ episodes: left });

    expect(result.current.next?.id).toBe(left.find((episode) => episode.id !== "first")?.id);
  });

  it("offers nothing once the episode it offered is gone and nothing else is left", () => {
    const { result, rerender } = renderHook(
      ({ episodes }: { episodes: MediaSummary[] }) =>
        useShuffledNext({ isOn: true, playingId: "first", episodes }),
      { initialProps: { episodes: EPISODES.slice(0, 2) } },
    );

    rerender({ episodes: EPISODES.slice(0, 1) });

    expect(result.current.next).toBeNull();
  });

  it("carries on a shuffle a player before it began", () => {
    const { result } = renderHook(() =>
      useShuffledNext({
        isOn: true,
        playingId: "second",
        episodes: EPISODES,
        playedBefore: ["first"],
      }),
    );

    expect(result.current.next?.id).toBe("third");
    expect(result.current.played).toEqual(["first", "second"]);
  });

  it("forgets the shuffle once it is turned off", () => {
    const { result, rerender } = renderHook(
      ({ isOn }: { isOn: boolean }) =>
        useShuffledNext({ isOn, playingId: "second", episodes: EPISODES, playedBefore: ["first"] }),
      { initialProps: { isOn: true } },
    );

    rerender({ isOn: false });
    rerender({ isOn: true });

    expect(result.current.played).toEqual(["second"]);
  });
});

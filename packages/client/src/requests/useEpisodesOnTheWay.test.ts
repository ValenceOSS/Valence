import { waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderHookInACache } from "@ValenceClient/testing/renderHookInACache";
import { aCatalogueTitleDetail } from "@ValenceClient/testing/aCatalogueTitleDetail";
import { useEpisodesOnTheWay } from "@ValenceClient/requests/useEpisodesOnTheWay";

const fetchAskable = vi.hoisted(() => vi.fn());

vi.mock("@ValenceClient/requests/fetchAskable", async () => ({
  ...(await vi.importActual<object>("@ValenceClient/requests/fetchAskable")),
  fetchAskable,
}));

describe("useEpisodesOnTheWay", () => {
  it("reads the episodes on their way, and the request they are on, for a series", async () => {
    fetchAskable.mockResolvedValue(
      aCatalogueTitleDetail({
        kind: "series",
        episodesOnTheWay: [{ season: 1, episode: 2, state: "requested" }],
      }),
    );

    const { result } = renderHookInACache(() => useEpisodesOnTheWay(95396));

    await waitFor(() => {
      expect(result.current.episodes).toEqual([{ season: 1, episode: 2, state: "requested" }]);
    });
    expect(fetchAskable).toHaveBeenCalledWith("series", "95396", expect.any(AbortSignal));
    expect(result.current.standing).not.toBeNull();
    expect(result.current.isRead).toBe(true);
  });

  it("reads nothing for a series with no catalogue id", () => {
    fetchAskable.mockClear();

    const { result } = renderHookInACache(() => useEpisodesOnTheWay(null));

    expect(result.current).toEqual({ episodes: [], standing: null, isRead: false });
    expect(fetchAskable).not.toHaveBeenCalled();
  });
});

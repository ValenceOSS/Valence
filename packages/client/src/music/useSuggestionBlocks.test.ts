import { act, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderHookInACache } from "@ValenceClient/testing/renderHookInACache";
import { useSuggestionBlocks } from "@ValenceClient/music/useSuggestionBlocks";

const CHOSEN = {
  country: null,
  homeCountry: "GB",
  order: [],
  hidden: [],
  hero: null,
  heroLeavesOutRequests: true,
  blockedArtists: ["Nickelback"],
  blockedGenres: [],
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useSuggestionBlocks", () => {
  it("reads the artists never to suggest", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(Response.json(CHOSEN))),
    );

    const { result } = renderHookInACache(() => useSuggestionBlocks());

    await waitFor(() => {
      expect(result.current.artists).toEqual(["Nickelback"]);
    });
  });

  it("adds an artist to those never suggested, and takes one away", async () => {
    const sent: string[] = [];

    vi.stubGlobal(
      "fetch",
      vi.fn((_path: string, init?: RequestInit) => {
        if (init?.method === "PATCH" && typeof init.body === "string") {
          sent.push(init.body);
        }

        return Promise.resolve(Response.json(CHOSEN));
      }),
    );

    const { result } = renderHookInACache(() => useSuggestionBlocks());

    await waitFor(() => {
      expect(result.current.artists).toEqual(["Nickelback"]);
    });

    await act(async () => {
      await result.current.blockArtist("Creed");
    });

    await act(async () => {
      await result.current.unblockArtist("Nickelback");
    });

    expect(sent).toEqual([
      JSON.stringify({ blockedArtists: ["Nickelback", "Creed"] }),
      JSON.stringify({ blockedArtists: [] }),
    ]);
  });
});

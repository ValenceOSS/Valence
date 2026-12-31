import { act, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderHookInACache } from "@ValenceClient/testing/renderHookInACache";
import { useMusicPreferences } from "@ValenceClient/music/useMusicPreferences";

const CHOSEN = {
  country: null,
  homeCountry: "GB",
  order: [],
  hidden: [],
  hero: null,
  heroLeavesOutRequests: true,
  blockedArtists: [],
  blockedGenres: [],
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useMusicPreferences", () => {
  it("reads what the profile chose", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(Response.json(CHOSEN))),
    );

    const { result } = renderHookInACache(() => useMusicPreferences());

    await waitFor(() => {
      expect(result.current.preferences).toEqual(CHOSEN);
    });
  });

  it("shows a change at once, and keeps what the server answered", async () => {
    const fetchMock = vi.fn((_path: string, init?: RequestInit) =>
      Promise.resolve(
        Response.json(init?.method === "PATCH" ? { ...CHOSEN, hidden: ["recents"] } : CHOSEN),
      ),
    );

    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHookInACache(() => useMusicPreferences());

    await waitFor(() => {
      expect(result.current.preferences).not.toBeNull();
    });

    let kept = false;

    await act(async () => {
      kept = await result.current.change({ hidden: ["recents"] });
    });

    expect(kept).toBe(true);
    await waitFor(() => {
      expect(result.current.preferences?.hidden).toEqual(["recents"]);
    });
  });

  it("puts a change back where the server would not keep it", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn((_path: string, init?: RequestInit) =>
        Promise.resolve(
          init?.method === "PATCH" ? new Response(null, { status: 500 }) : Response.json(CHOSEN),
        ),
      ),
    );

    const { result } = renderHookInACache(() => useMusicPreferences());

    await waitFor(() => {
      expect(result.current.preferences).not.toBeNull();
    });

    await act(async () => {
      await result.current.change({ hero: "off" });
    });

    expect(result.current.preferences?.hero).toBeNull();
  });
});

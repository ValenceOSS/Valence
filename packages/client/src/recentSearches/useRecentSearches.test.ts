import { act, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { aStillPlatform } from "@ValenceClient/platform/aStillPlatform";
import { forgetPlatform, installPlatform } from "@ValenceClient/platform/installPlatform";
import { keptRecentSearches } from "@ValenceClient/recentSearches/keptRecentSearches";
import { useRecentSearches } from "@ValenceClient/recentSearches/useRecentSearches";
import { renderHookInACache } from "@ValenceClient/testing/renderHookInACache";

const watching = vi.hoisted(() => ({ profileId: "pat" }));

vi.mock("@ValenceClient/profiles/useWatchingProfile", () => ({
  useWatchingProfile: () => watching.profileId,
}));

let isOnline = true;
let held: { words: string; searchedAt: string }[] = [];

const server = vi.fn((address: string, init?: RequestInit) => {
  if (!isOnline) {
    return Promise.reject(new TypeError("offline"));
  }

  if (init?.method === "POST") {
    held = [{ words: "heat", searchedAt: new Date().toISOString() }, ...held];
  }

  if (init?.method === "DELETE") {
    held = held.filter((one) => !address.endsWith(`words=${one.words}`));
  }

  return Promise.resolve(
    init?.method === undefined || init.method === "GET"
      ? Response.json({ searches: held })
      : new Response(null, { status: 204 }),
  );
});

beforeEach(() => {
  watching.profileId = "pat";
  isOnline = true;
  held = [{ words: "dune", searchedAt: "2026-01-01T00:00:00.000Z" }];
  installPlatform(aStillPlatform());
  vi.stubGlobal("fetch", server);
});

afterEach(() => {
  forgetPlatform();
  vi.unstubAllGlobals();
});

describe("useRecentSearches", () => {
  it("shows changes at once without the server, and sends them when it answers again", async () => {
    const { result } = renderHookInACache(() => useRecentSearches());

    await waitFor(() => {
      expect(result.current.searches.map((one) => one.words)).toEqual(["dune"]);
    });

    isOnline = false;

    await act(async () => {
      result.current.remember(" heat ");
      result.current.forget("dune");
      await Promise.resolve();
    });

    await waitFor(() => {
      expect(result.current.searches.map((one) => one.words)).toEqual(["heat"]);
    });
    expect(keptRecentSearches("pat").waiting).toHaveLength(2);

    isOnline = true;

    await act(async () => {
      result.current.remember("heat");
      await Promise.resolve();
    });

    await waitFor(() => {
      expect(keptRecentSearches("pat").waiting).toEqual([]);
    });
    expect(held.map((one) => one.words)).toEqual(["heat"]);
  });

  it("never shows one profile what another searched for", () => {
    isOnline = false;

    const first = renderHookInACache(() => useRecentSearches());

    act(() => {
      first.result.current.remember("heat");
    });

    watching.profileId = "sam";

    expect(renderHookInACache(() => useRecentSearches()).result.current.searches).toEqual([]);
  });
});

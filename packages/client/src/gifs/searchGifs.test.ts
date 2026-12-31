import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { forgetPlatform, installPlatform } from "@ValenceClient/platform/installPlatform";
import { aFakePlatform } from "@ValenceClient/testing/aFakePlatform";
import { searchGifs } from "@ValenceClient/gifs/searchGifs";

const fetchMock = vi.fn((_url: string, _init?: RequestInit) =>
  Promise.resolve(Response.json({ gifs: [], hasMore: false })),
);

beforeEach(() => {
  installPlatform(aFakePlatform());
  fetchMock.mockClear();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  forgetPlatform();
  vi.unstubAllGlobals();
});

describe("searchGifs", () => {
  it("asks for what was typed, trimmed, on the page asked for", async () => {
    await searchGifs("  hello ", 2);

    const asked = new URL(String(fetchMock.mock.calls[0]?.[0]), "https://valence.local");

    expect(asked.pathname).toBe("/api/gifs");
    expect(asked.searchParams.get("q")).toBe("hello");
    expect(asked.searchParams.get("page")).toBe("2");
  });

  it("asks for what is trending when nothing was typed", async () => {
    await expect(searchGifs("")).resolves.toEqual({ gifs: [], hasMore: false });

    const asked = new URL(String(fetchMock.mock.calls[0]?.[0]), "https://valence.local");

    expect(asked.searchParams.has("q")).toBe(false);
  });
});

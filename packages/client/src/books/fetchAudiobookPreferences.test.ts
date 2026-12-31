import { afterEach, describe, expect, it, vi } from "vitest";
import { aServerAnswering } from "@ValenceClient/testing/aServerAnswering";
import {
  fetchAudiobookPreferences,
  followAudiobooks,
  hideAudiobooks,
} from "@ValenceClient/books/fetchAudiobookPreferences";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchAudiobookPreferences", () => {
  it("reads what this profile follows and has hidden", async () => {
    aServerAnswering({ follows: [], hidden: [] });

    await expect(fetchAudiobookPreferences()).resolves.toEqual({ follows: [], hidden: [] });
  });
});

describe("followAudiobooks", () => {
  it("follows by sending what is followed, and stops by its kind and key", async () => {
    const fetchMock = aServerAnswering(null, 204);
    const follow = { kind: "series", key: "S/1", name: "Mistborn" } as const;

    await expect(followAudiobooks(follow, true)).resolves.toBe(true);
    await expect(followAudiobooks(follow, false)).resolves.toBe(true);

    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/books/discover/follows");
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({
      method: "PUT",
      body: JSON.stringify(follow),
    });
    expect(fetchMock.mock.calls[1]?.[0]).toBe("/api/books/discover/follows/series/S%2F1");
    expect(fetchMock.mock.calls[1]?.[1]).toMatchObject({ method: "DELETE" });
  });
});

describe("hideAudiobooks", () => {
  it("hides and unhides, saying whether the server agreed", async () => {
    const fetchMock = aServerAnswering(null, 500);
    const hidden = { kind: "genre", key: "romance", name: "Romance" } as const;

    await expect(hideAudiobooks(hidden, true)).resolves.toBe(false);
    await expect(hideAudiobooks(hidden, false)).resolves.toBe(false);

    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/books/discover/hidden");
    expect(fetchMock.mock.calls[1]?.[0]).toBe("/api/books/discover/hidden/genre/romance");
  });

  it("says no where the server cannot be reached", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new Error("offline"))),
    );

    await expect(hideAudiobooks({ kind: "book", key: "B1", name: "A Book" }, true)).resolves.toBe(
      false,
    );
  });
});

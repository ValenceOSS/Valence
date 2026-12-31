import { afterEach, describe, expect, it, vi } from "vitest";
import { aServerAnswering } from "@ValenceClient/testing/aServerAnswering";
import { fetchHomePreferences } from "@ValenceClient/home/fetchHomePreferences";

const CHOSEN = { leftOutLibraryIds: [], leftOutGenres: ["Animation"], leftOutSections: [] };

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchHomePreferences", () => {
  it("reads what the profile keeps off its home page", async () => {
    const fetchMock = aServerAnswering(CHOSEN);

    await expect(fetchHomePreferences()).resolves.toEqual(CHOSEN);
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/home-preferences");
  });
});

import { afterEach, describe, expect, it, vi } from "vitest";
import { aServerAnswering } from "@ValenceClient/testing/aServerAnswering";
import {
  fetchAudiobookDiscovery,
  fetchAudiobookRequestKey,
} from "@ValenceClient/books/fetchAudiobookDiscovery";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchAudiobookDiscovery", () => {
  it("reads the shelves of audiobooks to hear next", async () => {
    const fetchMock = aServerAnswering({ shelves: [] });

    await expect(fetchAudiobookDiscovery()).resolves.toEqual({ shelves: [] });
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/books/discover");
  });
});

describe("fetchAudiobookRequestKey", () => {
  it("finds the Open Library work a book is requested by, from its title and author", async () => {
    const fetchMock = aServerAnswering({ openLibraryId: 42 });

    await expect(fetchAudiobookRequestKey("Dune", "Frank Herbert")).resolves.toBe(42);
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      "/api/books/discover/request-key?title=Dune&author=Frank+Herbert",
    );
  });

  it("asks by title alone where nobody is named", async () => {
    const fetchMock = aServerAnswering({ openLibraryId: null });

    await expect(fetchAudiobookRequestKey("Beowulf", null)).resolves.toBeNull();
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/books/discover/request-key?title=Beowulf");
  });
});

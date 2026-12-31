import { waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { anAudiobook } from "@ValenceClient/testing/anAudiobook";
import { renderHookInAnAddress } from "@ValenceScreens/testing/renderHookInAnAddress";
import type { Library } from "@ValenceContracts/schemas/Library";
import { useShelvedBooks } from "@ValenceScreens/books/useShelvedBooks";

const fetchLibrariesMock = vi.hoisted(() => vi.fn());
const fetchBooksMock = vi.hoisted(() => vi.fn());

vi.mock("@ValenceClient/library/fetchLibrary", () => ({
  fetchLibraries: fetchLibrariesMock,
  fetchLibraryItems: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  fetchMediaDetail: vi.fn(),
}));

vi.mock("@ValenceClient/books/fetchBooks", () => ({
  fetchBooks: fetchBooksMock,
  bookCoverUrl: (bookId: string) => `/api/books/${bookId}/cover`,
}));

/**
 * A library on the server.
 *
 * @param id - Which.
 * @param name - What it is called.
 * @param kind - What it holds.
 * @returns The library.
 */
const aLibrary = (id: string, name: string, kind: Library["kind"]): Library => ({
  id,
  name,
  kind,
  path: `/media/${name}`,
  itemCount: 0,
  lastScannedAt: null,
  defaultAudioLanguage: null,
  filesAtOnce: null,
  takesRequests: true,
  requestProfileId: null,
  requestPath: null,
  keepsShowsTogether: true,
  higherProfileAsks: "ask",
  coverShape: "square",
});

const HEARD = aLibrary("ff6da66a-4e1b-43c2-ba99-8aa833a422f2", "Audiobooks", "audiobooks");
const FILMS = aLibrary("ff6da66a-4e1b-43c2-ba99-8aa833a422f3", "Films", "movies");

beforeEach(() => {
  fetchLibrariesMock.mockReset().mockResolvedValue([HEARD, FILMS]);
  fetchBooksMock.mockReset().mockResolvedValue([anAudiobook().book]);
});

describe("useShelvedBooks", () => {
  it("keeps to the libraries of books and gathers what there is to hear on them", async () => {
    const { result } = renderHookInAnAddress(() => useShelvedBooks(null, "heard"));

    await waitFor(() => {
      expect(result.current.books).toHaveLength(1);
    });

    expect(result.current.shelves).toEqual([HEARD]);
    expect(result.current.filled).toEqual([HEARD]);
    expect(result.current.isCounting).toBe(false);
  });

  it("leaves out what there is only to hear when the books to read are wanted", async () => {
    const { result } = renderHookInAnAddress(() => useShelvedBooks(null, "read"));

    await waitFor(() => {
      expect(result.current.isKnown).toBe(true);
    });
    await waitFor(() => {
      expect(result.current.isCounting).toBe(false);
    });

    expect(result.current.books).toHaveLength(0);
    expect(result.current.filled).toEqual([]);
  });
});

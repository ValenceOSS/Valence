import { waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderHookInACache } from "@ValenceClient/testing/renderHookInACache";
import { aLibrary } from "@ValenceClient/testing/aLibrary";
import { anAudiobook } from "@ValenceClient/testing/anAudiobook";
import { fetchLibraries } from "@ValenceClient/library/fetchLibrary";
import { fetchBooks } from "@ValenceClient/books/fetchBooks";
import { useEveryBook } from "@ValenceClient/books/useEveryBook";

vi.mock("@ValenceClient/library/fetchLibrary", () => ({ fetchLibraries: vi.fn() }));
vi.mock("@ValenceClient/books/fetchBooks", () => ({
  fetchBook: vi.fn(),
  fetchBookContents: vi.fn(),
  fetchBookDocument: vi.fn(),
  fetchBooks: vi.fn(),
  fetchReading: vi.fn(),
  fetchReadingProgress: vi.fn(),
  findBooks: vi.fn(),
}));

describe("useEveryBook", () => {
  it("gathers the books of every books library that holds any", async () => {
    const { book } = anAudiobook();

    vi.mocked(fetchLibraries).mockResolvedValue([
      aLibrary({ id: "00000000-0000-4000-8000-0000000000b1", kind: "audiobooks", itemCount: 1 }),
      aLibrary({ id: "00000000-0000-4000-8000-0000000000b2", kind: "books", itemCount: 0 }),
      aLibrary({ id: "00000000-0000-4000-8000-0000000000b3", kind: "music", itemCount: 9 }),
    ]);
    vi.mocked(fetchBooks).mockResolvedValue([book]);

    const { result } = renderHookInACache(() => useEveryBook());

    expect(result.current.isPending).toBe(true);

    await waitFor(() => {
      expect(result.current).toEqual({ books: [book], isPending: false });
    });
    expect(fetchBooks).toHaveBeenCalledTimes(1);
  });
});

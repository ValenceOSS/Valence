import { act, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderHookInACache } from "@ValenceClient/testing/renderHookInACache";
import { useBookStandings } from "@ValenceClient/books/useBookStandings";

const BOOK_ID = "00000000-0000-4000-8000-0000000000b0";

const STANDING = {
  bookId: BOOK_ID,
  status: "paused",
  note: null,
  droppedAt: 0.5,
  updatedAt: "2026-12-08T00:00:00.000Z",
};

const answering = () =>
  vi.fn((path: string, init?: RequestInit) => {
    if (init?.method === "PUT" || init?.method === "DELETE") {
      return Promise.resolve(new Response("{}", { status: 200 }));
    }

    return Promise.resolve(
      Response.json(
        path === "/api/book-standings"
          ? { standings: [STANDING] }
          : path === "/api/listening"
            ? { listenings: [] }
            : { readings: [] },
      ),
    );
  });

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useBookStandings", () => {
  it("reads where each book was left, by book", async () => {
    vi.stubGlobal("fetch", answering());

    const { result } = renderHookInACache(() => useBookStandings());

    await waitFor(() => {
      expect(result.current.standings.get(BOOK_ID)?.status).toBe("paused");
    });
  });

  it("takes a book back up", async () => {
    const fetchMock = answering();

    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHookInACache(() => useBookStandings());

    await act(async () => {
      await result.current.leave(BOOK_ID, null);
    });

    expect(fetchMock).toHaveBeenCalledWith(
      `/api/books/${BOOK_ID}/standing`,
      expect.objectContaining({ method: "DELETE" }),
    );
  });
});

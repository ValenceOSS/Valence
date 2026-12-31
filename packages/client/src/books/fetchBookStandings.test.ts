import { afterEach, describe, expect, it, vi } from "vitest";
import { aServerAnswering } from "@ValenceClient/testing/aServerAnswering";
import { fetchBookStandings } from "@ValenceClient/books/fetchBookStandings";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchBookStandings", () => {
  it("reads where the profile has left its books", async () => {
    const standing = {
      bookId: "00000000-0000-4000-8000-0000000000b0",
      status: "paused",
      note: "later",
      droppedAt: 0.4,
      updatedAt: "2026-12-08T00:00:00.000Z",
    };
    const fetchMock = aServerAnswering({ standings: [standing] });

    await expect(fetchBookStandings()).resolves.toEqual([standing]);
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/book-standings");
  });
});

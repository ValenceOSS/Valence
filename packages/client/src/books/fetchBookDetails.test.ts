import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchBookDetails } from "@ValenceClient/books/fetchBookDetails";

const DETAILS = {
  source: "audible",
  openLibraryId: null,
  overview: "A long way.",
  subjects: [],
  firstPublished: null,
  pages: null,
  publishers: ["Big House"],
  languages: [],
  editions: null,
  rating: { average: 4.5, count: 10 },
  readers: null,
  author: null,
  byAuthor: [],
  alike: [],
};

/**
 * Answers every request with the body given, keeping what was asked.
 *
 * @param body - The answer.
 * @returns What was asked.
 */
const answering = (body: object | null) => {
  const fetchMock = vi.fn<(input: string, init?: RequestInit) => Promise<Response>>(() =>
    Promise.resolve(Response.json(body)),
  );

  vi.stubGlobal("fetch", fetchMock);

  return fetchMock.mock.calls;
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchBookDetails", () => {
  it("asks about a book in the library by its id", async () => {
    const asked = answering(DETAILS);

    expect(await fetchBookDetails({ bookId: "b1" })).toMatchObject({
      source: "audible",
      rating: { average: 4.5, count: 10 },
    });
    expect(asked[0]?.[0]).toBe("/api/book-details?bookId=b1");
  });

  it("asks about any other book by its title, author and whether it is to be heard", async () => {
    const asked = answering(null);

    expect(
      await fetchBookDetails({ title: "Long Way", author: "Ada Writer", isHeard: true }),
    ).toBeNull();
    expect(asked[0]?.[0]).toBe("/api/book-details?title=Long+Way&author=Ada+Writer&heard=true");
  });
});

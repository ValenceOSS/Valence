import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  bookCoverUrl,
  bookPageUrl,
  bookResourceUrl,
  fetchBookContents,
  fetchBookDocument,
  fetchReading,
  findBooks,
  forgetReading,
  saveReadingProgress,
} from "@ValenceClient/books/fetchBooks";

const fetchMock = vi.fn<(input: string, options?: RequestInit) => Promise<Response>>();

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset().mockResolvedValue(new Response(null, { status: 204 }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("bookPageUrl", () => {
  it("names a page, counting from zero as the archive does", () => {
    expect(bookPageUrl("a-book", "a-chapter", 0)).toBe(
      "/api/books/a-book/chapters/a-chapter/pages/0",
    );
  });

  it("asks for the width it will be drawn at, since a page is megabytes of picture", () => {
    expect(bookPageUrl("a-book", "a-chapter", 4, 1080)).toBe(
      "/api/books/a-book/chapters/a-chapter/pages/4?width=1080",
    );
  });

  it("rounds a width, because a screen measured in a browser is rarely whole", () => {
    expect(bookPageUrl("a-book", "a-chapter", 4, 1079.6)).toContain("width=1080");
  });
});

describe("bookResourceUrl", () => {
  it("names a picture inside a book by where it is in the book", () => {
    expect(bookResourceUrl("a-book", "a-chapter", "OEBPS/images/p 1.png")).toBe(
      "/api/books/a-book/chapters/a-chapter/resource?href=OEBPS%2Fimages%2Fp%201.png",
    );
  });
});

describe("bookCoverUrl", () => {
  it("names the cover", () => {
    expect(bookCoverUrl("a-book")).toBe("/api/books/a-book/cover");
  });

  it("names a narrowed copy of the cover", () => {
    expect(bookCoverUrl("a-book", "small")).toBe("/api/books/a-book/cover?size=small");
  });
});

describe("saveReadingProgress", () => {
  it("says where somebody is up to", async () => {
    await saveReadingProgress("a-book", "a-chapter", { pageNumber: 12 });

    const [address, options] = fetchMock.mock.calls[0] ?? [];

    expect(address).toBe("/api/books/a-book/chapters/a-chapter/progress");
    expect(options?.method).toBe("PUT");
    expect(typeof options?.body === "string" ? options.body : "").toContain('"pageNumber":12');
  });

  it("sends no fraction, which is for text that reflows and not for a page", async () => {
    await saveReadingProgress("a-book", "a-chapter", { pageNumber: 12 });

    const sent = fetchMock.mock.calls[0]?.[1]?.body;

    expect(typeof sent === "string" ? sent : "").toContain('"fraction":null');
  });

  it("says when that was the last page", async () => {
    await saveReadingProgress("a-book", "a-chapter", { pageNumber: 193 }, true);

    const sent = fetchMock.mock.calls[0]?.[1]?.body;

    expect(typeof sent === "string" ? sent : "").toContain('"isFinished":true');
  });

  it("does not throw when the server cannot be reached, since a turn should not stutter", async () => {
    fetchMock.mockRejectedValue(new Error("offline"));

    expect(await saveReadingProgress("a-book", "a-chapter", { pageNumber: 12 })).toBe(false);
  });

  it("says so when the server refused it", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 404 }));

    expect(await saveReadingProgress("a-book", "a-chapter", { pageNumber: 12 })).toBe(false);
  });
});

describe("saveReadingProgress in text that reflows", () => {
  it("says how far through somebody is, and no page", async () => {
    await saveReadingProgress("a-book", "a-chapter", { fraction: 0.25 });

    const sent = fetchMock.mock.calls[0]?.[1]?.body;

    expect(typeof sent === "string" ? sent : "").toContain('"fraction":0.25');
    expect(typeof sent === "string" ? sent : "").toContain('"pageNumber":null');
  });
});

describe("fetchBookContents", () => {
  it("reads how a book is divided", async () => {
    const contents = { parts: [{ size: 10 }], contents: [] };

    fetchMock.mockResolvedValue(new Response(JSON.stringify(contents), { status: 200 }));

    expect(await fetchBookContents("a-book", "a-chapter")).toEqual(contents);
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/books/a-book/chapters/a-chapter/contents");
  });

  it("says nothing for a book that does not reflow", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 404 }));

    expect(await fetchBookContents("a-book", "a-chapter")).toBeNull();
  });
});

describe("fetchBookDocument", () => {
  it("reads one part of a book as text", async () => {
    fetchMock.mockResolvedValue(new Response("<p>Hello</p>", { status: 200 }));

    expect(await fetchBookDocument("a-book", "a-chapter", 3)).toBe("<p>Hello</p>");
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      "/api/books/a-book/chapters/a-chapter/document?part=3",
    );
  });

  it("says nothing of a part the book does not have", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 404 }));

    expect(await fetchBookDocument("a-book", "a-chapter", 9)).toBeNull();
  });

  it("says so when the server fails", async () => {
    fetchMock.mockResolvedValue(new Response("", { status: 500 }));

    await expect(fetchBookDocument("a-book", "a-chapter", 0)).rejects.toThrow();
  });
});

describe("findBooks", () => {
  it("looks for books by what was typed, across every library", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ books: [] }), { status: 200 }));

    await findBooks({ search: "austen", limit: 20 });

    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/books?search=austen&limit=20");
  });

  it("asks for books by id", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ books: [] }), { status: 200 }));

    await findBooks({ ids: ["a", "b"] });

    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/books?ids=a%2Cb");
  });
});

describe("fetchReading", () => {
  it("reads what somebody has been reading", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ readings: [] }), { status: 200 }));

    await expect(fetchReading()).resolves.toEqual([]);
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/reading");
  });
});

describe("forgetReading", () => {
  it("forgets one book", async () => {
    await expect(forgetReading("a-book")).resolves.toBe(true);
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/books/a-book/progress");
    expect(fetchMock.mock.calls[0]?.[1]?.method).toBe("DELETE");
  });

  it("forgets every book", async () => {
    await forgetReading();

    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/reading");
  });
});

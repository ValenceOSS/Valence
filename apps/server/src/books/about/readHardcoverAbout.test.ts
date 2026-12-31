import { describe, expect, it, vi } from "vitest";
import { readHardcoverAbout } from "@ValenceServer/books/about/readHardcoverAbout";

const BOOK = {
  id: 7,
  title: "The Long Way Home",
  description: "A long way.",
  rating: "4.12",
  ratings_count: 88,
  release_year: 2019,
  pages: 320,
  cached_tags: { Genre: [{ tag: "Fiction" }, { tag: "Literary" }] },
  contributions: [
    { contribution: "Narrator", author: { id: 4, name: "Sam Reader", image: null } },
    {
      contribution: "Author",
      author: {
        id: 3,
        name: "Ada Writer",
        bio: "Ada writes.",
        born_year: 1970,
        death_year: null,
        books_count: 9,
        image: { url: "https://images.example/ada.jpg" },
      },
    },
    { contribution: "Narrator", author: { id: 4, name: "Sam Reader", image: null } },
  ],
};

/**
 * A fetch that answers Hardcover's search, books and by-author questions, by what each asks: the
 * search finding the titles given, by the authors given, and the books asked for by id.
 *
 * @param books - The books it holds.
 * @param hits - What its search finds, as title and authors.
 * @returns The fetch.
 */
const hardcoverHolding = (
  books: readonly { id: number; title: string }[],
  hits: readonly { id: number; title: string; authors: string[] }[],
) =>
  vi.fn((_url: string | URL | Request, init?: RequestInit) => {
    const body = typeof init?.body === "string" ? init.body : "";

    return Promise.resolve(
      Response.json(
        body.includes("query Search")
          ? {
              data: {
                search: {
                  results: {
                    hits: hits.map((hit) => ({
                      document: { id: String(hit.id), title: hit.title, author_names: hit.authors },
                    })),
                  },
                },
              },
            }
          : body.includes("query ByAuthor")
            ? {
                data: {
                  books: [
                    { id: 8, title: "Another Road", release_year: 2021, image: { url: null } },
                    { id: 7, title: "The Long Way Home", release_year: 2019, image: null },
                  ],
                },
              }
            : {
                data: {
                  books: books.filter((one) => body.includes(`"ids":[${one.id.toString()}]`)),
                },
              },
      ),
    );
  });

describe("readHardcoverAbout", () => {
  it("reads the book of that title, or its longer form, by that author, with their life and other books", async () => {
    const fetcher = hardcoverHolding(
      [{ ...BOOK, id: 9, title: "Something Else" }, BOOK],
      [
        { id: 9, title: "Something Else", authors: ["Ada Writer"] },
        { id: 7, title: "The Long Way Home, or Back Again", authors: ["A. Writer"] },
      ],
    );
    const about = await readHardcoverAbout(fetcher, "key", {
      title: "Long Way Home",
      author: "Ada Writer",
    });

    expect(about).toMatchObject({
      source: "hardcover",
      overview: "A long way.",
      subjects: ["Fiction", "Literary"],
      firstPublished: 2019,
      pages: 320,
      rating: { average: 4.12, count: 88 },
      author: { name: "Ada Writer", bio: "Ada writes.", born: "1970", died: null, workCount: 9 },
      alike: [],
    });
    expect(about?.byAuthor).toEqual([
      expect.objectContaining({ id: "hardcover:8", title: "Another Road", subtitle: "Ada Writer" }),
    ]);
  });

  it("knows nothing of a book it has none of, by that title and that author", async () => {
    const fetcher = hardcoverHolding(
      [BOOK],
      [
        { id: 9, title: "Something Else", authors: ["Ada Writer"] },
        { id: 7, title: "The Long Way Home", authors: ["Pat Other"] },
      ],
    );

    expect(
      await readHardcoverAbout(fetcher, "key", { title: "Long Way Home", author: "Ada Writer" }),
    ).toBeNull();
  });
});

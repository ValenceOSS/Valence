import { describe, expect, it, vi } from "vitest";
import { readAudibleAbout } from "@ValenceServer/books/about/readAudibleAbout";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";

const MARKET = { host: "api.audible.co.uk", language: "english" };

/**
 * A product as Audible gives it.
 *
 * @param asin - Its ASIN.
 * @param title - Its title.
 * @param author - Who wrote it.
 * @returns The product.
 */
const product = (asin: string, title: string, author = "Ada Writer") => ({
  asin,
  title,
  authors: [{ name: author, asin: author === "Ada Writer" ? "A1" : null }],
  publisher_name: "Big House",
  publisher_summary: "<p>A long way.</p>",
  language: "english",
  release_date: "2020-05-01",
  content_delivery_type: "SinglePartBook",
  product_images: { "500": `https://images.example/${asin}.jpg` },
  category_ladders: [{ ladder: [{ name: "Fiction" }, { name: "Literary" }] }],
  rating: { overall_distribution: { display_average_rating: "4.3", num_ratings: 120 } },
});

/**
 * A web that answers Audible and Audnexus as given, by what each address asks for.
 *
 * @param answers - What to answer, by a part of the address.
 * @returns The web and what it was asked.
 */
const webAnswering = (answers: Readonly<Record<string, JsonValue>>) => {
  const json = vi.fn((url: string): Promise<JsonValue | null> => {
    const key = Object.keys(answers).find((part) => url.includes(part));

    return Promise.resolve(key === undefined ? null : (answers[key] ?? null));
  });
  const web: MusicWeb = {
    json,
    bytes: () => Promise.resolve(null),
    text: () => Promise.resolve(null),
  };

  return { web, json };
};

const ANSWERS = {
  "/products/B1?": { product: product("B1", "The Long Way Home") },
  "author=Ada": {
    products: [
      product("B1", "The Long Way Home"),
      product("B2", "Another Road"),
      product("B3", "Another Road (Unabridged)"),
      { ...product("B4", "Otro Camino"), language: "spanish" },
    ],
  },
  "/sims?": { similar_products: [product("B9", "Somebody Else’s Book", "Pat Other")] },
  "audnex.us/authors/A1": {
    name: "Ada Writer",
    description: "<p>Ada writes.</p>",
    image: "https://images.example/ada.jpg",
  },
};

describe("readAudibleAbout", () => {
  it("reads a book by its ASIN, with its rating, its author’s life, their other books and those like it", async () => {
    const { web } = webAnswering(ANSWERS);
    const about = await readAudibleAbout(web, MARKET, {
      asin: "B1",
      title: "Long Way Home",
      author: "Ada Writer",
    });

    expect(about).toMatchObject({
      source: "audible",
      openLibraryId: null,
      overview: "A long way.",
      subjects: ["Fiction", "Literary"],
      publishers: ["Big House"],
      languages: ["English"],
      rating: { average: 4.3, count: 120 },
      author: {
        name: "Ada Writer",
        bio: "Ada writes.",
        photoUrl: "https://images.example/ada.jpg",
      },
    });
    expect(about?.byAuthor.map((one) => one.id)).toEqual(["asin:B2"]);
    expect(about?.alike).toEqual([
      expect.objectContaining({ kind: "book", id: "asin:B9", subtitle: "Pat Other", year: 2020 }),
    ]);
  });

  it("asks Audible for the whole description, not only the few lines it shows in a list", async () => {
    const { web, json } = webAnswering(ANSWERS);

    await readAudibleAbout(web, MARKET, {
      asin: "B1",
      title: "Long Way Home",
      author: "Ada Writer",
    });

    expect(json.mock.calls.some(([url]) => url.includes("product_extended_attrs"))).toBe(true);
  });

  it("asks Audnexus in the region of the household’s own store", async () => {
    const { web, json } = webAnswering(ANSWERS);

    await readAudibleAbout(web, MARKET, { asin: "B1", title: "x", author: null });

    expect(json.mock.calls.some(([url]) => url.includes("authors/A1?region=uk"))).toBe(true);
  });

  it("finds a book by its title and author, taking only a recording of the same title", async () => {
    const { web } = webAnswering({
      "title=": { products: [product("B7", "Something Else"), product("B1", "The Long Way Home")] },
    });

    expect(
      (
        await readAudibleAbout(web, MARKET, {
          asin: null,
          title: "Long Way Home",
          author: "Ada Writer",
        })
      )?.publishers,
    ).toEqual(["Big House"]);
  });

  it("knows nothing of a book Audible does not have", async () => {
    const { web } = webAnswering({ "title=": { products: [product("B7", "Something Else")] } });

    expect(
      await readAudibleAbout(web, MARKET, { asin: null, title: "Long Way Home", author: null }),
    ).toBeNull();
  });
});

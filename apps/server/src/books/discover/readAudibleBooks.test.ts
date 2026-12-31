import { describe, expect, it } from "vitest";
import { aWebThatAnswers } from "@ValenceServer/testing/aWebThatAnswers";
import { readAudibleBooks } from "@ValenceServer/books/discover/readAudibleBooks";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";

const UK = { host: "api.audible.co.uk", language: "english" };

const aProduct = (overrides: Record<string, JsonValue> = {}) => ({
  asin: "B001",
  title: "The Final Empire",
  authors: [{ name: "Brandon Sanderson" }],
  narrators: [{ name: "Michael Kramer" }],
  runtime_length_min: 1490,
  format_type: "unabridged",
  language: "english",
  release_date: "2009-01-01",
  content_delivery_type: "MultiPartBook",
  series: [{ asin: "S1", title: "Mistborn", sequence: "1" }],
  product_images: { "500": "https://example.test/cover.jpg" },
  category_ladders: [
    { ladder: [{ name: "Sci-Fi & Fantasy" }, { name: "Fantasy" }, { name: "Epic" }] },
  ],
  ...overrides,
});

describe("readAudibleBooks", () => {
  it("reads a store’s books: who wrote and reads them, their series, length, cover and genres", async () => {
    const web = aWebThatAnswers({ "catalog/products?": { products: [aProduct()] } });

    await expect(readAudibleBooks(web, { market: UK, title: "Mistborn" })).resolves.toEqual([
      {
        asin: "B001",
        title: "The Final Empire",
        authors: ["Brandon Sanderson"],
        narrators: ["Michael Kramer"],
        series: { asin: "S1", name: "Mistborn", position: "1" },
        releaseDate: "2009-01-01",
        runtimeMinutes: 1490,
        coverUrl: "https://example.test/cover.jpg",
        genres: ["Sci-Fi & Fantasy", "Fantasy"],
      },
    ]);
    expect(web.json.mock.calls[0]?.[0]).toContain(
      "https://api.audible.co.uk/1.0/catalog/products?",
    );
    expect(web.json.mock.calls[0]?.[0]).toContain("title=Mistborn");
  });

  it("asks for best sellers, by narrator, by author and by asin when told to", async () => {
    const web = aWebThatAnswers({ "catalog/products?": { products: [] } });

    await readAudibleBooks(web, {
      market: UK,
      author: "A",
      narrator: "N",
      asins: ["B1", "B2"],
      order: "bestSellers",
      limit: 5,
    });

    const asked = new URL(web.json.mock.calls[0]?.[0] ?? "");

    expect(asked.searchParams.get("author")).toBe("A");
    expect(asked.searchParams.get("narrator")).toBe("N");
    expect(asked.searchParams.get("asins")).toBe("B1,B2");
    expect(asked.searchParams.get("products_sort_by")).toBe("BestSellers");
    expect(asked.searchParams.get("num_results")).toBe("5");
  });

  it("leaves out abridged books, dramatisations, what is not a book and other languages", async () => {
    const web = aWebThatAnswers({
      "catalog/products?": {
        products: [
          aProduct({ asin: "abridged", format_type: "abridged" }),
          aProduct({ asin: "drama", title: "Mistborn (Dramatized Adaptation)" }),
          aProduct({ asin: "podcast", content_delivery_type: "Periodical" }),
          aProduct({ asin: "german", language: "german" }),
          aProduct({ asin: "kept" }),
          null,
        ],
      },
    });

    const read = await readAudibleBooks(web, { market: UK });

    expect(read.map((book) => book.asin)).toEqual(["kept"]);
  });

  it("prefers the series a book is numbered in, and leaves out what it does not say", async () => {
    const web = aWebThatAnswers({
      "catalog/products?": {
        products: [
          aProduct({
            series: [
              { asin: "S0", title: "Cosmere", sequence: "" },
              { asin: "S1", title: "Mistborn", sequence: "1" },
            ],
            runtime_length_min: 0,
            product_images: null,
            category_ladders: null,
          }),
          aProduct({ asin: "B2", series: [{ asin: "S3", title: "Loose", sequence: null }] }),
          aProduct({ asin: "B3", series: null }),
        ],
      },
    });

    const [first, second, third] = await readAudibleBooks(web, { market: UK });

    expect(first?.series).toEqual({ asin: "S1", name: "Mistborn", position: "1" });
    expect(first?.runtimeMinutes).toBeNull();
    expect(first?.coverUrl).toBeNull();
    expect(first?.genres).toEqual([]);
    expect(second?.series).toEqual({ asin: "S3", name: "Loose", position: null });
    expect(third?.series).toBeNull();
  });

  it("reads nothing from an answer that is not a list of products", async () => {
    await expect(readAudibleBooks(aWebThatAnswers({}), { market: UK })).resolves.toEqual([]);
  });
});

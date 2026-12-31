import { describe, expect, it, vi } from "vitest";
import { readAudibleMatches } from "@ValenceServer/books/matching/readAudibleMatches";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";

const MARKET = { host: "api.audible.co.uk", language: "english" };

const PRODUCT = {
  asin: "B000000001",
  title: "The Long Way Home",
  subtitle: "A Novel",
  authors: [{ name: "Ada Writer" }],
  narrators: [{ name: "Sam Reader" }],
  publisher_name: "Big House",
  publisher_summary: "<p>First <b>line</b>.</p><p>Second &amp; last.</p>",
  language: "english",
  release_date: "2020-05-04",
  runtime_length_min: 600,
  format_type: "unabridged",
  content_delivery_type: "MultiPartBook",
  series: [{ title: "Roads", sequence: "2" }],
  product_images: { "500": "https://images.example/cover.jpg" },
  category_ladders: [{ ladder: [{ name: "Fiction" }, { name: "Adventure" }] }],
};

/**
 * A way out to the web that answers every question with what it is given.
 *
 * @param answer - What every question is answered with.
 * @returns The way out, and what it was asked.
 */
const webAnswering = (answer: JsonValue) => {
  const json = vi.fn((_url: string): Promise<JsonValue | null> => Promise.resolve(answer));
  const web: MusicWeb = {
    json,
    bytes: () => Promise.resolve(null),
    text: () => Promise.resolve(null),
  };

  return { web, json };
};

describe("readAudibleMatches", () => {
  it("reads each recording with what a match can take from it", async () => {
    const { web } = webAnswering({ products: [PRODUCT] });

    expect(await readAudibleMatches(web, MARKET, { title: "Long Way Home" })).toEqual([
      {
        source: "audible",
        id: "B000000001",
        asin: "B000000001",
        title: "The Long Way Home",
        subtitle: "A Novel",
        authors: ["Ada Writer"],
        narrators: ["Sam Reader"],
        series: { name: "Roads", position: 2 },
        year: 2020,
        runtimeSeconds: 36_000,
        language: "English",
        publisher: "Big House",
        coverUrl: "https://images.example/cover.jpg",
        isAbridged: false,
        overview: "First line.\nSecond & last.",
        genres: ["Fiction", "Adventure"],
      },
    ]);
  });

  it("searches the household’s own store by what it was given", async () => {
    const { web, json } = webAnswering({ products: [] });

    await readAudibleMatches(web, MARKET, { title: "Long Way", narrator: "Sam Reader" });

    const asked = new URL(json.mock.calls[0]?.[0] ?? "");

    expect(asked.host).toBe("api.audible.co.uk");
    expect(asked.searchParams.get("title")).toBe("Long Way");
    expect(asked.searchParams.get("narrator")).toBe("Sam Reader");
    expect(asked.searchParams.has("author")).toBe(false);
  });

  it("searches by any words typed, as Audible’s own search box does", async () => {
    const { web, json } = webAnswering({ products: [] });

    await readAudibleMatches(web, MARKET, { keywords: "Long Way Sam Reader" });

    expect(new URL(json.mock.calls[0]?.[0] ?? "").searchParams.get("keywords")).toBe(
      "Long Way Sam Reader",
    );
  });

  it("reads one recording by its ASIN", async () => {
    const { web, json } = webAnswering({ product: PRODUCT });

    expect(await readAudibleMatches(web, MARKET, { asin: "B000000001" })).toHaveLength(1);
    expect(json.mock.calls[0]?.[0]).toContain("/catalog/products/B000000001?");
  });

  it("asks for the whole description, not only the few lines Audible shows in a list", async () => {
    const { web, json } = webAnswering({ product: PRODUCT });

    await readAudibleMatches(web, MARKET, { asin: "B000000001" });

    expect(json.mock.calls[0]?.[0]).toContain("product_extended_attrs");
  });

  it("keeps abridged recordings, marked, and leaves out what is not a book", async () => {
    const { web } = webAnswering({
      products: [
        { ...PRODUCT, format_type: "abridged" },
        { ...PRODUCT, asin: "P1", content_delivery_type: "Podcast" },
      ],
    });

    expect(await readAudibleMatches(web, MARKET, { title: "x" })).toMatchObject([
      { isAbridged: true },
    ]);
  });

  it("asks nothing where nothing was given to search by", async () => {
    const { web, json } = webAnswering({ products: [PRODUCT] });

    expect(await readAudibleMatches(web, MARKET, { title: "  " })).toEqual([]);
    expect(json).not.toHaveBeenCalled();
  });
});

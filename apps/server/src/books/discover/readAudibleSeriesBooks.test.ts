import { describe, expect, it } from "vitest";
import { aWebThatAnswers } from "@ValenceServer/testing/aWebThatAnswers";
import { readAudibleSeriesBooks } from "@ValenceServer/books/discover/readAudibleSeriesBooks";

const US = { host: "api.audible.com", language: "english" };

const aBook = (asin: string, title: string) => ({ asin, title, authors: [], narrators: [] });

describe("readAudibleSeriesBooks", () => {
  it("reads a series’ books in order, each once, placed in the series", async () => {
    const web = aWebThatAnswers({
      "products/S1?": {
        product: {
          title: "Mistborn",
          relationships: [
            { asin: "B2", relationship_to_product: "child", sequence: "2" },
            { asin: "B1", relationship_to_product: "child", sequence: "1" },
            { asin: "B1b", relationship_to_product: "child", sequence: "1" },
            { asin: "X", relationship_to_product: "parent", sequence: null },
            { asin: "B9", relationship_to_product: "child", sequence: "" },
          ],
        },
      },
      "catalog/products?": {
        products: [
          aBook("B1", "The Final Empire"),
          aBook("B1b", "The Final Empire (Other Edition)"),
          aBook("B2", "The Well of Ascension"),
          aBook("B9", "Secret History"),
        ],
      },
    });

    const read = await readAudibleSeriesBooks(web, US, "S1");

    expect(read.map((book) => [book.title, book.series?.position])).toEqual([
      ["The Final Empire", "1"],
      ["The Well of Ascension", "2"],
      ["Secret History", null],
    ]);
    expect(read[0]?.series).toEqual({ asin: "S1", name: "Mistborn", position: "1" });
  });

  it("reads nothing of a series Audible does not answer for", async () => {
    await expect(readAudibleSeriesBooks(aWebThatAnswers({}), US, "S1")).resolves.toEqual([]);
  });
});

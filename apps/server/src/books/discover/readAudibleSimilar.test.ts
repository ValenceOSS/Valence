import { describe, expect, it } from "vitest";
import { aWebThatAnswers } from "@ValenceServer/testing/aWebThatAnswers";
import { readAudibleSimilar } from "@ValenceServer/books/discover/readAudibleSimilar";

const US = { host: "api.audible.com", language: "english" };

describe("readAudibleSimilar", () => {
  it("reads the books Audible says are like one", async () => {
    const web = aWebThatAnswers({
      "/sims?": { similar_products: [{ asin: "B2" }, { asin: "B3" }] },
      "catalog/products?": {
        products: [
          { asin: "B2", title: "Two", authors: [], narrators: [] },
          { asin: "B3", title: "Three", authors: [], narrators: [] },
        ],
      },
    });

    const read = await readAudibleSimilar(web, US, "B1");

    expect(read.map((book) => book.title)).toEqual(["Two", "Three"]);
    expect(web.json.mock.calls[0]?.[0]).toContain("/products/B1/sims?");
    expect(web.json.mock.calls[1]?.[0]).toContain("asins=B2%2CB3");
  });

  it("asks for nothing more where nothing is like it", async () => {
    const web = aWebThatAnswers({ "/sims?": { similar_products: [] } });

    await expect(readAudibleSimilar(web, US, "B1")).resolves.toEqual([]);
    expect(web.json).toHaveBeenCalledTimes(1);
  });
});

import { describe, expect, it } from "vitest";
import { GifSearchSchema } from "@ValenceContracts/schemas/Gif";

describe("GIFs to choose a picture from", () => {
  it("starts a search on its first page with nothing typed", () => {
    expect(GifSearchSchema.parse({})).toEqual({ q: "", page: 1 });
  });

  it("reads the page from the address as a number, refusing one far past the end", () => {
    expect(GifSearchSchema.parse({ q: " hi ", page: "3" })).toEqual({ q: "hi", page: 3 });
    expect(() => GifSearchSchema.parse({ page: "400" })).toThrow();
  });
});

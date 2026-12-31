import { describe, expect, it } from "vitest";
import { audibleMarketOf } from "@ValenceServer/books/discover/audibleMarketOf";

describe("audibleMarketOf", () => {
  it("reads the store of the server’s country, in its language", () => {
    expect(audibleMarketOf("GB")).toEqual({ host: "api.audible.co.uk", language: "english" });
    expect(audibleMarketOf("de")).toEqual({ host: "api.audible.de", language: "german" });
  });

  it("reads the American store for a country Audible has none for", () => {
    expect(audibleMarketOf("ZZ")).toEqual({ host: "api.audible.com", language: "english" });
  });
});

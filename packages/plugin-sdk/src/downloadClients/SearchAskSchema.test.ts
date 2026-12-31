import { describe, expect, it } from "vitest";
import { SearchAskSchema } from "@ValenceSDK/downloadClients/SearchAskSchema";

describe("SearchAskSchema", () => {
  it("refuses a search for anything a client cannot look for", () => {
    expect(
      SearchAskSchema.safeParse({ mode: "movie", query: "Arrival", artist: null, album: null })
        .success,
    ).toBe(false);
  });
});

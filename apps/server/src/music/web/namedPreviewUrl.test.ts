import { describe, expect, it } from "vitest";
import { namedPreviewUrl } from "@ValenceServer/music/web/namedPreviewUrl";

describe("namedPreviewUrl", () => {
  it("names the song, and its record where that is known", () => {
    expect(
      namedPreviewUrl({ title: "Rein Me In", artist: "Sam Fender & Olivia Dean", album: null }),
    ).toBe(
      "/api/music/catalogue/named-previews?title=Rein+Me+In&artist=Sam+Fender+%26+Olivia+Dean",
    );
    expect(namedPreviewUrl({ title: "Glue", artist: "Bicep", album: "Bicep" })).toBe(
      "/api/music/catalogue/named-previews?title=Glue&artist=Bicep&album=Bicep",
    );
  });
});

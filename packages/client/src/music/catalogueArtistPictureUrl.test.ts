import { describe, expect, it } from "vitest";
import { catalogueArtistPictureUrl } from "@ValenceClient/music/catalogueArtistPictureUrl";

describe("catalogueArtistPictureUrl", () => {
  it("asks for the artist by name", () => {
    expect(catalogueArtistPictureUrl("Wham!")).toBe(
      "/api/music/catalogue/artists/picture?name=Wham%21",
    );
  });
});

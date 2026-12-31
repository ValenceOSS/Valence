import { describe, expect, it } from "vitest";
import { artistPictureUrl } from "@ValenceServer/requests/musicBrainz/artistPictureUrl";

describe("artistPictureUrl", () => {
  it("asks this server for the artist’s picture by name", () => {
    expect(artistPictureUrl("Pink Floyd")).toBe(
      "/api/music/catalogue/artists/picture?name=Pink+Floyd",
    );
  });

  it("names the record whose cover stands in where there is one", () => {
    expect(artistPictureUrl("Pink Floyd", "rg-1")).toBe(
      "/api/music/catalogue/artists/picture?name=Pink+Floyd&cover=rg-1",
    );
  });

  it("carries their Apple Music id where it is known, so their page is read directly", () => {
    expect(artistPictureUrl("Drake", null, "10")).toBe(
      "/api/music/catalogue/artists/picture?name=Drake&apple=10",
    );
  });
});

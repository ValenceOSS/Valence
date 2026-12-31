import { describe, expect, it } from "vitest";
import { ChooseArtworkSchema } from "@ValenceContracts/schemas/ArtworkChoice";

const option = {
  url: "https://image.tmdb.org/t/p/original/a.png",
  previewUrl: "https://image.tmdb.org/t/p/w300/a.png",
  language: "en",
  width: 1000,
  height: 400,
  votes: 3,
};

describe("ChooseArtworkSchema", () => {
  it("asks for an address, the catalogue’s or one of a picture kept on the server", () => {
    expect(ChooseArtworkSchema.safeParse({ url: "" }).success).toBe(false);
    expect(ChooseArtworkSchema.safeParse({ url: option.url }).success).toBe(true);
    expect(ChooseArtworkSchema.safeParse({ url: "valence-disk:L2EuanBn" }).success).toBe(true);
  });
});

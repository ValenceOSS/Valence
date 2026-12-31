import { describe, expect, it } from "vitest";
import { aCatalogueTitle } from "@ValenceClient/testing/aCatalogueTitle";
import { albumsByTheArtist } from "@ValenceClient/requests/albumsByTheArtist";

/**
 * An album found in the catalogue, credited as given.
 */
const anAlbum = (title: string, subtitle: string | null) =>
  aCatalogueTitle({ kind: "album", id: title, title, subtitle });

describe("albumsByTheArtist", () => {
  it("keeps only albums credited to the artist, not ones sharing a word with them", () => {
    const found = albumsByTheArtist(
      [
        anAlbum("Halo", "Bakar"),
        anAlbum("Samudera (Bakar Jiwa)", "Someone Else"),
        anAlbum("Bi Cinnete Bakar", "Another"),
        anAlbum("Halo Halo", "Halo Halo"),
        anAlbum("Untitled", null),
      ],
      "Bakar",
    );

    expect(found.map((album) => album.title)).toEqual(["Halo"]);
  });

  it("reads the artist forgivingly, and keeps an album they share the credit of", () => {
    const found = albumsByTheArtist(
      [
        anAlbum("Abbey Road", "Beatles"),
        anAlbum("Together", "Bakar & Summer Walker"),
        anAlbum("Björk Live", "Bjork"),
        anAlbum("Bakarbakar", "Bakarbakar"),
      ],
      "The Beatles",
    );

    expect(found.map((album) => album.title)).toEqual(["Abbey Road"]);
    expect(albumsByTheArtist([anAlbum("Together", "Bakar & Summer Walker")], "Bakar")).toHaveLength(
      1,
    );
    expect(albumsByTheArtist([anAlbum("Bakarbakar", "Bakarbakar")], "Bakar")).toHaveLength(0);
    expect(albumsByTheArtist([anAlbum("Björk Live", "Bjork")], "Björk")).toHaveLength(1);
  });
});

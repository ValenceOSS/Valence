import { describe, expect, it } from "vitest";
import { describeWhereItGoes } from "@ValenceScreens/components/AdminArea/components/ReleaseSearchPanel/describeWhereItGoes";

const LIBRARIES = [
  { kind: "music" as const, name: "Albums" },
  { kind: "movies" as const, name: "Films" },
];

describe("describeWhereItGoes", () => {
  it("files a film into the first library of films", () => {
    expect(describeWhereItGoes("movies", LIBRARIES, "valence-films")).toBe(
      "As a film, imported into Films once it’s downloaded.",
    );
  });

  it("says a series has nowhere to go without a library of series", () => {
    expect(describeWhereItGoes("shows", LIBRARIES, "valence-series")).toBe(
      "As a series. There’s no series library to import it into, so it stays in the download client under valence-series.",
    );
  });

  it("files anime into a library of anime", () => {
    expect(
      describeWhereItGoes(
        "anime",
        [...LIBRARIES, { kind: "anime", name: "Anime" }],
        "valence-series",
      ),
    ).toBe("As anime, imported into Anime once it’s downloaded.");
  });

  it("files music and books into their own libraries too", () => {
    expect(describeWhereItGoes("music", LIBRARIES, "valence-music")).toBe(
      "As music, imported into Albums once it’s downloaded.",
    );
    expect(describeWhereItGoes("books", LIBRARIES, "valence-books")).toBe(
      "As a book. There’s no book library to import it into, so it stays in the download client under valence-books.",
    );
  });
});

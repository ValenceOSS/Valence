import { describe, expect, it } from "vitest";
import { homeLibrariesOf } from "@ValenceClient/home/homeLibrariesOf";

describe("homeLibrariesOf", () => {
  it("keeps the libraries of films and programmes, by name", () => {
    expect(
      homeLibrariesOf([
        { id: "shows", name: "Shows", kind: "shows" },
        { id: "music", name: "Music", kind: "music" },
        { id: "anime", name: "Anime", kind: "anime" },
        { id: "films", name: "Films", kind: "movies" },
        { id: "books", name: "Books", kind: "books" },
      ]).map((one) => one.id),
    ).toEqual(["anime", "films", "shows"]);
  });
});

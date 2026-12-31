import { describe, expect, it } from "vitest";
import { aCatalogueTitle } from "@ValenceClient/testing/aCatalogueTitle";
import { albumNamed } from "@ValenceClient/requests/albumNamed";

/**
 * An album found in the catalogue under the title given.
 */
const titled = (title: string) => aCatalogueTitle({ kind: "album", id: title, title });

describe("albumNamed", () => {
  it("takes the album with the same title, however it is written", () => {
    expect(albumNamed([titled("Lover (Live)"), titled("Lover")], "lover")?.id).toBe("Lover");
    expect(albumNamed([titled("Rock & Roll")], "Rock and Roll")?.id).toBe("Rock & Roll");
  });

  it("sets aside what is in brackets where no title is the same", () => {
    expect(
      albumNamed([titled("Reputation"), titled("Bangerz")], "Bangerz (Deluxe Version)")?.id,
    ).toBe("Bangerz");
  });

  it("finds none where no album found is the one named", () => {
    expect(albumNamed([titled("Something Else")], "Midnights")).toBeNull();
    expect(albumNamed([], "Midnights")).toBeNull();
  });
});

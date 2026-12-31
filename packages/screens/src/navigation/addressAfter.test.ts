import { describe, expect, it } from "vitest";
import { placeIn } from "@ValenceClient/navigation/readLocation";
import { addressAfter } from "@ValenceScreens/navigation/addressAfter";

describe("addressAfter", () => {
  it("keeps what a move within a page does not change", () => {
    const place = placeIn("/films", { genre: "Drama" });

    expect(addressAfter(place, { inspecting: "arrival" })).toContain("Drama");
  });

  it("leaves behind what belonged to a page being left", () => {
    const place = placeIn("/films", { genre: "Drama" });

    expect(addressAfter(place, { section: "shows" })).not.toContain("Drama");
  });
});

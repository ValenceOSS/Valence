import { describe, expect, it } from "vitest";
import { PLUS_JAKARTA_SANS_AS_STORED } from "@ValenceContracts/schemas/LetterFont";
import { isColouredByItsPicture } from "@ValenceContracts/functions/isColouredByItsPicture";

describe("isColouredByItsPicture", () => {
  it("colours a profile by an uploaded picture", () => {
    expect(
      isColouredByItsPicture({
        kind: "photo",
        isVideo: false,
        frame: null,
        hasFramedPicture: false,
      }),
    ).toBe(true);
  });

  it("leaves a video’s colour to whoever the profile is", () => {
    expect(
      isColouredByItsPicture({
        kind: "photo",
        isVideo: true,
        frame: null,
        hasFramedPicture: false,
      }),
    ).toBe(false);
  });

  it("leaves the colour of a drawn avatar, an orb and an initial to whoever the profile is", () => {
    expect(isColouredByItsPicture({ kind: "drawn", style: "adventurer", seed: "Sam" })).toBe(false);
    expect(isColouredByItsPicture({ kind: "orb", orb: "glow", params: {}, colours: {} })).toBe(
      false,
    );
    expect(isColouredByItsPicture({ kind: "initial", font: PLUS_JAKARTA_SANS_AS_STORED })).toBe(
      false,
    );
  });
});

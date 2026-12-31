import { describe, expect, it } from "vitest";
import { PLUS_JAKARTA_SANS_AS_STORED } from "@ValenceContracts/schemas/LetterFont";
import { serverAvatarOf } from "@ValenceClient/linking/serverAvatarOf";

describe("serverAvatarOf", () => {
  it("draws the picture its admin gave it, still and unframed", () => {
    expect(serverAvatarOf(true)).toEqual({
      kind: "photo",
      isVideo: false,
      frame: null,
      hasFramedPicture: false,
    });
  });

  it("draws its initial where it has no picture", () => {
    expect(serverAvatarOf(false)).toEqual({ kind: "initial", font: PLUS_JAKARTA_SANS_AS_STORED });
  });
});

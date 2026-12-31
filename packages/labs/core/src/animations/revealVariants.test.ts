import { describe, expect, it } from "vitest";
import { fadeVariants } from "@ValenceLabs/core/animations/fadeVariants";
import { riseVariants } from "@ValenceLabs/core/animations/riseVariants";
import { revealVariants } from "@ValenceLabs/core/animations/revealVariants";

describe("revealVariants", () => {
  it("rises where movement is welcome", () => {
    expect(revealVariants(false)).toBe(riseVariants);
    expect(revealVariants(null)).toBe(riseVariants);
  });

  it("only fades for somebody who asked for less movement", () => {
    expect(revealVariants(true)).toBe(fadeVariants);
  });
});

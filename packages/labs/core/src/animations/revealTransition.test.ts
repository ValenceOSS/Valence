import { describe, expect, it } from "vitest";
import { bounceSpring } from "@ValenceLabs/core/animations/bounceSpring";
import { heavySpring } from "@ValenceLabs/core/animations/heavySpring";
import { spring } from "@ValenceLabs/core/animations/spring";
import { stillTransition } from "@ValenceLabs/core/animations/stillTransition";
import { revealTransition } from "@ValenceLabs/core/animations/revealTransition";

describe("revealTransition", () => {
  it("springs at the weight asked for", () => {
    expect(revealTransition(false)).toBe(spring);
    expect(revealTransition(false, "heavy")).toBe(heavySpring);
    expect(revealTransition(false, "bouncy")).toBe(bounceSpring);
  });

  it("only fades for somebody who asked for less movement", () => {
    expect(revealTransition(true, "heavy")).toBe(stillTransition);
  });
});

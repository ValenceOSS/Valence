import { describe, expect, it } from "vitest";
import { pageVariants } from "@ValenceLanding/components/LandingShell/pageVariants";

describe("pageVariants", () => {
  it("only fades for somebody who asked for less motion", () => {
    const variants = pageVariants(true);

    expect(variants.hidden).toStrictEqual({ opacity: 0 });
    expect(variants.shown).not.toHaveProperty("filter");
  });
});

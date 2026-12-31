import { describe, expect, it } from "vitest";
import { riseDelay } from "@ValenceUI/animations/riseDelay";

describe("riseDelay", () => {
  it("holds the first back not at all, and each after it a step more", () => {
    expect(riseDelay(0)).toEqual({ animationDelay: "0ms" });
    expect(riseDelay(3)).toEqual({ animationDelay: "210ms" });
  });
});

import { describe, expect, it } from "vitest";
import { cornerOf } from "@ValenceLabs/core/animations/cornerOf";

describe("cornerOf", () => {
  it("eases the corner down", () => {
    const el = document.createElement("div");
    el.style.borderTopLeftRadius = "20px";
    document.body.append(el);
    expect(cornerOf(el)).toBe(12);
  });

  it("falls back when there is no corner", () => {
    expect(cornerOf(document.createElement("div"))).toBeCloseTo(8.4);
  });
});

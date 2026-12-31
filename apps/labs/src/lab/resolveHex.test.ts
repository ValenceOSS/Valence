import { describe, expect, it, vi } from "vitest";
import { resolveHex } from "@ValenceLabsSite/lab/resolveHex";

const computed = (color: string) => {
  const style = document.createElement("span").style;
  style.color = color;
  return style;
};

describe("resolveHex", () => {
  it("turns the rgb a token resolves to into hex", () => {
    vi.spyOn(window, "getComputedStyle").mockReturnValue(computed("rgb(51, 102, 153)"));
    expect(resolveHex("accent")).toBe("#336699");
    vi.restoreAllMocks();
  });

  it("hands back a colour it cannot read as it is", () => {
    vi.spyOn(window, "getComputedStyle").mockReturnValue(computed("transparent"));
    expect(resolveHex("nothing", "dark")).toBe("transparent");
    vi.restoreAllMocks();
  });
});

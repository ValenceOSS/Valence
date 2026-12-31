import { describe, expect, it } from "vitest";
import { sideOf } from "@ValenceLabs/core/animations/sideOf";

const trigger = new DOMRect(100, 100, 40, 40);

describe("sideOf", () => {
  it("names the side a popup opened on", () => {
    expect(sideOf(new DOMRect(100, 140, 100, 100), trigger)).toBe("bottom");
    expect(sideOf(new DOMRect(100, 0, 100, 100), trigger)).toBe("top");
    expect(sideOf(new DOMRect(140, 100, 100, 100), trigger)).toBe("right");
    expect(sideOf(new DOMRect(0, 100, 60, 100), trigger)).toBe("left");
  });
});

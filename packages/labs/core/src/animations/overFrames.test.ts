import { describe, expect, it } from "vitest";
import { overFrames } from "@ValenceLabs/core/animations/overFrames";

describe("overFrames", () => {
  it("grows from where the popup covers its trigger", () => {
    const el = document.createElement("div");
    const frames = overFrames(el, new DOMRect(0, 0, 200, 200), new DOMRect(20, 20, 40, 20), 10);
    expect(frames[0]?.clipPath).toBe("inset(20px 140px 160px 20px round 10px)");
    expect(frames[2]?.clipPath).toMatch(/^inset\(0px 0px 0px 0px /u);
    expect(el.style.transformOrigin).toBe("40px 30px");
  });
});

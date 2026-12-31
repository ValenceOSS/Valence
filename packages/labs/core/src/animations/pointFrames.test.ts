import { describe, expect, it } from "vitest";
import { placeAt } from "@ValenceLabs/core/testing/placeAt";
import { pointFrames } from "@ValenceLabs/core/animations/pointFrames";

describe("pointFrames", () => {
  it("grows from the point to the whole popup", () => {
    const el = document.createElement("div");
    placeAt(el, 100, 100, 200, 100);
    const frames = pointFrames(el, 150, 120);
    expect(frames).toHaveLength(3);
    expect(frames[0]?.clipPath).toBe("inset(18px 148px 78px 48px round 4px)");
    expect(frames[2]?.clipPath).toMatch(/^inset\(0px 0px 0px 0px /u);
    expect(el.style.transformOrigin).toBe("50px 20px");
  });
});

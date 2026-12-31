import { describe, expect, it } from "vitest";
import { stillFits } from "@ValenceServer/chapters/stillFits";

describe("stillFits", () => {
  it("keeps chapters for about the same length, or for one that is not known", () => {
    expect(stillFits(1000, 1010)).toBe(true);
    expect(stillFits(1000, 1500)).toBe(false);
    expect(stillFits(0, 1500)).toBe(true);
  });
});

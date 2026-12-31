import { describe, expect, it } from "vitest";
import { snapWidth } from "@ValenceServer/books/snapWidth";

describe("snapWidth", () => {
  it("rounds a window up to the next width kept", () => {
    expect(snapWidth(1171)).toBe(1280);
    expect(snapWidth(1500)).toBe(1920);
  });

  it("keeps a width that is already one of them", () => {
    expect(snapWidth(960)).toBe(960);
  });

  it("draws a narrow window at the narrowest kept", () => {
    expect(snapWidth(1)).toBe(640);
  });

  it("stops at the widest, however wide the screen", () => {
    expect(snapWidth(8000)).toBe(3840);
  });
});

import { afterEach, describe, expect, it, vi } from "vitest";
import { reduceMotion } from "@ValenceLabs/core/testing/reduceMotion";
import { recent } from "@ValenceLabs/core/animations/recent";
import { subClose } from "@ValenceLabs/core/animations/subClose";

afterEach(() => {
  vi.restoreAllMocks();
  recent.clear();
});

describe("subClose", () => {
  it("fades out and remembers where it was", () => {
    const el = document.createElement("div");
    const animate = vi.spyOn(el, "animate");
    subClose(el, "menu");
    expect(recent.get("menu")?.el).toBe(el);
    expect(animate).toHaveBeenCalledWith(
      [
        { opacity: 1, offset: 0.7 },
        { opacity: 0, offset: 1 },
      ],
      expect.objectContaining({ duration: 240 }),
    );
  });

  it("forgets a submenu that was already hidden", () => {
    const el = document.createElement("div");
    el.style.visibility = "hidden";
    subClose(el, "menu");
    expect(recent.has("menu")).toBe(false);
  });

  it("fades faster when motion is reduced", () => {
    reduceMotion();
    const el = document.createElement("div");
    const animate = vi.spyOn(el, "animate");
    subClose(el, "menu");
    expect(animate).toHaveBeenCalledWith(
      [{ opacity: 0, offset: 1 }],
      expect.objectContaining({ duration: 100 }),
    );
  });
});

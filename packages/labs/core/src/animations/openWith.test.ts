import { afterEach, describe, expect, it, vi } from "vitest";
import { reduceMotion } from "@ValenceLabs/core/testing/reduceMotion";
import { openWith } from "@ValenceLabs/core/animations/openWith";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("openWith", () => {
  it("plays the frames it is given on the bounce", () => {
    const el = document.createElement("div");
    const animate = vi.spyOn(el, "animate");
    openWith(el, () => [{ opacity: 0 }, { opacity: 1 }]);
    expect(animate).toHaveBeenCalledWith(
      [{ opacity: 0 }, { opacity: 1 }],
      expect.objectContaining({ duration: 297 }),
    );
  });

  it("only fades when motion is reduced", () => {
    reduceMotion();
    const el = document.createElement("div");
    const animate = vi.spyOn(el, "animate");
    const framesOf = vi.fn(() => []);
    openWith(el, framesOf);
    expect(framesOf).not.toHaveBeenCalled();
    expect(animate).toHaveBeenCalledWith([{ opacity: 0 }, { opacity: 1 }], {
      duration: 140,
      easing: "ease-out",
    });
  });
});

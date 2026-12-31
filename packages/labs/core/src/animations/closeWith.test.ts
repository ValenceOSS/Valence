import { afterEach, describe, expect, it, vi } from "vitest";
import { reduceMotion } from "@ValenceLabs/core/testing/reduceMotion";
import { closeWith } from "@ValenceLabs/core/animations/closeWith";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("closeWith", () => {
  it("plays the frames backwards and fades the items before it lands", () => {
    const el = document.createElement("div");
    const item = document.createElement("div");
    el.append(item);
    const animate = vi.spyOn(el, "animate");
    const fade = vi.spyOn(item, "animate");
    closeWith(el, () => [
      { offset: 0, opacity: 0 },
      { offset: 1, opacity: 1 },
    ]);
    expect(animate.mock.calls[0]?.[0]).toEqual([
      { offset: 0, opacity: 1 },
      { offset: 1, opacity: 0 },
    ]);
    expect(fade).toHaveBeenCalled();
  });

  it("only fades when motion is reduced", () => {
    reduceMotion();
    const el = document.createElement("div");
    const animate = vi.spyOn(el, "animate");
    closeWith(el, () => []);
    expect(animate).toHaveBeenCalledWith(
      [{ opacity: 1 }, { opacity: 0 }],
      expect.objectContaining({ duration: 120 }),
    );
  });
});

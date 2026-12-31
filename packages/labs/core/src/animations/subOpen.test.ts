import { afterEach, describe, expect, it, vi } from "vitest";
import { placeAt } from "@ValenceLabs/core/testing/placeAt";
import { reduceMotion } from "@ValenceLabs/core/testing/reduceMotion";
import { recent } from "@ValenceLabs/core/animations/recent";
import { subOpen } from "@ValenceLabs/core/animations/subOpen";

afterEach(() => {
  vi.restoreAllMocks();
  document.body.replaceChildren();
  recent.clear();
});

describe("subOpen", () => {
  it("slides in from beside its trigger when no sibling was open", () => {
    const el = document.createElement("div");
    const trigger = document.createElement("div");
    placeAt(el, 200, 0, 100, 100);
    placeAt(trigger, 0, 0, 100, 30);
    const animate = vi.spyOn(el, "animate");
    subOpen(el, trigger, "menu");
    expect(animate.mock.calls[0]?.[0]).toEqual([
      expect.objectContaining({ transform: "translateX(-6px)" }),
    ]);
  });

  it("takes over an open sibling", () => {
    const sibling = document.createElement("div");
    sibling.className = "dd-popup";
    sibling.dataset["parent"] = "menu";
    const el = document.createElement("div");
    document.body.append(sibling, el);
    placeAt(sibling, 200, 0, 100, 200);
    placeAt(el, 200, 0, 150, 100);
    const animate = vi.spyOn(el, "animate");
    subOpen(el, document.createElement("div"), "menu");
    expect(sibling.style.visibility).toBe("hidden");
    expect(animate.mock.calls[0]?.[0]).toEqual([
      expect.objectContaining({ transform: "translate(0px, 0px) scale(1, 2)" }),
      expect.objectContaining({ transform: "none" }),
    ]);
  });

  it("only fades when motion is reduced", () => {
    reduceMotion();
    const el = document.createElement("div");
    const animate = vi.spyOn(el, "animate");
    subOpen(el, document.createElement("div"), "menu");
    expect(animate).toHaveBeenCalledWith(
      [{ opacity: 0, offset: 0 }],
      expect.objectContaining({ duration: 120 }),
    );
  });
});

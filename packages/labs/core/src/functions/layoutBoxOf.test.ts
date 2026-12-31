import { afterEach, describe, expect, it, vi } from "vitest";
import { layoutBoxOf } from "@ValenceLabs/core/functions/layoutBoxOf";

/**
 * Gives an element the layout numbers a browser would, which jsdom leaves at nothing.
 *
 * @param element - The element.
 * @param box - Its offsets, size and scroll.
 */
const lay = (
  element: HTMLElement,
  box: { top: number; left: number; width?: number; height?: number; scrollTop?: number },
): void => {
  Object.defineProperties(element, {
    offsetTop: { value: box.top },
    offsetLeft: { value: box.left },
    offsetWidth: { value: box.width ?? 0 },
    offsetHeight: { value: box.height ?? 0 },
  });
  element.scrollTop = box.scrollTop ?? 0;
};

describe("layoutBoxOf", () => {
  afterEach(() => {
    document.body.replaceChildren();
    document.body.removeAttribute("style");
    vi.restoreAllMocks();
  });

  it("adds up the offsets of the element and every parent it is laid out in", () => {
    const parent = document.createElement("div");
    const child = document.createElement("div");

    parent.append(child);
    document.body.append(parent);
    lay(parent, { top: 100, left: 20, scrollTop: 30 });
    lay(child, { top: 10, left: 5, width: 200, height: 40 });
    Object.defineProperty(child, "offsetParent", { value: parent });
    Object.defineProperty(parent, "offsetParent", { value: null });

    expect(layoutBoxOf(child)).toEqual({ top: 80, left: 25, width: 200, height: 40 });
  });

  it("starts from a body fixed in place, below a window’s own bar", () => {
    const lone = document.createElement("div");

    document.body.append(lone);
    document.body.style.position = "fixed";
    lay(lone, { top: 64, left: 24, width: 100, height: 20 });
    Object.defineProperty(lone, "offsetParent", { value: null });
    vi.spyOn(document.body, "getBoundingClientRect").mockReturnValue(new DOMRect(8, 38, 900, 600));

    expect(layoutBoxOf(lone)).toEqual({ top: 102, left: 32, width: 100, height: 20 });
  });

  it("ignores transforms, so a box mid-animation is measured where it will rest", () => {
    const lone = document.createElement("div");

    lone.style.transform = "translateY(50px) scale(0.5)";
    document.body.append(lone);
    lay(lone, { top: 12, left: 8, width: 100, height: 20 });
    Object.defineProperty(lone, "offsetParent", { value: null });

    expect(layoutBoxOf(lone)).toEqual({ top: 12, left: 8, width: 100, height: 20 });
  });
});

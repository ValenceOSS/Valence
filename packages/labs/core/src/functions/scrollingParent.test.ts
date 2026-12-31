import { afterEach, describe, expect, it, vi } from "vitest";
import { scrollingParent } from "@ValenceLabs/core/functions/scrollingParent";

describe("scrollingParent", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.body.replaceChildren();
  });

  it("finds the nearest ancestor that scrolls and has more to scroll through", () => {
    const outer = document.createElement("div");
    const panel = document.createElement("div");
    const flat = document.createElement("div");
    const row = document.createElement("div");

    outer.style.overflowY = "auto";
    panel.style.overflowY = "scroll";
    outer.append(panel);
    panel.append(flat);
    flat.append(row);
    document.body.append(outer);
    vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(800);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(400);

    expect(scrollingParent(row)).toBe(panel);
  });

  it("passes over an ancestor set to scroll that has nothing to scroll through", () => {
    const panel = document.createElement("div");
    const row = document.createElement("div");

    panel.style.overflowY = "auto";
    panel.append(row);
    document.body.append(panel);

    expect(scrollingParent(row)).toBe(document.documentElement);
  });

  it("falls back to the page where nothing else scrolls", () => {
    const row = document.createElement("div");

    document.body.append(row);

    expect(scrollingParent(row)).toBe(document.documentElement);
  });
});

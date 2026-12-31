import { afterEach, describe, expect, it, vi } from "vitest";
import { readRootScale } from "@ValenceUI/readRootScale";

describe("readRootScale", () => {
  afterEach(() => {
    document.documentElement.style.fontSize = "";
    vi.unstubAllGlobals();
  });

  it("is one at the usual sixteen pixels", () => {
    document.documentElement.style.fontSize = "16px";

    expect(readRootScale()).toBe(1);
  });

  it("grows with a larger root text size", () => {
    document.documentElement.style.fontSize = "24px";

    expect(readRootScale()).toBe(1.5);
  });

  it("falls back to one when the size cannot be read", () => {
    vi.stubGlobal("getComputedStyle", () => ({ fontSize: "" }));

    expect(readRootScale()).toBe(1);
  });
});

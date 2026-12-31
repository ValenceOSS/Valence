import { afterEach, describe, expect, it, vi } from "vitest";
import { reduceMotion } from "@ValenceLabs/core/testing/reduceMotion";
import { reduced } from "@ValenceLabs/core/animations/reduced";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("reduced", () => {
  it("follows the reader asking for less motion", () => {
    reduceMotion();
    expect(reduced()).toBe(true);
  });

  it("is off otherwise", () => {
    reduceMotion(false);
    expect(reduced()).toBe(false);
  });

  it("is off where there is no way to ask, as on a server", () => {
    vi.stubGlobal("matchMedia", undefined);
    expect(reduced()).toBe(false);
    vi.unstubAllGlobals();
  });
});

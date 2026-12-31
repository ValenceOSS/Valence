import { afterEach, describe, expect, it, vi } from "vitest";
import { isApple } from "@ValenceLabs/core/components/Kbd/isApple";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("isApple", () => {
  it("knows a Mac", () => {
    vi.stubGlobal("navigator", { userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 15_3)" });
    expect(isApple()).toBe(true);
  });

  it("knows an iPhone and an iPad", () => {
    vi.stubGlobal("navigator", { userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 19_0)" });
    expect(isApple()).toBe(true);
    vi.stubGlobal("navigator", { userAgent: "Mozilla/5.0 (iPad; CPU OS 19_0)" });
    expect(isApple()).toBe(true);
  });

  it("knows everything else is not", () => {
    vi.stubGlobal("navigator", { userAgent: "Mozilla/5.0 (X11; Linux x86_64)" });
    expect(isApple()).toBe(false);
    vi.stubGlobal("navigator", { userAgent: "curl/8.0" });
    expect(isApple()).toBe(false);
  });
});

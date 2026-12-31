import { describe, expect, it } from "vitest";
import { toastManager } from "@ValenceLabs/core/components/Toast/toastManager";

describe("toastManager", () => {
  it("keeps one queue for each toaster", () => {
    expect(toastManager("a")).toBe(toastManager("a"));
    expect(toastManager("a")).not.toBe(toastManager("b"));
  });

  it("uses the page queue by default", () => {
    expect(toastManager()).toBe(toastManager("page"));
  });
});

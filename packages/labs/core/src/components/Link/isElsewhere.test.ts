import { describe, expect, it } from "vitest";
import { isElsewhere } from "@ValenceLabs/core/components/Link/isElsewhere";

describe("isElsewhere", () => {
  it("knows another website", () => {
    expect(isElsewhere("https://example.com/a")).toBe(true);
  });

  it("keeps this site and its paths here", () => {
    expect(isElsewhere("/settings")).toBe(false);
    expect(isElsewhere(`${window.location.origin}/x`)).toBe(false);
  });

  it("does not count other schemes as websites", () => {
    expect(isElsewhere("mailto:hi@example.com")).toBe(false);
  });

  it("is not elsewhere when the address cannot be read", () => {
    expect(isElsewhere("http://")).toBe(false);
  });
});

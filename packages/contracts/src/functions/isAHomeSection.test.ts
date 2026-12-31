import { describe, expect, it } from "vitest";
import { isAHomeSection } from "@ValenceContracts/functions/isAHomeSection";

describe("isAHomeSection", () => {
  it("knows music and audiobooks, and nothing else", () => {
    expect(isAHomeSection("music")).toBe(true);
    expect(isAHomeSection("audiobooks")).toBe(true);
    expect(isAHomeSection("podcasts")).toBe(false);
  });
});

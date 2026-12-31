import { describe, expect, it } from "vitest";
import { parseHex } from "@ValenceLabs/core/components/ColourInput/parseHex";

describe("parseHex", () => {
  it("reads short, long and hashless colours", () => {
    expect(parseHex("f60")).toBe("#ff6600");
    expect(parseHex(" #FF6600 ")).toBe("#ff6600");
    expect(parseHex("ff6600")).toBe("#ff6600");
  });

  it("refuses what is not a colour", () => {
    expect(parseHex("orange")).toBeNull();
    expect(parseHex("#ff66")).toBeNull();
  });
});

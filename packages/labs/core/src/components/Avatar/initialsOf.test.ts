import { describe, expect, it } from "vitest";
import { initialsOf } from "@ValenceLabs/core/components/Avatar/initialsOf";

describe("initialsOf", () => {
  it("takes the first letters of the first and last words", () => {
    expect(initialsOf("jane van doe")).toBe("JD");
  });

  it("takes one letter from a one-word name", () => {
    expect(initialsOf("  Prince ")).toBe("P");
  });

  it("gives nothing for an empty name", () => {
    expect(initialsOf("")).toBe("");
  });
});

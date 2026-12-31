import { describe, expect, it } from "vitest";
import { colourOf } from "@ValenceLabs/core/components/Avatar/colourOf";

describe("colourOf", () => {
  it("gives the same name the same colour every time", () => {
    expect(colourOf("Ada Lovelace")).toBe(colourOf("Ada Lovelace"));
  });

  it("picks a palette colour", () => {
    expect(colourOf("Grace")).toMatch(/^var\(--color-/);
    expect(colourOf("")).toMatch(/^var\(--color-/);
  });
});

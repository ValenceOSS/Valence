import { describe, expect, it } from "vitest";
import { isAgeRated } from "@ValenceClient/profiles/isAgeRated";

describe("isAgeRated", () => {
  it.each(["movies", "shows", "anime"] as const)("says %s carry age ratings", (kind) => {
    expect(isAgeRated(kind)).toBe(true);
  });

  it.each(["music", "books", "audiobooks"] as const)("says %s carry none", (kind) => {
    expect(isAgeRated(kind)).toBe(false);
  });

  it("takes a library whose kind is not known to carry them", () => {
    expect(isAgeRated(undefined)).toBe(true);
  });
});

import { describe, expect, it } from "vitest";
import { NAME_MAX } from "@ValenceContracts/schemas/ViewerProfile";
import { whatIsWrongWithTheName } from "@ValenceScreens/components/HouseholdOnboarding/whatIsWrongWithTheName";

describe("what somebody may be called", () => {
  it("treats a name of only spaces as none at all", () => {
    expect(whatIsWrongWithTheName("   ")).toBe("Enter a name.");
  });

  it("measures what will be saved rather than what was typed", () => {
    expect(whatIsWrongWithTheName(`  ${"a".repeat(NAME_MAX)}  `)).toBeNull();
  });

  it("says how long is too long, rather than only that it is", () => {
    expect(whatIsWrongWithTheName("a".repeat(NAME_MAX + 1))).toContain(NAME_MAX.toString());
  });
});

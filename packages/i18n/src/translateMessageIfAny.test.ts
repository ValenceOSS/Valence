import { describe, expect, it } from "vitest";
import { translateMessageIfAny } from "@ValenceI18n/translateMessageIfAny";
import { verbatimMessage } from "@ValenceI18n/verbatimMessage";

describe("translateMessageIfAny", () => {
  it("translates a message, and gives nothing for none", () => {
    expect(translateMessageIfAny(verbatimMessage("disk full"))).toBe("disk full");
    expect(translateMessageIfAny(null)).toBeNull();
    expect(translateMessageIfAny(undefined)).toBeNull();
  });
});

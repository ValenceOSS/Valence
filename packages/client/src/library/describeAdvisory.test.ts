import { describe, expect, it } from "vitest";
import { describeAdvisory } from "@ValenceClient/library/describeAdvisory";

describe("describeAdvisory", () => {
  it("names what a title contains as a viewer reads it", () => {
    expect(describeAdvisory("language")).toBe("Strong language");
    expect(describeAdvisory("drugs")).toBe("Drug use");
  });
});

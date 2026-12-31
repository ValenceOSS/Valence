import { describe, expect, it } from "vitest";
import { sayWhoseProfiles } from "@ValenceClient/profiles/sayWhoseProfiles";

describe("sayWhoseProfiles", () => {
  it("titles the profiles by whose account it is", () => {
    expect(
      sayWhoseProfiles([
        { name: "Sam", isOwner: false },
        { name: "Dan", isOwner: true },
      ]),
    ).toBe("Dan’s profiles");
  });

  it("asks who is watching where no owner is among them", () => {
    expect(sayWhoseProfiles([{ name: "Sam", isOwner: false }])).toBe("Who’s watching?");
  });

  it("asks who is watching where there are no profiles", () => {
    expect(sayWhoseProfiles([])).toBe("Who’s watching?");
  });
});

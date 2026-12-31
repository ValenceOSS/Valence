import { describe, expect, it } from "vitest";
import { describeHiding } from "@ValenceClient/library/describeHiding";

describe("describeHiding", () => {
  it("asks about the thing by name", () => {
    expect(describeHiding({ kind: "item", subjectId: "m-1", title: "Arrival" }, false).title).toBe(
      "Hide Arrival?",
    );
  });

  it("says a programme goes whole", () => {
    expect(
      describeHiding({ kind: "series", subjectId: "s-1", title: "Severance" }, false).detail,
    ).toBe(
      "Every episode is hidden from your rows, search results and the randomiser. You can unhide it from Hidden on your profile at any time.",
    );
  });

  it("says only you lose it, where the account is shared", () => {
    expect(
      describeHiding({ kind: "item", subjectId: "m-1", title: "Arrival" }, true).detail,
    ).toContain("This only affects you, not anyone else on this account");
  });
});

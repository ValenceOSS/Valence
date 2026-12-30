import { describe, expect, it } from "vitest";
import { selectTriggerStyles } from "./selectTriggerStyles";

describe("selectTriggerStyles", () => {
  it("turns the edge red when the choice is invalid", () => {
    expect(selectTriggerStyles()).toContain("[--edge:var(--color-error-mark)]");
  });

  it("fills the box like the track of a segmented control", () => {
    expect(selectTriggerStyles()).toContain("bg-wash");
  });
});

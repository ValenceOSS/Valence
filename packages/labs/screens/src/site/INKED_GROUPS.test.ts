import { describe, expect, it } from "vitest";
import { INKED_GROUPS } from "@ValenceLabs/screens/site/INKED_GROUPS";
import { NAV_GROUPS } from "@ValenceLabs/screens/site/NAV_GROUPS";

describe("INKED_GROUPS", () => {
  it("names only groups the nav has", () => {
    const ids = NAV_GROUPS.map((group) => group.id);

    expect([...INKED_GROUPS].every((id) => ids.includes(id))).toBe(true);
  });
});

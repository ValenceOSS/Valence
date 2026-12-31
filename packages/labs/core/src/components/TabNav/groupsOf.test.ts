import { describe, expect, it } from "vitest";
import { groupsOf } from "@ValenceLabs/core/components/TabNav/groupsOf";

describe("groupsOf", () => {
  it("gathers neighbours in one group, keeping order", () => {
    const a = { id: "a", group: "Library" };
    const b = { id: "b", group: "Library" };
    const c = { id: "c", group: undefined };
    const d = { id: "d", group: "Library" };
    expect(groupsOf([a, b, c, d])).toEqual([
      ["Library", [a, b]],
      [undefined, [c]],
      ["Library", [d]],
    ]);
  });
});

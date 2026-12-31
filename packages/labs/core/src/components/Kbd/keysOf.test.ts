import { describe, expect, it } from "vitest";
import { keysOf } from "@ValenceLabs/core/components/Kbd/keysOf";

describe("keysOf", () => {
  it("splits modifiers from the key", () => {
    expect(keysOf("⌘⇧S")).toEqual(["⌘", "⇧", "S"]);
  });

  it("keeps a named key whole", () => {
    expect(keysOf("⌥Enter")).toEqual(["⌥", "Enter"]);
    expect(keysOf("⌘")).toEqual(["⌘"]);
  });

  it("takes keys already split", () => {
    expect(keysOf(["Ctrl", "K"])).toEqual(["Ctrl", "K"]);
  });
});

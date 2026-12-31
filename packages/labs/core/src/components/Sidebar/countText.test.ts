import { describe, expect, it } from "vitest";
import { countText } from "@ValenceLabs/core/components/Sidebar/countText";

describe("countText", () => {
  it("writes a count as it is up to 99", () => {
    expect(countText(7)).toBe("7");
    expect(countText(99)).toBe("99");
  });

  it("caps a larger count at 99+", () => {
    expect(countText(250)).toBe("99+");
  });
});

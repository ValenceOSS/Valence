import { describe, expect, it } from "vitest";
import { drawSetupCodeBanner } from "@ValenceServer/setup/drawSetupCodeBanner";

describe("drawSetupCodeBanner", () => {
  it("sets the code on a line of its own, between two rules", () => {
    const lines = drawSetupCodeBanner("K7QD-3MXP-9RTA-WZ4H").split("\n");

    expect(lines.map((line) => line.trim())).toContain("K7QD-3MXP-9RTA-WZ4H");
    expect(lines.filter((line) => /^=+$/u.test(line))).toHaveLength(2);
    expect(lines.at(-1)).toBe("");
  });
});

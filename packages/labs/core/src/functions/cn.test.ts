import { describe, expect, it } from "vitest";
import { cn } from "@ValenceLabs/core/functions/cn";

describe("cn", () => {
  it("lets a later conflicting tailwind utility win", () => {
    expect(cn("bg-accent", "bg-danger")).toBe("bg-danger");
  });

  it("lets a later named corner win over an earlier one", () => {
    expect(cn("rounded-tile", "rounded-thumb")).toBe("rounded-thumb");
    expect(cn("rounded-panel", "rounded-full")).toBe("rounded-full");
  });
});

import { describe, expect, it } from "vitest";
import { cn } from "@ValenceUI/cn";

describe("cn", () => {
  it("lets a later conflicting tailwind utility win", () => {
    expect(cn("bg-accent", "bg-danger")).toBe("bg-danger");
  });
});

import { describe, expect, it } from "vitest";
import { toIso } from "./toIso";

describe("toIso", () => {
  it("keeps an absent timestamp absent rather than inventing one", () => {
    expect(toIso(null)).toBeNull();
  });
});

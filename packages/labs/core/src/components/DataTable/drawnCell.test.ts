import { describe, expect, it, vi } from "vitest";
import { drawnCell } from "@ValenceLabs/core/components/DataTable/drawnCell";

describe("drawnCell", () => {
  it("calls a render function with what it is told", () => {
    const draw = vi.fn((props: { name: string }) => props.name);

    expect(drawnCell(draw, { name: "Alien" })).toBe("Alien");
    expect(draw).toHaveBeenCalledWith({ name: "Alien" });
  });

  it("draws words as they are, and nothing when given nothing", () => {
    expect(drawnCell("Title", {})).toBe("Title");
    expect(drawnCell(undefined, {})).toBeNull();
  });
});

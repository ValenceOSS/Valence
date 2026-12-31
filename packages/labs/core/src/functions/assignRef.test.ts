import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { assignRef } from "@ValenceLabs/core/functions/assignRef";

describe("assignRef", () => {
  it("fills an object ref", () => {
    const ref = createRef<HTMLDivElement>();
    const el = document.createElement("div");
    assignRef(ref, el);
    expect(ref.current).toBe(el);
  });

  it("calls a callback ref", () => {
    const ref = vi.fn();
    assignRef(ref, null);
    expect(ref).toHaveBeenCalledWith(null);
  });

  it("does nothing without a ref", () => {
    expect(() => assignRef(undefined, null)).not.toThrow();
  });
});

import { renderHook } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it } from "vitest";
import { useSteadyAnchor } from "@ValenceLabs/core/components/Dropdown/useSteadyAnchor";

describe("useSteadyAnchor", () => {
  it("keeps one anchor while the ref stays the same", () => {
    const ref = createRef<HTMLElement>();
    const { result, rerender } = renderHook(() => useSteadyAnchor(ref));
    const first = result.current;
    rerender();
    expect(result.current).toBe(first);
  });
});

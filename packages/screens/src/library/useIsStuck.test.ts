import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useIsStuck } from "@ValenceScreens/library/useIsStuck";

describe("useIsStuck", () => {
  it("says the bar is not stuck before anything has scrolled", () => {
    const { result } = renderHook(() => useIsStuck());

    expect(result.current.isStuck).toBe(false);
  });
});

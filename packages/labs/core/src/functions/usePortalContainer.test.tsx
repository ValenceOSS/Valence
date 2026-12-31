import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { usePortalContainer } from "@ValenceLabs/core/functions/usePortalContainer";

const fill = (element: Element | null) => {
  Object.defineProperty(document, "fullscreenElement", { configurable: true, value: element });
  document.dispatchEvent(new Event("fullscreenchange"));
};

afterEach(() => {
  act(() => {
    fill(null);
  });
});

describe("usePortalContainer", () => {
  it("draws popups inside whatever fills the screen, and on the page otherwise", () => {
    const { result } = renderHook(() => usePortalContainer());
    expect(result.current).toBeUndefined();

    const player = document.createElement("div");
    act(() => {
      fill(player);
    });
    expect(result.current).toBe(player);

    act(() => {
      fill(null);
    });
    expect(result.current).toBeUndefined();
  });
});

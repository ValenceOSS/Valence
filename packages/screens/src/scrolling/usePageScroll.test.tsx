import { fireEvent, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { pageScrollerContext } from "@ValenceLabs/core/functions/pageScrollerContext";
import { usePageScroll } from "@ValenceScreens/scrolling/usePageScroll";

describe("usePageScroll", () => {
  it("follows the scroller a scope names, not the page", async () => {
    const still = { current: document.createElement("div") };
    const wrapper = ({ children }: { children: ReactNode }) => (
      <pageScrollerContext.Provider value={still}>{children}</pageScrollerContext.Provider>
    );

    window.scrollTo = () => {};
    const { result } = renderHook(() => usePageScroll(), { wrapper });

    still.current.scrollTop = 120;
    fireEvent.scroll(still.current);

    await waitFor(() => {
      expect(result.current.scrollY.get()).toBe(120);
    });
  });
});
